"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { isAuthRoute } from "@/lib/routes";

/**
 * Kepala minimal khusus rute autentikasi: hanya logo Pasa Prelove di tengah atas
 * yang mengarah kembali ke beranda, tanpa tombol Dukung, Masuk, atau navigasi kapsul.
 */
export function AuthMinimalHeader() {
  const pathname = usePathname();

  if (!isAuthRoute(pathname)) {
    return null;
  }

  return (
    <header className="w-full pt-5 sm:pt-8 pb-2 px-4 flex items-center justify-center">
      <Link
        href="/"
        aria-label="Kembali ke beranda Pasa Prelove"
        className="font-display text-lg sm:text-xl font-extrabold tracking-tight text-brand-700 inline-flex items-center gap-2 whitespace-nowrap hover:opacity-85 active:scale-[0.99] transition-[transform,opacity] duration-150"
      >
        <span className="inline-flex items-center justify-center w-8 h-8 rounded-[10px] bg-brand-600 text-white text-sm shrink-0 shadow-[0_4px_12px_rgba(35,126,136,0.22)]">
          <i className="bi bi-bag-heart" aria-hidden="true" />
        </span>
        <span>Pasa Prelove</span>
      </Link>
    </header>
  );
}
