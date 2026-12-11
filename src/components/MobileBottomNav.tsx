"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { isAuthRoute } from "@/lib/routes";
import { useClientAuth } from "@/lib/useClientAuth";
import { AvatarInisial } from "@/components/ui/AvatarInisial";

export function MobileBottomNav() {
  const { isLoggedIn, isAdmin, nama, email, fotoUrl, role } = useClientAuth();
  const pathname = usePathname();
  const [visible, setVisible] = useState(true);

  const lastScrollYRef = useRef(0);
  const tickingRef = useRef(false);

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

  // Rute autentikasi tampil bersih tanpa navigasi bawah
  if (isAuthRoute(pathname)) {
    return null;
  }

  const sellHref = isAdmin ? "/admin" : "/dashboard/tambah";

  const isHomeActive = pathname === "/";
  const isExploreActive = pathname.startsWith("/jelajah");
  const isKosActive = pathname.startsWith("/kos");
  const isSellActive = pathname.startsWith("/dashboard/tambah");
  const isProfileActive =
    pathname.startsWith("/dashboard") || pathname.startsWith("/admin");
  const profileHref = isLoggedIn ? (isAdmin ? "/admin" : "/dashboard") : "/masuk";

  return (
    <div className="md:hidden">
      <nav
        aria-label="Navigasi bawah ponsel"
        className={`fixed left-4 right-4 mx-auto w-[calc(100%-32px)] max-w-[480px] z-40 transition-[transform,opacity] duration-300 ease-out ${
          visible
            ? "translate-y-0 opacity-100 pointer-events-auto"
            : "translate-y-[120%] opacity-0 pointer-events-none"
        }`}
        style={{ bottom: "calc(16px + env(safe-area-inset-bottom, 0px))" }}
      >
        <div className="h-16 rounded-[999px] bg-surface/95 backdrop-blur-[4px] border border-line shadow-[0_8px_22px_rgba(23,50,58,0.12)] px-1.5 grid grid-cols-5 items-center">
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

          {/* 3. Jual (tengah) */}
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

          {/* 4. Kos */}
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

          {/* 5. Profil: langsung ke dashboard, menu akun cukup di dropdown kanan atas */}
          <Link
            href={profileHref}
            className={`min-h-[44px] min-w-[44px] flex flex-col items-center justify-center gap-0.5 rounded-[999px] px-1 transition-opacity duration-150 ${
              isProfileActive ? "text-brand-700 font-semibold" : "text-muted"
            }`}
          >
            <span
              className={`px-2 py-0.5 rounded-full inline-flex items-center justify-center ${
                isProfileActive ? "bg-pastel-teal/80" : ""
              }`}
            >
              {isLoggedIn ? (
                <AvatarInisial
                  nama={nama}
                  email={email}
                  fotoUrl={fotoUrl}
                  size="xs"
                />
              ) : (
                <i
                  className={`bi ${isProfileActive ? "bi-person-fill" : "bi-person"} text-[18px]`}
                  aria-hidden="true"
                />
              )}
            </span>
            <span className="text-[10px] leading-none">Profil</span>
          </Link>
        </div>
      </nav>
    </div>
  );
}
