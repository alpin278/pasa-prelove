"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { CART_UPDATED_EVENT, readCartItems } from "@/lib/cart";

interface MobileBottomNavProps {
  isLoggedIn: boolean;
  isAdmin: boolean;
}

export function MobileBottomNav({ isLoggedIn, isAdmin }: MobileBottomNavProps) {
  const pathname = usePathname();
  const [visible, setVisible] = useState(true);
  const [cartCount, setCartCount] = useState(0);

  const lastScrollYRef = useRef(0);
  const tickingRef = useRef(false);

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
          lastScrollYRef.current = currentY;
        }

        tickingRef.current = false;
      });
    }

    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const profileHref = isLoggedIn
    ? isAdmin
      ? "/admin"
      : "/dashboard"
    : "/masuk";
  const sellHref = isAdmin ? "/admin" : "/dashboard/tambah";

  const isHomeActive = pathname === "/";
  const isExploreActive = pathname.startsWith("/jelajah");
  const isSellActive = pathname.startsWith("/dashboard/tambah");
  const isCartActive = pathname.startsWith("/keranjang");
  const isProfileActive =
    (pathname.startsWith("/dashboard") && !pathname.startsWith("/dashboard/tambah")) ||
    pathname.startsWith("/admin") ||
    pathname === "/masuk" ||
    pathname === "/daftar";

  return (
    <nav
      aria-label="Navigasi bawah ponsel"
      className={`md:hidden fixed left-4 right-4 mx-auto w-[calc(100%-32px)] max-w-[480px] z-40 transition-[transform,opacity] duration-300 ease-out ${
        visible
          ? "translate-y-0 opacity-100 pointer-events-auto"
          : "translate-y-[120%] opacity-0 pointer-events-none"
      }`}
      style={{ bottom: "calc(16px + env(safe-area-inset-bottom, 0px))" }}
    >
      <div className="h-16 rounded-[999px] bg-surface/90 backdrop-blur-md border border-line shadow-[0_10px_28px_rgba(23,50,58,0.12)] px-2 grid grid-cols-5 items-center">
        {/* 1. Beranda */}
        <Link
          href="/"
          className={`min-h-[44px] min-w-[44px] flex flex-col items-center justify-center gap-0.5 rounded-[999px] px-1 transition-opacity duration-150 ${
            isHomeActive ? "text-brand-700 font-semibold" : "text-muted"
          }`}
        >
          <span
            className={`px-2.5 py-0.5 rounded-full inline-flex items-center justify-center ${
              isHomeActive ? "bg-pastel-teal/80" : ""
            }`}
          >
            <i
              className={`bi ${isHomeActive ? "bi-house-fill" : "bi-house"} text-[18px]`}
              aria-hidden="true"
            />
          </span>
          <span className="text-[10px] leading-none">Beranda</span>
        </Link>

        {/* 2. Jelajah */}
        <Link
          href="/jelajah"
          className={`min-h-[44px] min-w-[44px] flex flex-col items-center justify-center gap-0.5 rounded-[999px] px-1 transition-opacity duration-150 ${
            isExploreActive ? "text-brand-700 font-semibold" : "text-muted"
          }`}
        >
          <span
            className={`px-2.5 py-0.5 rounded-full inline-flex items-center justify-center ${
              isExploreActive ? "bg-pastel-teal/80" : ""
            }`}
          >
            <i
              className={`bi ${isExploreActive ? "bi-grid-fill" : "bi-grid"} text-[18px]`}
              aria-hidden="true"
            />
          </span>
          <span className="text-[10px] leading-none">Jelajah</span>
        </Link>

        {/* 3. Jual (Tengah menembus tepi atas kapsul) */}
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
            <i className="bi bi-plus-lg text-[22px] leading-none" aria-hidden="true" />
          </span>
          <span
            className={`text-[10px] leading-none mt-1 ${
              isSellActive ? "text-brand-700 font-semibold" : "text-muted font-medium"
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

        {/* 5. Profil */}
        <Link
          href={profileHref}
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
              className={`bi ${isProfileActive ? "bi-person-fill" : "bi-person"} text-[18px]`}
              aria-hidden="true"
            />
          </span>
          <span className="text-[10px] leading-none">Profil</span>
        </Link>
      </div>
    </nav>
  );
}
