"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import {
  KECAMATAN_PADANG,
  isValidWhatsapp,
  normalizeWhatsapp,
} from "@/lib/constants";
import { refreshClientAuthState } from "@/lib/useClientAuth";
import { CustomSelect } from "@/components/ui/CustomSelect";
import { Spinner } from "@/components/ui/Spinner";

export const PENDING_SIGNUP_STORAGE_KEY = "pasa-pending-signup";
export const AUTH_CONFIRM_CHANNEL = "pasa-auth-confirm";
export const AUTH_CONFIRM_STORAGE_KEY = "pasa-email-confirmed";

const POLL_INTERVAL_MS = 4_000;
const POLL_MAX_DURATION_MS = 15 * 60 * 1000; // 15 menit

interface PendingSignupRecord {
  uid: string;
  email: string;
  startedAt: number;
}

interface RegisterError {
  text: string;
  suggestLogin?: boolean;
}

function mapRegisterError(raw: string): RegisterError {
  const lower = raw.toLowerCase();
  if (
    lower.includes("already registered") ||
    lower.includes("user already exists") ||
    lower.includes("already been registered")
  ) {
    return {
      text: "Email ini sudah terdaftar di Pasa Prelove.",
      suggestLogin: true,
    };
  }
  if (
    lower.includes("weak_password") ||
    lower.includes("weak password") ||
    lower.includes("password should be")
  ) {
    return {
      text: "Kata sandi terlalu lemah. Gunakan minimal 6 karakter dengan kombinasi huruf dan angka.",
    };
  }
  if (
    lower.includes("rate limit") ||
    lower.includes("over_email_send_rate_limit") ||
    lower.includes("too many") ||
    lower.includes("429")
  ) {
    return {
      text: "Batas pengiriman email konfirmasi tercapai. Silakan tunggu beberapa menit sebelum mencoba lagi.",
    };
  }
  return { text: raw || "Gagal mendaftar. Silakan coba lagi." };
}

function readPendingSignup(): PendingSignupRecord | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.sessionStorage.getItem(PENDING_SIGNUP_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<PendingSignupRecord>;
    if (
      typeof parsed.uid === "string" &&
      typeof parsed.email === "string" &&
      typeof parsed.startedAt === "number" &&
      Date.now() - parsed.startedAt < POLL_MAX_DURATION_MS
    ) {
      return {
        uid: parsed.uid,
        email: parsed.email,
        startedAt: parsed.startedAt,
      };
    }
    window.sessionStorage.removeItem(PENDING_SIGNUP_STORAGE_KEY);
    return null;
  } catch {
    return null;
  }
}

