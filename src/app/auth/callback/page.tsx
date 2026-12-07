"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import type { EmailOtpType } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase/client";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { refreshClientAuthState } from "@/lib/useClientAuth";
import { isAdminRole } from "@/lib/constants";
import { AuthTransitionScreen } from "@/components/ui/Spinner";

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

      const code = search.get("code");
      const tokenHash = search.get("token_hash");
      const otpType = search.get("type") as EmailOtpType | null;
      const accessToken = hash.get("access_token");
      const refreshToken = hash.get("refresh_token");

      let sessionFormed = false;

      try {
        if (code) {
          const { data, error } = await supabase.auth.exchangeCodeForSession(
            code
          );
          if (!error && data.session) {
            sessionFormed = true;
          }
        } else if (tokenHash && otpType) {
          const { data, error } = await supabase.auth.verifyOtp({
            token_hash: tokenHash,
            type: otpType,
          });
          if (!error && data.session) {
            sessionFormed = true;
          }
        } else if (accessToken && refreshToken) {
          const { data, error } = await supabase.auth.setSession({
            access_token: accessToken,
            refresh_token: refreshToken,
          });
          if (!error && data.session) {
            sessionFormed = true;
          }
        }

        if (!sessionFormed) {
          const { data } = await supabase.auth.getSession();
          if (data.session) {
            sessionFormed = true;
          }
        }
      } catch {
        sessionFormed = false;
      }

      if (cancelled) return;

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
        // Email terkonfirmasi tanpa sesi aktif di browser ini -> arahkan ke /masuk dengan banner sukses
        router.replace("/masuk?confirmed=1");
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
