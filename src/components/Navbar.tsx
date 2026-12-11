"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useClientAuth } from "@/lib/useClientAuth";
import { isAuthRoute } from "@/lib/routes";
import { LogoutButton } from "@/components/auth/LogoutButton";
import { SupportNavButton } from "@/components/SupportNavButton";
import { AvatarInisial } from "@/components/ui/AvatarInisial";

export function Navbar() {
  const pathname = usePathname();
  const { isLoggedIn, nama, email, fotoUrl, role, isAdmin } = useClientAuth();

  // Rute autentikasi tampil bersih tanpa navbar utama
  if (isAuthRoute(pathname)) {
    return null;
  }

  return (
    <header className="border-b border-line bg-surface sticky top-0 z-30">
      <div className="max-w-6xl mx-auto px-3 sm:px-4 h-16 flex items-center justify-between gap-2 sm:gap-3">
        <div className="flex items-center gap-6 min-w-0">
          <Link
            href={isAdmin ? "/admin" : "/"}
            className="font-display text-[15px] sm:text-lg md:text-xl font-extrabold tracking-tight text-brand-700 flex items-center gap-1.5 sm:gap-2 whitespace-nowrap shrink-0"
          >
            <span className="inline-flex items-center justify-center w-7 h-7 sm:w-8 sm:h-8 rounded-[9px] sm:rounded-[10px] bg-brand-600 text-white text-xs sm:text-sm shrink-0">
              <i className="bi bi-bag-heart" aria-hidden="true" />
            </span>
            <span>Pasa Prelove</span>
          </Link>

          <nav className="hidden md:flex items-center gap-4 text-sm font-medium">
            <Link
              href="/"
              className="text-ink hover:text-brand-700 transition-opacity duration-150"
            >
              Beranda
            </Link>
            <Link
              href="/jelajah"
              className="text-ink hover:text-brand-700 transition-opacity duration-150"
            >
              Jelajah
            </Link>
            <Link
              href="/kos"
              className="text-ink hover:text-brand-700 transition-opacity duration-150"
            >
              Kos
            </Link>
            {!isAdmin && (
              <Link
                href="/rating"
                className="text-ink hover:text-brand-700 transition-opacity duration-150"
              >
                Beri Rating
              </Link>
            )}
            {isLoggedIn && !isAdmin && (
              <Link
                href="/dashboard"
                className="text-ink hover:text-brand-700 transition-opacity duration-150"
              >
                Dashboard Penjual
              </Link>
            )}
            {isLoggedIn && isAdmin && (
              <Link
                href="/admin"
                className="text-brand-700 font-semibold hover:opacity-80 transition-opacity duration-150"
              >
                Panel Admin
              </Link>
            )}
          </nav>
        </div>

        <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0">
          {!isAdmin && (
            <Link
              href="/jelajah"
              className="md:hidden inline-flex items-center justify-center w-8 h-8 sm:w-9 sm:h-9 rounded-[10px] sm:rounded-[12px] border border-line text-ink shrink-0"
              aria-label="Jelajah barang"
            >
              <i className="bi bi-search text-xs sm:text-sm" aria-hidden="true" />
            </Link>
          )}

          {/* Tombol Dukung selalu terlihat di header sticky (sebelum Masuk / Profil) */}
          <SupportNavButton />

          {isLoggedIn ? (
            isAdmin ? (
              <>
                <Link
                  href="/admin"
                  className="inline-flex items-center gap-1.5 px-2 py-1.5 sm:px-2.5 md:px-3.5 md:py-2 rounded-[10px] sm:rounded-[12px] bg-brand-600 hover:opacity-95 text-white text-[11px] sm:text-xs md:text-sm font-semibold whitespace-nowrap transition-opacity duration-150"
                >
                  <AvatarInisial
                    nama={nama}
                    email={email}
                    fotoUrl={fotoUrl}
                    size="xs"
                    className="border-white/40"
                  />
                  <span className="sm:hidden">Admin</span>
                  <span className="hidden sm:inline">
                    {role === "super_admin" ? "Super Admin" : "Panel Admin"}
                  </span>
                </Link>
                {/* Tombol Keluar di navbar hanya tampil di desktop; di mobile ada di menu Profil */}
                <LogoutButton className="hidden md:inline-flex" />
              </>
            ) : (
              <>
                <Link
                  href="/dashboard/tambah"
                  className="hidden md:inline-flex items-center gap-1.5 px-3.5 py-2 rounded-[12px] bg-brand-600 hover:opacity-95 text-white text-sm font-semibold transition-opacity duration-150"
                >
                  <i className="bi bi-plus-circle" aria-hidden="true" />
                  <span>Posting Barang</span>
                </Link>
                <Link
                  href="/dashboard"
                  className="inline-flex items-center gap-1.5 px-2 py-1 sm:px-2.5 md:px-3 md:py-1.5 rounded-[10px] sm:rounded-[12px] border border-line text-[11px] sm:text-xs md:text-sm font-medium text-ink hover:opacity-80 whitespace-nowrap transition-opacity duration-150"
                >
                  <AvatarInisial
                    nama={nama}
                    email={email}
                    fotoUrl={fotoUrl}
                    size="xs"
                  />
                  <span className="max-w-[60px] sm:max-w-[90px] md:max-w-none truncate">
                    {nama ?? "Akun"}
                  </span>
                </Link>
                {/* Tombol Keluar di navbar hanya tampil di desktop; di mobile ada di menu Profil */}
                <LogoutButton className="hidden md:inline-flex" />
              </>
            )
          ) : (
            <>
              <Link
                href="/masuk"
                className="px-2.5 py-1.5 sm:px-3 md:px-3.5 md:py-2 rounded-[10px] sm:rounded-[12px] border border-line text-[11px] sm:text-xs md:text-sm font-medium text-ink hover:opacity-80 whitespace-nowrap transition-opacity duration-150"
              >
                Masuk
              </Link>
              <Link
                href="/daftar"
                className="hidden md:inline-flex px-3.5 py-2 rounded-[12px] bg-brand-600 hover:opacity-95 text-white text-sm font-semibold whitespace-nowrap transition-opacity duration-150"
              >
                Daftar Penjual
              </Link>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