export function RegisterForm() {
  const router = useRouter();

  const [nama, setNama] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [whatsapp, setWhatsapp] = useState("");
  const [kecamatan, setKecamatan] = useState("");
  const [setujuSyarat, setSetujuSyarat] = useState(false);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<RegisterError | null>(null);

  // Layar "Periksa Email Kamu" sesudah pendaftaran terkirim
  const [pendingSignup, setPendingSignup] =
    useState<PendingSignupRecord | null>(null);
  const [cooldown, setCooldown] = useState(0);
  const [resending, setResending] = useState(false);
  const [pollExpired, setPollExpired] = useState(false);
  const [resendNotice, setResendNotice] = useState<{
    type: "ok" | "err";
    text: string;
  } | null>(null);

  // Pulihkan layar "Periksa Email Kamu" bila pengguna memuat ulang tab saat masih menunggu
  useEffect(() => {
    const restored = readPendingSignup();
    if (restored) {
      setPendingSignup(restored);
    }
  }, []);

  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = window.setInterval(() => {
      setCooldown((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [cooldown]);

  const navigateAfterConfirmed = useCallback(
    (confirmedEmail: string, hasSession = false) => {
      try {
        window.sessionStorage.removeItem(PENDING_SIGNUP_STORAGE_KEY);
      } catch {
        // Abaikan
      }
      if (hasSession) {
        void refreshClientAuthState();
        router.refresh();
        router.replace("/dashboard?welcome=1");
        return;
      }
      router.replace(
        `/masuk?confirmed=1&email=${encodeURIComponent(confirmedEmail)}`
      );
    },
    [router]
  );

  // Deteksi konfirmasi realtime: polling /api/auth/confirm-status tiap 4 detik (maks 15 menit)
  // + BroadcastChannel & storage event dari tab lain pada browser yang sama
  useEffect(() => {
    if (!pendingSignup) return;

    let active = true;
    const controller = new AbortController();
    const currentEmail = pendingSignup.email;
    const currentUid = pendingSignup.uid;
    const startedAt = pendingSignup.startedAt;

    setPollExpired(false);

    async function checkConfirmed() {
      if (!active) return;

      if (Date.now() - startedAt >= POLL_MAX_DURATION_MS) {
        setPollExpired(true);
        return;
      }

      try {
        const res = await fetch(
          `/api/auth/confirm-status?uid=${encodeURIComponent(currentUid)}`,
          {
            method: "GET",
            cache: "no-store",
            signal: controller.signal,
          }
        );
        if (!res.ok || !active) return;
        const json = (await res.json()) as { confirmed?: boolean };
        if (json.confirmed === true && active) {
          active = false;
          navigateAfterConfirmed(currentEmail, false);
        }
      } catch {
        // Abaikan error jaringan / abort sementara
      }
    }

    const intervalId = window.setInterval(() => {
      if (Date.now() - startedAt >= POLL_MAX_DURATION_MS) {
        window.clearInterval(intervalId);
        if (active) setPollExpired(true);
        return;
      }
      void checkConfirmed();
    }, POLL_INTERVAL_MS);

    // BroadcastChannel antar tab di browser yang sama
    let channel: BroadcastChannel | null = null;
    if (typeof BroadcastChannel !== "undefined") {
      try {
        channel = new BroadcastChannel(AUTH_CONFIRM_CHANNEL);
        channel.onmessage = (ev: MessageEvent) => {
          const payload = ev.data as {
            type?: string;
            email?: string;
            hasSession?: boolean;
          } | null;
          if (payload?.type === "EMAIL_CONFIRMED" && active) {
            active = false;
            navigateAfterConfirmed(
              payload.email || currentEmail,
              Boolean(payload.hasSession)
            );
          }
        };
      } catch {
        // Abaikan bila BroadcastChannel tidak tersedia
      }
    }

    // Fallback storage event antar tab
    function handleStorage(ev: StorageEvent) {
      if (ev.key !== AUTH_CONFIRM_STORAGE_KEY || !ev.newValue || !active) return;
      try {
        const parsed = JSON.parse(ev.newValue) as {
          email?: string;
          hasSession?: boolean;
        };
        active = false;
        navigateAfterConfirmed(
          parsed.email || currentEmail,
          Boolean(parsed.hasSession)
        );
      } catch {
        active = false;
        navigateAfterConfirmed(currentEmail, false);
      }
    }

    window.addEventListener("storage", handleStorage);

    return () => {
      active = false;
      window.clearInterval(intervalId);
      controller.abort();
      if (channel) {
        try {
          channel.close();
        } catch {
          // Abaikan
        }
      }
      window.removeEventListener("storage", handleStorage);
    };
  }, [navigateAfterConfirmed, pendingSignup]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (loading) return;
    setError(null);

    if (!isSupabaseConfigured()) {
      setError({
        text: "Supabase belum dikonfigurasi. Isi NEXT_PUBLIC_SUPABASE_URL dan NEXT_PUBLIC_SUPABASE_ANON_KEY di .env.local.",
      });
      return;
    }

    const cleanNama = nama.trim();
    const cleanEmail = email.trim().toLowerCase();
    const cleanWa = normalizeWhatsapp(whatsapp.trim());

    if (cleanNama.length < 2) {
      setError({ text: "Nama lengkap minimal 2 karakter." });
      return;
    }
    if (!cleanEmail) {
      setError({ text: "Email wajib diisi." });
      return;
    }
    if (password.length < 6) {
      setError({
        text: "Kata sandi terlalu lemah. Minimal 6 karakter dengan kombinasi huruf dan angka.",
      });
      return;
    }
    if (!isValidWhatsapp(cleanWa)) {
      setError({
        text: "Nomor WhatsApp wajib format internasional 62 (contoh: 6281234567890, 10–16 digit).",
      });
      return;
    }
    if (!KECAMATAN_PADANG.some((k) => k.nama === kecamatan)) {
      setError({ text: "Pilih salah satu dari 11 kecamatan di Kota Padang." });
      return;
    }
    if (!setujuSyarat) {
      setError({
        text: "Centang persetujuan Syarat Layanan dan Kebijakan Privasi dulu untuk mendaftar.",
      });
      return;
    }

    setLoading(true);
    try {
      const supabase = createClient();
      const emailRedirectTo = `${window.location.origin}/auth/callback`;

      const { data, error: signUpError } = await supabase.auth.signUp({
        email: cleanEmail,
        password,
        options: {
          emailRedirectTo,
          data: {
            nama: cleanNama,
            whatsapp: cleanWa,
            kecamatan,
          },
        },
      });

      if (signUpError) {
        setError(mapRegisterError(signUpError.message));
        setLoading(false);
        return;
      }

      if (
        data.user &&
        Array.isArray(data.user.identities) &&
        data.user.identities.length === 0
      ) {
        setError({
          text: "Email ini sudah terdaftar di Pasa Prelove.",
          suggestLogin: true,
        });
        setLoading(false);
        return;
      }

      if (data.user && data.session) {
        await supabase.from("profiles").upsert(
          {
            id: data.user.id,
            nama: cleanNama,
            whatsapp: cleanWa,
            kecamatan,
            peran: "seller",
            role: "seller",
            is_active: true,
          },
          { onConflict: "id" }
        );
        await refreshClientAuthState();
        router.refresh();
        router.push("/dashboard?welcome=1");
        return;
      }

      // Simpan uid & email pendaftar di sessionStorage untuk deteksi konfirmasi realtime
      const record: PendingSignupRecord = {
        uid: data.user?.id ?? "",
        email: cleanEmail,
        startedAt: Date.now(),
      };
      try {
        window.sessionStorage.setItem(
          PENDING_SIGNUP_STORAGE_KEY,
          JSON.stringify(record)
        );
      } catch {
        // Abaikan bila sessionStorage diblokir
      }

      setPendingSignup(record);
      setCooldown(60);
      setLoading(false);
    } catch {
      setError({
        text: "Gagal terhubung ke server. Periksa koneksi internet Anda.",
      });
      setLoading(false);
    }
  }

  async function handleResend() {
    if (!pendingSignup || resending || cooldown > 0) return;
    setResendNotice(null);
    setResending(true);

    try {
      const supabase = createClient();
      const { error: resendError } = await supabase.auth.resend({
        type: "signup",
        email: pendingSignup.email,
        options: {
          emailRedirectTo: `${window.location.origin}/auth/callback`,
        },
      });

      if (resendError) {
        const mapped = mapRegisterError(resendError.message);
        setResendNotice({ type: "err", text: mapped.text });
        return;
      }

      setCooldown(60);
      setResendNotice({
        type: "ok",
        text: "Email konfirmasi baru telah dikirim. Periksa kotak masuk dan folder spam.",
      });
    } catch {
      setResendNotice({
        type: "err",
        text: "Gagal mengirim ulang email. Coba lagi sesaat lagi.",
      });
    } finally {
      setResending(false);
    }
  }

  // Layar "Periksa Email Kamu" setelah formulir daftar berhasil dikirim
  if (pendingSignup) {
    return (
      <div className="space-y-5 text-center">
        <div className="w-14 h-14 mx-auto rounded-full bg-pastel-teal text-brand-700 flex items-center justify-center">
          <i className="bi bi-envelope-check text-2xl" aria-hidden="true" />
        </div>

        <div className="space-y-2">
          <h2 className="font-display text-xl font-bold text-ink">
            Periksa Email Kamu
          </h2>
          <p className="text-sm text-muted leading-relaxed">
            Kami telah mengirimkan tautan konfirmasi akun ke:
          </p>
          <p className="inline-block px-3.5 py-1.5 rounded-full bg-page border border-line font-semibold text-sm text-ink break-all">
            {pendingSignup.email}
          </p>
          <p className="text-xs text-muted leading-relaxed pt-1">
            Buka tautan di email tersebut untuk mengaktifkan akun Pasa Prelove kamu.
            Bila belum terlihat di kotak masuk, periksa juga folder{" "}
            <strong className="text-ink">Spam</strong> atau{" "}
            <strong className="text-ink">Promosi</strong>.
          </p>
        </div>

        {!pollExpired ? (
          <div className="inline-flex items-center justify-center gap-2 px-3 py-1.5 rounded-full bg-pastel-teal/60 text-brand-700 text-xs font-medium">
            <Spinner size="xs" tone="brand" />
            <span>Menunggu konfirmasi email secara otomatis...</span>
          </div>
        ) : (
          <div className="p-3 rounded-[12px] bg-page border border-line text-xs text-muted">
            Pemeriksaan otomatis sudah berhenti setelah 15 menit. Bila kamu sudah
            mengklik tautan di email, langsung klik tombol masuk di bawah.
          </div>
        )}

        {resendNotice && (
          <div
            role="status"
            className={`p-3 rounded-[12px] text-xs text-left ${
              resendNotice.type === "ok"
                ? "bg-pastel-green border border-accent-green/40 text-ink"
                : "bg-danger/10 border border-danger/30 text-danger"
            }`}
          >
            {resendNotice.text}
          </div>
        )}

        <div className="space-y-2.5 pt-1">
          <button
            type="button"
            disabled={resending || cooldown > 0}
            onClick={handleResend}
            className="w-full py-2.5 px-4 rounded-[12px] border border-brand-600 text-brand-700 hover:bg-pastel-teal/60 disabled:opacity-55 disabled:cursor-not-allowed text-sm font-semibold inline-flex items-center justify-center gap-2 transition-opacity duration-150 cursor-pointer"
          >
            {resending ? (
              <>
                <Spinner size="sm" tone="brand" />
                <span>Memproses...</span>
              </>
            ) : cooldown > 0 ? (
              <span>Kirim Ulang ({cooldown} detik)</span>
            ) : (
              <>
                <i className="bi bi-arrow-clockwise" aria-hidden="true" />
                <span>Kirim Ulang Email Konfirmasi</span>
              </>
            )}
          </button>

          <Link
            href={`/masuk?email=${encodeURIComponent(pendingSignup.email)}`}
            className="w-full py-2.5 px-4 rounded-[12px] bg-brand-600 hover:opacity-95 text-white text-sm font-semibold inline-flex items-center justify-center transition-opacity duration-150"
          >
            Sudah konfirmasi? Masuk di sini
          </Link>
        </div>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {error && (
        <div
          role="alert"
          className="p-3.5 rounded-[12px] bg-danger/10 border border-danger/30 text-danger text-sm space-y-1.5"
        >
          <p>{error.text}</p>
          {error.suggestLogin && (
            <Link
              href="/masuk"
              className="inline-flex items-center gap-1 text-xs font-semibold text-brand-700 underline"
            >
              <span>Masuk dengan akun yang sudah ada</span>
              <i className="bi bi-arrow-right" aria-hidden="true" />
            </Link>
          )}
        </div>
      )}

      <div>
        <label
          htmlFor="nama"
          className="block text-sm font-medium text-ink mb-1"
        >
          Nama Penjual, Toko, atau Pemilik Kos
        </label>
        <input
          id="nama"
          name="nama"
          type="text"
          required
          disabled={loading}
          minLength={2}
          value={nama}
          onChange={(e) => setNama(e.target.value)}
          placeholder="Contoh: Uni Sari / Prelove Padang"
          className="w-full px-3.5 py-2.5 rounded-[12px] border border-line bg-surface text-base md:text-sm text-ink disabled:opacity-60 focus:outline-none focus:ring-2 focus:ring-brand-500"
        />
      </div>

      <div>
        <label
          htmlFor="email"
          className="block text-sm font-medium text-ink mb-1"
        >
          Email
        </label>
        <input
          id="email"
          name="email"
          type="email"
          required
          disabled={loading}
          autoComplete="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="nama@contoh.com"
          className="w-full px-3.5 py-2.5 rounded-[12px] border border-line bg-surface text-base md:text-sm text-ink disabled:opacity-60 focus:outline-none focus:ring-2 focus:ring-brand-500"
        />
      </div>

      <div>
        <label
          htmlFor="password"
          className="block text-sm font-medium text-ink mb-1"
        >
          Kata Sandi
        </label>
        <input
          id="password"
          name="password"
          type="password"
          required
          disabled={loading}
          minLength={6}
          autoComplete="new-password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="Minimal 6 karakter"
          className="w-full px-3.5 py-2.5 rounded-[12px] border border-line bg-surface text-base md:text-sm text-ink disabled:opacity-60 focus:outline-none focus:ring-2 focus:ring-brand-500"
        />
      </div>

      <div>
        <label
          htmlFor="whatsapp"
          className="block text-sm font-medium text-ink mb-1"
        >
          Nomor WhatsApp (Format 62)
        </label>
        <input
          id="whatsapp"
          name="whatsapp"
          type="tel"
          required
          disabled={loading}
          value={whatsapp}
          onChange={(e) => setWhatsapp(e.target.value)}
          placeholder="6281234567890"
          className="w-full px-3.5 py-2.5 rounded-[12px] border border-line bg-surface text-base md:text-sm text-ink disabled:opacity-60 focus:outline-none focus:ring-2 focus:ring-brand-500"
        />
        <p className="text-xs text-muted mt-1">
          Awali dengan 62 (misal 62812...). Nomor tidak ditampilkan sebagai teks mentah di halaman publik, hanya dipakai untuk tautan wa.me.
        </p>
      </div>

      <div>
        <label
          htmlFor="kecamatan"
          className="block text-sm font-medium text-ink mb-1"
        >
          Kecamatan di Kota Padang
        </label>
        <CustomSelect
          id="kecamatan"
          name="kecamatan"
          value={kecamatan}
          onChange={setKecamatan}
          disabled={loading}
          triggerBg="surface"
          size="md"
          placeholder="Pilih kecamatan..."
          ariaLabel="Kecamatan di Kota Padang"
          defaultIcon="bi-geo-alt"
          options={KECAMATAN_PADANG.map((kec) => ({
            value: kec.nama,
            label: kec.nama,
            icon: "bi-geo-alt",
          }))}
        />
      </div>

      <label
        htmlFor="setuju-syarat"
        className="flex items-start gap-2.5 text-sm text-muted leading-relaxed cursor-pointer"
      >
        <input
          id="setuju-syarat"
          name="setuju-syarat"
          type="checkbox"
          required
          disabled={loading}
          checked={setujuSyarat}
          onChange={(e) => setSetujuSyarat(e.target.checked)}
          className="mt-0.5 h-4 w-4 shrink-0 accent-brand-600"
        />
        <span>
          Saya menyetujui{" "}
          <Link
            href="/syarat"
            target="_blank"
            className="text-brand-700 font-semibold hover:underline"
          >
            Syarat Layanan
          </Link>{" "}
          dan{" "}
          <Link
            href="/privasi"
            target="_blank"
            className="text-brand-700 font-semibold hover:underline"
          >
            Kebijakan Privasi
          </Link>{" "}
          Pasa Prelove, termasuk nomor WhatsApp saya dipakai untuk tautan
          chat pembeli.
        </span>
      </label>

      <button
        type="submit"
        disabled={loading}
        className="w-full py-2.5 px-4 rounded-[12px] bg-brand-600 hover:opacity-95 active:scale-[0.99] disabled:opacity-60 text-white font-semibold inline-flex items-center justify-center gap-2 transition-[transform,opacity] duration-150 cursor-pointer"
      >
        {loading ? (
          <>
            <Spinner size="sm" tone="white" />
            <span>Memproses...</span>
          </>
        ) : (
          <span>Daftar Gratis</span>
        )}
      </button>

      <p className="text-sm text-center text-muted">
        Sudah punya akun?{" "}
        <Link
          href="/masuk"
          className="text-brand-700 font-semibold hover:underline"
        >
          Masuk di sini
        </Link>
      </p>
    </form>
  );
}
