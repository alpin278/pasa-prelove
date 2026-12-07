"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import {
  clearBrowserSupabaseCookies,
  clearClientAuthState,
} from "@/lib/useClientAuth";
import { Spinner } from "@/components/ui/Spinner";

interface LogoutButtonProps {
  variant?: "navbar" | "solid";
  className?: string;
}

export function LogoutButton({
  variant = "navbar",
  className = "",
}: LogoutButtonProps) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);

  async function handleLogout() {
    if (loading) return;
    setLoading(true);

    try {
      // 1. Akhiri sesi di browser Supabase client (trigger onAuthStateChange SIGNED_OUT)
      if (isSupabaseConfigured()) {
        try {
          const supabase = createClient();
          await supabase.auth.signOut();
        } catch {
          // Tetap lanjutkan pembersihan cookie & sesi server
        }
      }

      // 2. Hapus cookie sb-* yang terbaca di browser
      clearBrowserSupabaseCookies();

      // 3. Akhiri sesi & hapus semua cookie sb-* di sisi server
      try {
        await fetch("/api/auth/logout", {
          method: "POST",
          credentials: "include",
          cache: "no-store",
        });
      } catch {
        // Abaikan error jaringan sementara; state klien tetap dibersihkan
      }

      // 4. Bersihkan state auth klien secara langsung -> Navbar & MobileBottomNav langsung jadi tamu
      clearClientAuthState();

      // 5. Segarkan RSC cache dan arahkan ke beranda
      router.refresh();
      router.push("/");
    } finally {
      setLoading(false);
    }
  }

  if (variant === "solid") {
    return (
      <button
        type="button"
        onClick={handleLogout}
        disabled={loading}
        className={`inline-flex items-center justify-center gap-2 px-4 py-2 rounded-[12px] border border-danger/40 text-danger text-sm font-semibold hover:opacity-85 disabled:opacity-60 transition-opacity duration-150 cursor-pointer ${className}`}
      >
        {loading ? (
          <>
            <Spinner size="xs" tone="danger" />
            <span>Memproses...</span>
          </>
        ) : (
          <>
            <i className="bi bi-box-arrow-right" aria-hidden="true" />
            <span>Keluar</span>
          </>
        )}
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={handleLogout}
      disabled={loading}
      aria-label={loading ? "Memproses keluar akun" : "Keluar akun"}
      className={`inline-flex items-center justify-center gap-1.5 min-w-[32px] h-8 sm:min-w-[36px] sm:h-9 md:w-auto md:h-auto px-2 md:px-3 md:py-2 rounded-[10px] sm:rounded-[12px] border border-line text-xs sm:text-sm text-muted hover:text-danger hover:border-danger disabled:opacity-60 transition-opacity duration-150 cursor-pointer shrink-0 whitespace-nowrap ${className}`}
    >
      {loading ? (
        <>
          <Spinner size="xs" tone="brand" />
          <span className="hidden md:inline">Memproses...</span>
        </>
      ) : (
        <>
          <i className="bi bi-box-arrow-right" aria-hidden="true" />
          <span className="hidden md:inline">Keluar</span>
        </>
      )}
    </button>
  );
}
