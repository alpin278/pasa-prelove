"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useClientAuth } from "@/lib/useClientAuth";
import { isAuthRoute } from "@/lib/routes";
import { LogoutButton } from "@/components/auth/LogoutButton";
import { SupportNavButton } from "@/components/SupportNavButton";
import { AvatarInisial } from "@/components/ui/AvatarInisial";
import { CART_UPDATED_EVENT, readCartItems } from "@/lib/cart";

function navLinkClass(active: boolean) {
  return `relative py-1 transition-colors duration-150 ${
    active
      ? "text-brand-700 font-semibold after:absolute after:left-0 after:right-0 after:-bottom-0.5 after:h-0.5 after:rounded-full after:bg-brand-600"
      : "text-ink hover:text-brand-700"
  }`;
}

export function Navbar() {
  const pathname = usePathname();
  const { isLoggedIn, nama, email, fotoUrl, role, isAdmin } = useClientAuth();
  const [menuOpen, setMenuOpen] = useState(false);
  const [cartCount, setCartCount] = useState(0);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setMenuOpen(false);
  }, [pathname]);

  useEffect(() => {
    function syncCart() {
      setCartCount(readCartItems().length);
    }
    syncCart();
    window.addEventListener(CART_UPDATED_EVENT, syncCart);
    window.addEventListener("storage", syncCart);
    return () => {
      window.removeEventListener(CART_UPDATED_EVENT, syncCart);
      window.removeEventListener("storage", syncCart);
    };
  }, []);

  useEffect(() => {
    if (!menuOpen) return;
    function onClickOutside(e: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    }
    document.addEventListener("mousedown", onClickOutside);
    return () => document.removeEventListener("mousedown", onClickOutside);
  }, [menuOpen]);

  const isActive = (href: string) =>
    href === "/" ? pathname === "/" : pathname.startsWith(href);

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

          <nav className="hidden md:flex items-center gap-5 text-sm font-medium">
            <Link href="/" className={navLinkClass(isActive("/"))}>
              Beranda
            </Link>
            <Link href="/jelajah" className={navLinkClass(isActive("/jelajah"))}>
              Jelajah
            </Link>
            <Link href="/kos" className={navLinkClass(isActive("/kos"))}>
              Kos
            </Link>
            {isLoggedIn && !isAdmin && (
              <Link
                href="/dashboard"
                className={navLinkClass(isActive("/dashboard"))}
              >
                Dashboard
              </Link>
            )}
            {isLoggedIn && isAdmin && (
              <Link href="/admin" className={navLinkClass(isActive("/admin"))}>
                Panel Admin
              </Link>
            )}
          </nav>
        </div>

        <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0">
          {!isAdmin && (
            <Link
              href="/keranjang"
              className="relative inline-flex items-center justify-center w-8 h-8 sm:w-9 sm:h-9 rounded-[10px] sm:rounded-[12px] border border-line text-ink shrink-0"
              aria-label="Keranjang minat"
            >
              <i className="bi bi-cart3 text-xs sm:text-sm" aria-hidden="true" />
              {cartCount > 0 && (
                <span className="absolute -top-1.5 -right-1.5 min-w-[16px] h-4 px-1 rounded-full bg-accent-pink text-white text-[9px] font-bold inline-flex items-center justify-center tabular-nums">
                  {cartCount > 99 ? "99+" : cartCount}
                </span>
              )}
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
                <div className="relative" ref={menuRef}>
                  <button
                    type="button"
                    onClick={() => setMenuOpen((v) => !v)}
                    aria-haspopup="menu"
                    aria-expanded={menuOpen}
                    className="inline-flex items-center gap-1.5 px-2 py-1 sm:px-2.5 md:px-3 md:py-1.5 rounded-[10px] sm:rounded-[12px] border border-line text-[11px] sm:text-xs md:text-sm font-medium text-ink hover:opacity-80 whitespace-nowrap transition-opacity duration-150 cursor-pointer"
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
                    <i
                      className={`bi bi-chevron-down text-[10px] transition-transform duration-150 ${menuOpen ? "rotate-180" : ""}`}
                      aria-hidden="true"
                    />
                  </button>
                  {menuOpen && (
                    <div
                      role="menu"
                      className="absolute right-0 top-[calc(100%+8px)] w-52 rounded-[14px] border border-line bg-surface shadow-lg p-1.5 z-40"
                    >
                      <Link
                        href="/dashboard"
                        role="menuitem"
                        className="flex items-center gap-2 px-3 py-2 rounded-[10px] text-sm text-ink hover:bg-page transition-colors duration-150"
                      >
                        <i className="bi bi-speedometer2 text-brand-700" aria-hidden="true" />
                        Dashboard
                      </Link>
                      <Link
                        href="/dashboard/kos"
                        role="menuitem"
                        className="flex items-center gap-2 px-3 py-2 rounded-[10px] text-sm text-ink hover:bg-page transition-colors duration-150"
                      >
                        <i className="bi bi-house-door text-brand-700" aria-hidden="true" />
                        Kos Saya
                      </Link>
                      <Link
                        href="/rating"
                        role="menuitem"
                        className="flex items-center gap-2 px-3 py-2 rounded-[10px] text-sm text-ink hover:bg-page transition-colors duration-150"
                      >
                        <i className="bi bi-star text-brand-700" aria-hidden="true" />
                        Beri Rating
                      </Link>
                      <Link
                        href="/dashboard/profil"
                        role="menuitem"
                        className="flex items-center gap-2 px-3 py-2 rounded-[10px] text-sm text-ink hover:bg-page transition-colors duration-150"
                      >
                        <i className="bi bi-person text-brand-700" aria-hidden="true" />
                        Profil
                      </Link>
                      <div className="my-1 border-t border-line" />
                      <div className="px-1 pb-1">
                        <LogoutButton variant="solid" className="w-full" />
                      </div>
                    </div>
                  )}
                </div>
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
