"use client";

import Link from "next/link";
import { useClientAuth } from "@/lib/useClientAuth";

export function HomeGuestSellerCta() {
  const { isLoggedIn } = useClientAuth();

  // Pengguna yang sudah login sudah memiliki tombol Jual di Navbar (desktop) / Bottom Nav (mobile)
  if (isLoggedIn) {
    return null;
  }

  return (
    <section className="max-w-6xl mx-auto px-4 py-2 md:py-4">
      <div className="rounded-[20px] bg-pastel-blue border border-line p-5 md:p-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-base md:text-lg font-bold text-ink">
            Punya barang bekas layak pakai di Padang?
          </h2>
          <p className="text-xs md:text-sm text-muted">
            Gratis selamanya, langsung tayang tanpa menunggu antrean persetujuan.
          </p>
        </div>
        <Link
          href="/daftar"
          className="px-5 py-2.5 rounded-[12px] bg-brand-600 hover:opacity-95 text-white text-sm font-semibold shrink-0 transition-opacity duration-150"
        >
          Daftar
        </Link>
      </div>
    </section>
  );
}
