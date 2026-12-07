import Link from "next/link";
import { getCurrentUserAndProfile } from "@/lib/auth";
import { isAdminRole } from "@/lib/constants";
import { logoutAction } from "@/app/actions/auth";
import { SupportNavButton } from "@/components/SupportNavButton";

export async function Navbar() {
  const { user, profile } = await getCurrentUserAndProfile();
  const isAdminAccount = isAdminRole(profile?.role ?? profile?.peran);

  return (
    <header className="border-b border-line bg-surface sticky top-0 z-30">
      <div className="max-w-6xl mx-auto px-3 sm:px-4 h-16 flex items-center justify-between gap-2 sm:gap-3">
        <div className="flex items-center gap-6 min-w-0">
          <Link
            href={isAdminAccount ? "/admin" : "/"}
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
            {!isAdminAccount && (
              <Link
                href="/rating"
                className="text-ink hover:text-brand-700 transition-opacity duration-150"
              >
                Beri Rating
              </Link>
            )}
            {user && !isAdminAccount && (
              <Link
                href="/dashboard"
                className="text-ink hover:text-brand-700 transition-opacity duration-150"
              >
                Dashboard Penjual
              </Link>
            )}
            {user && isAdminAccount && (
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
          {!isAdminAccount && (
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

          {user ? (
            isAdminAccount ? (
              <>
                <Link
                  href="/admin"
                  className="inline-flex items-center gap-1 sm:gap-1.5 px-2 py-1.5 sm:px-2.5 md:px-3.5 md:py-2 rounded-[10px] sm:rounded-[12px] bg-brand-600 hover:opacity-95 text-white text-[11px] sm:text-xs md:text-sm font-semibold whitespace-nowrap transition-opacity duration-150"
                >
                  <i className="bi bi-shield-lock-fill" aria-hidden="true" />
                  <span className="sm:hidden">Admin</span>
                  <span className="hidden sm:inline">
                    {profile?.role === "super_admin"
                      ? "Super Admin"
                      : "Panel Admin"}
                  </span>
                </Link>
                <form action={logoutAction}>
                  <button
                    type="submit"
                    className="inline-flex items-center justify-center gap-1 w-8 h-8 sm:w-9 sm:h-9 md:w-auto md:h-auto md:px-3 md:py-2 rounded-[10px] sm:rounded-[12px] border border-line text-xs sm:text-sm text-muted hover:text-danger hover:border-danger transition-opacity duration-150 cursor-pointer shrink-0"
                    aria-label="Keluar akun"
                  >
                    <i className="bi bi-box-arrow-right" aria-hidden="true" />
                    <span className="hidden md:inline">Keluar</span>
                  </button>
                </form>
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
                  className="inline-flex items-center gap-1 sm:gap-1.5 px-2 py-1.5 sm:px-2.5 md:px-3 md:py-2 rounded-[10px] sm:rounded-[12px] border border-line text-[11px] sm:text-xs md:text-sm font-medium text-ink hover:opacity-80 whitespace-nowrap transition-opacity duration-150"
                >
                  <i className="bi bi-person" aria-hidden="true" />
                  <span className="max-w-[52px] sm:max-w-[80px] md:max-w-none truncate">
                    {profile?.nama ?? "Akun"}
                  </span>
                </Link>
                <form action={logoutAction}>
                  <button
                    type="submit"
                    className="inline-flex items-center justify-center gap-1 w-8 h-8 sm:w-9 sm:h-9 md:w-auto md:h-auto md:px-3 md:py-2 rounded-[10px] sm:rounded-[12px] border border-line text-xs sm:text-sm text-muted hover:text-danger hover:border-danger transition-opacity duration-150 cursor-pointer shrink-0"
                    aria-label="Keluar akun"
                  >
                    <i className="bi bi-box-arrow-right" aria-hidden="true" />
                    <span className="hidden md:inline">Keluar</span>
                  </button>
                </form>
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
