"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { CART_UPDATED_EVENT, readCartItems } from "@/lib/cart";
import { isAuthRoute } from "@/lib/routes";
import { useClientAuth } from "@/lib/useClientAuth";
import { AvatarInisial } from "@/components/ui/AvatarInisial";
import { LogoutButton } from "@/components/auth/LogoutButton";

export function MobileBottomNav() {
  const { isLoggedIn, isAdmin, nama, email, fotoUrl, role } = useClientAuth();
  const pathname = usePathname();
  const [visible, setVisible] = useState(true);
  const [cartCount, setCartCount] = useState(0);
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);

  const lastScrollYRef = useRef(0);
  const tickingRef = useRef(false);
  const menuContainerRef = useRef<HTMLDivElement>(null);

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

  // Tutup menu profil saat pindah rute atau saat logout
  useEffect(() => {
    setProfileMenuOpen(false);
  }, [pathname, isLoggedIn]);

  // Tutup menu profil saat klik di luar atau tekan Escape
  useEffect(() => {
    if (!profileMenuOpen) return;

    function onClickOutside(e: MouseEvent) {
      if (
        menuContainerRef.current &&
        !menuContainerRef.current.contains(e.target as Node)
      ) {
        setProfileMenuOpen(false);
      }
    }

    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") setProfileMenuOpen(false);
    }

    document.addEventListener("mousedown", onClickOutside);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("mousedown", onClickOutside);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [profileMenuOpen]);

  useEffect(() => {
    lastScrollYRef.current = window.scrollY;

    function onScroll() {
      if (tickingRef.current) return;
      tickingRef.current = true;

      window.requestAnimationFrame(() => {
        const currentY = window.scrollY;
        const diff = currentY - lastScrollYRef.current;

        if (currentY <= 16) {
          setVisible(true);
          lastScrollYRef.current = currentY;
        } else if (Math.abs(diff) >= 10) {
          setVisible(diff < 0);
          if (diff > 0) setProfileMenuOpen(false);
          lastScrollYRef.current = currentY;
        }

        tickingRef.current = false;
      });
    }

    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // Rute autentikasi tampil bersih tanpa navigasi bawah
  if (isAuthRoute(pathname)) {
    return null;
  }

  const sellHref = isAdmin ? "/admin" : "/dashboard/tambah";

  const isHomeActive = pathname === "/";
  const isExploreActive = pathname.startsWith("/jelajah");
  const isKosActive = pathname.startsWith("/kos");
  const isSellActive = pathname.startsWith("/dashboard/tambah");
  const isCartActive = pathname.startsWith("/keranjang");
  const isProfileActive =
    profileMenuOpen ||
    (pathname.startsWith("/dashboard") && !pathname.startsWith("/dashboard/tambah")) ||
    pathname.startsWith("/admin");

  return (
    <div ref={menuContainerRef} className="md:hidden">
      {/* Menu Profil Mobile (berisi satu-satunya tombol Keluar di mobile) */}
      {isLoggedIn && profileMenuOpen && (
        <div
          role="menu"
          aria-label="Menu Profil"
          className="fixed left-4 right-4 mx-auto w-[calc(100%-32px)] max-w-[480px] z-40 rounded-[20px] bg-surface-elevated border border-line shadow-2xl p-4 space-y-3 animate-modal-card"
          style={{ bottom: "calc(92px + env(safe-area-inset-bottom, 0px))" }}
        >
          <div className="flex items-center gap-3 pb-3 border-b border-line">
            <AvatarInisial
              nama={nama}
              email={email}
              fotoUrl={fotoUrl}
              size="md"
            />
            <div className="min-w-0 flex-1">
              <p className="font-display text-sm font-bold text-ink truncate">
                {nama ?? "Akun"}
              </p>
              <p className="text-xs text-muted truncate">
                {email ?? (isAdmin ? role : "Penjual Pasa Prelove")}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setProfileMenuOpen(false)}
              aria-label="Tutup menu profil"
              className="w-8 h-8 rounded-full border border-line text-muted hover:text-ink inline-flex items-center justify-center cursor-pointer"
            >
              <i className="bi bi-x-lg text-xs" aria-hidden="true" />
            </button>
          </div>

          <div className="grid grid-cols-1 gap-1 text-sm">
            {isAdmin ? (
              <Link
                href="/admin"
                onClick={() => setProfileMenuOpen(false)}
                className="flex items-center gap-2.5 px-3 py-2.5 rounded-[12px] text-ink font-medium hover:bg-pastel-teal/60"
              >
                <i
                  className="bi bi-shield-lock-fill text-brand-700"
                  aria-hidden="true"
                />
                <span>
                  {role === "super_admin" ? "Panel Super Admin" : "Panel Admin"}
                </span>
              </Link>
            ) : (
              <>
                <Link
                  href="/dashboard"
                  onClick={() => setProfileMenuOpen(false)}
                  className="flex items-center gap-2.5 px-3 py-2.5 rounded-[12px] text-ink font-medium hover:bg-pastel-teal/60"
                >
                  <i className="bi bi-grid text-brand-700" aria-hidden="true" />
                  <span>Dashboard Penjual</span>
                </Link>
                <Link
                  href="/dashboard/kos"
                  onClick={() => setProfileMenuOpen(false)}
                  className="flex items-center gap-2.5 px-3 py-2.5 rounded-[12px] text-ink font-medium hover:bg-pastel-teal/60"
                >
                  <i className="bi bi-house-door text-brand-700" aria-hidden="true" />
                  <span>Kos Saya</span>
                </Link>
                <Link
                  href="/dashboard/profil"
                  onClick={() => setProfileMenuOpen(false)}
                  className="flex items-center gap-2.5 px-3 py-2.5 rounded-[12px] text-ink font-medium hover:bg-pastel-teal/60"
                >
                  <i className="bi bi-person text-brand-700" aria-hidden="true" />
                  <span>Ubah Profil Penjual</span>
                </Link>
                <Link
                  href="/rating"
                  onClick={() => setProfileMenuOpen(false)}
                  className="flex items-center gap-2.5 px-3 py-2.5 rounded-[12px] text-ink font-medium hover:bg-pastel-teal/60"
                >
                  <i className="bi bi-star text-brand-700" aria-hidden="true" />
                  <span>Beri Rating Transaksi</span>
                </Link>
              </>
            )}
          </div>

          <div className="pt-2 border-t border-line">
            <LogoutButton variant="solid" className="w-full" />
          </div>
        </div>
      )}

      <nav
        aria-label="Navigasi bawah ponsel"
        className={`fixed left-4 right-4 mx-auto w-[calc(100%-32px)] max-w-[480px] z-40 transition-[transform,opacity] duration-300 ease-out ${
          visible
            ? "translate-y-0 opacity-100 pointer-events-auto"
            : "translate-y-[120%] opacity-0 pointer-events-none"
        }`}
        style={{ bottom: "calc(16px + env(safe-area-inset-bottom, 0px))" }}
      >
        <div className="h-16 rounded-[999px] bg-surface/95 backdrop-blur-[4px] border border-line shadow-[0_8px_22px_rgba(23,50,58,0.12)] px-1.5 grid grid-cols-6 items-center">
          {/* 1. Beranda */}
          <Link
            href="/"
            className={`min-h-[44px] min-w-[40px] flex flex-col items-center justify-center gap-0.5 rounded-[999px] px-0.5 transition-opacity duration-150 ${
              isHomeActive ? "text-brand-700 font-semibold" : "text-muted"
            }`}
          >
            <span
              className={`px-2 py-0.5 rounded-full inline-flex items-center justify-center ${
                isHomeActive ? "bg-pastel-teal/80" : ""
              }`}
            >
              <i
                className={`bi ${isHomeActive ? "bi-house-fill" : "bi-house"} text-[17px]`}
                aria-hidden="true"
              />
            </span>
            <span className="text-[10px] leading-none">Beranda</span>
          </Link>

          {/* 2. Jelajah */}
          <Link
            href="/jelajah"
            className={`min-h-[44px] min-w-[40px] flex flex-col items-center justify-center gap-0.5 rounded-[999px] px-0.5 transition-opacity duration-150 ${
              isExploreActive ? "text-brand-700 font-semibold" : "text-muted"
            }`}
          >
            <span
              className={`px-2 py-0.5 rounded-full inline-flex items-center justify-center ${
                isExploreActive ? "bg-pastel-teal/80" : ""
              }`}
            >
              <i
                className={`bi ${isExploreActive ? "bi-grid-fill" : "bi-grid"} text-[17px]`}
                aria-hidden="true"
              />
            </span>
            <span className="text-[10px] leading-none">Jelajah</span>
          </Link>

          {/* 3. Kos */}
          <Link
            href="/kos"
            className={`min-h-[44px] min-w-[40px] flex flex-col items-center justify-center gap-0.5 rounded-[999px] px-0.5 transition-opacity duration-150 ${
              isKosActive ? "text-brand-700 font-semibold" : "text-muted"
            }`}
          >
            <span
              className={`px-2 py-0.5 rounded-full inline-flex items-center justify-center ${
                isKosActive ? "bg-pastel-teal/80" : ""
              }`}
            >
              <i
                className={`bi ${isKosActive ? "bi-house-door-fill" : "bi-house-door"} text-[17px]`}
                aria-hidden="true"
              />
            </span>
            <span className="text-[10px] leading-none">Kos</span>
          </Link>

          {/* 3. Jual */}
          <Link
            href={sellHref}
            aria-label="Jual barang"
            className="min-h-[44px] min-w-[44px] flex flex-col items-center justify-center -mt-4"
          >
            <span
              className={`w-[52px] h-[52px] rounded-full bg-brand-600 text-white inline-flex items-center justify-center ring-4 ring-page shadow-[0_6px_16px_rgba(35,126,136,0.32)] transition-transform duration-150 active:scale-95 ${
                isSellActive ? "brightness-95" : ""
              }`}
            >
              <i
                className="bi bi-plus-lg text-[22px] leading-none"
                aria-hidden="true"
              />
            </span>
            <span
              className={`text-[10px] leading-none mt-1 ${
                isSellActive
                  ? "text-brand-700 font-semibold"
                  : "text-muted font-medium"
              }`}
            >
              Jual
            </span>
          </Link>

          {/* 4. Keranjang */}
          <Link
            href="/keranjang"
            className={`min-h-[44px] min-w-[44px] flex flex-col items-center justify-center gap-0.5 rounded-[999px] px-1 transition-opacity duration-150 ${
              isCartActive ? "text-brand-700 font-semibold" : "text-muted"
            }`}
          >
            <span
              className={`relative px-2.5 py-0.5 rounded-full inline-flex items-center justify-center ${
                isCartActive ? "bg-pastel-teal/80" : ""
              }`}
            >
              <i
                className={`bi ${isCartActive ? "bi-cart-fill" : "bi-cart3"} text-[18px]`}
                aria-hidden="true"
              />
              {cartCount > 0 && (
                <span className="absolute -top-0.5 right-1 min-w-[16px] h-4 px-1 rounded-full bg-accent-pink text-white text-[9px] font-bold inline-flex items-center justify-center tabular-nums">
                  {cartCount > 99 ? "99+" : cartCount}
                </span>
              )}
            </span>
            <span className="text-[10px] leading-none">Keranjang</span>
          </Link>

          {/* 5. Profil (buka Menu Profil saat login, atau ke /masuk saat tamu) */}
          {isLoggedIn ? (
            <button
              type="button"
              onClick={() => setProfileMenuOpen((prev) => !prev)}
              aria-expanded={profileMenuOpen}
              aria-haspopup="menu"
              className={`min-h-[44px] min-w-[44px] flex flex-col items-center justify-center gap-0.5 rounded-[999px] px-1 transition-opacity duration-150 cursor-pointer ${
                isProfileActive ? "text-brand-700 font-semibold" : "text-muted"
              }`}
            >
              <span
                className={`px-2 py-0.5 rounded-full inline-flex items-center justify-center ${
                  isProfileActive ? "bg-pastel-teal/80" : ""
                }`}
              >
                <AvatarInisial
                  nama={nama}
                  email={email}
                  fotoUrl={fotoUrl}
                  size="xs"
                />
              </span>
              <span className="text-[10px] leading-none">Profil</span>
            </button>
          ) : (
            <Link
              href="/masuk"
              className={`min-h-[44px] min-w-[44px] flex flex-col items-center justify-center gap-0.5 rounded-[999px] px-1 transition-opacity duration-150 ${
                isProfileActive ? "text-brand-700 font-semibold" : "text-muted"
              }`}
            >
              <span
                className={`px-2.5 py-0.5 rounded-full inline-flex items-center justify-center ${
                  isProfileActive ? "bg-pastel-teal/80" : ""
                }`}
              >
                <i
                  className={`bi ${
                    isProfileActive ? "bi-person-fill" : "bi-person"
                  } text-[18px]`}
                  aria-hidden="true"
                />
              </span>
              <span className="text-[10px] leading-none">Profil</span>
            </Link>
          )}
        </div>
      </nav>
    </div>
  );
}
