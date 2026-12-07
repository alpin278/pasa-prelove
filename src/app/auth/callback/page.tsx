"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import type { EmailOtpType } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase/client";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { refreshClientAuthState } from "@/lib/useClientAuth";
import { isAdminRole } from "@/lib/constants";
import { AuthTransitionScreen } from "@/components/ui/Spinner";
import {
  AUTH_CONFIRM_CHANNEL,
  AUTH_CONFIRM_STORAGE_KEY,
  PENDING_SIGNUP_STORAGE_KEY,
} from "@/components/auth/RegisterForm";

function readPendingSignupInfo(): { uid?: string; email?: string } {
  try {
    const raw = window.sessionStorage.getItem(PENDING_SIGNUP_STORAGE_KEY);
    if (!raw) return {};
    return JSON.parse(raw) as { uid?: string; email?: string };
  } catch {
    return {};
  }
}

function broadcastEmailConfirmed(email?: string, hasSession = false) {
  try {
    if (typeof BroadcastChannel !== "undefined") {
      const ch = new BroadcastChannel(AUTH_CONFIRM_CHANNEL);
      ch.postMessage({ type: "EMAIL_CONFIRMED", email, hasSession });
      ch.close();
    }
  } catch {
    // Abaikan
  }

  try {
    window.localStorage.setItem(
      AUTH_CONFIRM_STORAGE_KEY,
      JSON.stringify({ email: email ?? "", hasSession, ts: Date.now() })
    );
    window.localStorage.removeItem(AUTH_CONFIRM_STORAGE_KEY);
  } catch {
    // Abaikan
  }
}

export default function AuthCallbackPage() {
  const router = useRouter();

  useEffect(() => {
    let cancelled = false;

    async function processAuthCallback() {
      if (!isSupabaseConfigured()) {
        router.replace("/masuk?confirmed=1");
        return;
      }

      const supabase = createClient();
      const search = new URLSearchParams(window.location.search);
      const hash = new URLSearchParams(window.location.hash.replace(/^#/, ""));
      const pendingInfo = readPendingSignupInfo();
      const emailHint =
        search.get("email")?.trim() || pendingInfo.email || "";

      const errorCode =
        search.get("error") ??
        hash.get("error") ??
        search.get("error_code") ??
        hash.get("error_code");
      const errorDesc =
        search.get("error_description") ?? hash.get("error_description");

      if (errorCode) {
        if (!cancelled) {
          const isExpired =
            errorCode.includes("expired") ||
            (errorDesc ?? "").toLowerCase().includes("expired");
          router.replace(
            isExpired ? "/masuk?authError=expired" : "/masuk?authError=failed"
          );
        }
        return;
      }

      const tokenHash = search.get("token_hash");
      const otpType = (search.get("type") as EmailOtpType | null) ?? "signup";
      const code = search.get("code");
      const accessToken = hash.get("access_token");
      const refreshToken = hash.get("refresh_token");

      let sessionFormed = false;
      let confirmedEmail = emailHint;

      try {
        // 1. Prioritaskan verifyOtp bila token_hash tersedia (membentuk sesi langsung di perangkat mana pun termasuk HP)
        if (tokenHash) {
          const { data, error } = await supabase.auth.verifyOtp({
            token_hash: tokenHash,
            type: otpType,
          });
          if (!error && data.session) {
            sessionFormed = true;
            confirmedEmail = data.session.user.email ?? confirmedEmail;
          }
        } else if (code) {
          // 2. Tukar PKCE code (bila gagal karena code verifier tidak ada di perangkat lain,
          //    tetap arahkan dengan mulus ke /masuk?confirmed=1 tanpa pesan galat menakutkan)
          const { data, error } = await supabase.auth.exchangeCodeForSession(
            code
          );
          if (!error && data.session) {
            sessionFormed = true;
            confirmedEmail = data.session.user.email ?? confirmedEmail;
          }
        } else if (accessToken && refreshToken) {
          const { data, error } = await supabase.auth.setSession({
            access_token: accessToken,
            refresh_token: refreshToken,
          });
          if (!error && data.session) {
            sessionFormed = true;
            confirmedEmail = data.session.user.email ?? confirmedEmail;
          }
        }

        if (!sessionFormed) {
          const { data } = await supabase.auth.getSession();
          if (data.session) {
            sessionFormed = true;
            confirmedEmail = data.session.user.email ?? confirmedEmail;
          }
        }
      } catch {
        sessionFormed = false;
      }

      if (cancelled) return;

      // Beri tahu tab lain yang sedang menunggu di layar "Periksa Email Kamu"
      broadcastEmailConfirmed(confirmedEmail, sessionFormed);

      try {
        window.sessionStorage.removeItem(PENDING_SIGNUP_STORAGE_KEY);
      } catch {
        // Abaikan
      }

      if (sessionFormed) {
        const authState = await refreshClientAuthState();
        if (cancelled) return;
        router.refresh();
        if (isAdminRole(authState.role)) {
          router.replace("/admin");
        } else {
          router.replace("/dashboard?welcome=1");
        }
      } else {
        const params = new URLSearchParams({ confirmed: "1" });
        if (confirmedEmail) {
          params.set("email", confirmedEmail);
        }
        router.replace(`/masuk?${params.toString()}`);
      }
    }

    void processAuthCallback();

    return () => {
      cancelled = true;
    };
  }, [router]);

  return (
    <AuthTransitionScreen
      title="Memproses Konfirmasi Email..."
      subtitle="Sebentar ya, sesi akun Pasa Prelove kamu sedang disiapkan."
    />
  );
}
