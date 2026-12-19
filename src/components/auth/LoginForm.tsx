"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { refreshClientAuthState } from "@/lib/useClientAuth";
import { isAdminRole } from "@/lib/constants";
import { Spinner } from "@/components/ui/Spinner";
import { PENDING_SIGNUP_STORAGE_KEY } from "@/components/auth/RegisterForm";

interface LoginFormProps {
  nextPath: string;
  confirmed?: boolean;
  authError?: string;
  initialEmail?: string;
}

function mapLoginError(raw: string): string {
  const lower = raw.toLowerCase();
  if (lower.includes("invalid login credentials")) {
    return "Email atau kata sandi salah. Periksa kembali dan coba lagi.";
  }
  if (lower.includes("email not confirmed")) {
    return "Email Anda belum dikonfirmasi. Buka kotak masuk atau folder spam lalu klik tautan konfirmasi.";
  }
  if (lower.includes("rate limit") || lower.includes("too many")) {
    return "Terlalu banyak percobaan masuk. Tunggu beberapa menit lalu coba lagi.";
  }
  return raw || "Gagal masuk. Silakan coba lagi.";
}

export function LoginForm({
  nextPath,
  confirmed = false,
  authError,
  initialEmail = "",
}: LoginFormProps) {
  const router = useRouter();
  const [email, setEmail] = useState(initialEmail);
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (initialEmail) {
      setEmail(initialEmail);
      return;
    }
    if (confirmed) {
      try {
        const raw = window.sessionStorage.getItem(PENDING_SIGNUP_STORAGE_KEY);
        if (raw) {
          const parsed = JSON.parse(raw) as { email?: string };
          if (parsed.email) setEmail(parsed.email);
        }
      } catch {
        // Abaikan
      }
    }
  }, [confirmed, initialEmail]);
  const [error, setError] = useState<string | null>(
    authError === "expired"
      ? "Tautan konfirmasi sudah kedaluwarsa atau sudah pernah dipakai. Silakan masuk atau daftar ulang."
      : authError
      ? "Gagal memproses konfirmasi email. Silakan masuk secara manual."
      : null
  );

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (loading) return;
    setError(null);

    if (!isSupabaseConfigured()) {
      setError(
        "Supabase belum dikonfigurasi. Isi NEXT_PUBLIC_SUPABASE_URL dan NEXT_PUBLIC_SUPABASE_ANON_KEY di .env.local."
      );
      return;
    }

    const cleanEmail = email.trim();
    if (!cleanEmail || !password) {
      setError("Email dan kata sandi wajib diisi.");
      return;
    }

    setLoading(true);
    try {
      const supabase = createClient();
      const { data: signInData, error: signInError } =
        await supabase.auth.signInWithPassword({
          email: cleanEmail,
          password,
        });

      if (signInError || !signInData.user) {
        setError(mapLoginError(signInError?.message ?? ""));
        setLoading(false);
        return;
      }

      const authState = await refreshClientAuthState();
      const defaultDestination = isAdminRole(authState.role)
        ? "/admin"
        : "/dashboard";

      const safeNext =
        nextPath.startsWith("/") &&
        !nextPath.startsWith("//") &&
        nextPath !== "/dashboard" &&
        !(isAdminRole(authState.role) && nextPath.startsWith("/dashboard")) &&
        !(!isAdminRole(authState.role) && nextPath.startsWith("/admin"))
          ? nextPath
          : defaultDestination;

      router.refresh();
      router.push(safeNext);
    } catch {
      setError("Gagal terhubung ke server. Periksa koneksi internet Anda.");
      setLoading(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {confirmed && !error && (
        <div
          role="status"
          className="p-3.5 rounded-[12px] bg-pastel-green border border-accent-green/40 text-ink text-sm flex items-start gap-2.5"
        >
          <i
            className="bi bi-check-circle-fill text-brand-700 text-base shrink-0 mt-0.5"
            aria-hidden="true"
          />
          <span>Email berhasil dikonfirmasi, silakan masuk.</span>
        </div>
      )}

      {error && (
        <div
          role="alert"
          className="p-3 rounded-[12px] bg-danger/10 border border-danger/30 text-danger text-sm"
        >
          {error}
        </div>
      )}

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
          autoComplete="current-password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="Masukkan kata sandi"
          className="w-full px-3.5 py-2.5 rounded-[12px] border border-line bg-surface text-base md:text-sm text-ink disabled:opacity-60 focus:outline-none focus:ring-2 focus:ring-brand-500"
        />
      </div>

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
          <span>Masuk</span>
        )}
      </button>

      <p className="text-sm text-center text-muted">
        Belum punya akun penjual?{" "}
        <Link
          href="/daftar"
          className="text-brand-700 font-semibold hover:underline"
        >
          Daftar sekarang
        </Link>
      </p>
    </form>
  );
}
