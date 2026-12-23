"use client";

import { useClientAuth } from "@/lib/useClientAuth";

const LANGKAH = [
  { ikon: "bi-person-plus", teks: "Daftar akun gratis" },
  { ikon: "bi-camera", teks: "Foto dan isi data barang" },
  { ikon: "bi-whatsapp", teks: "Langsung tayang, pembeli chat Anda" },
] as const;

export function HomeGuestSellerCta() {
  const { isLoggedIn } = useClientAuth();

  // Pengguna yang sudah login sudah memiliki tombol Jual Barang di navigasi.
  if (isLoggedIn) {
    return null;
  }

  return (
    <section className="max-w-6xl mx-auto px-4 py-2 md:py-4">
      <div className="rounded-[20px] bg-pastel-blue border border-line p-5 md:p-6 space-y-4">
        <div>
          <h2 className="font-display text-base md:text-lg font-bold text-ink">
            Punya barang bekas layak pakai di Padang?
          </h2>
          <p className="text-xs md:text-sm text-muted">
            Pasang gratis lewat tombol Jual Barang di navigasi, langsung
            tayang tanpa menunggu antrean persetujuan.
          </p>
        </div>
        <ol className="grid gap-2 sm:grid-cols-3">
          {LANGKAH.map((langkah, idx) => (
            <li
              key={langkah.teks}
              className="flex items-center gap-2.5 rounded-[14px] bg-surface border border-line px-3 py-2.5"
            >
              <span className="inline-flex items-center justify-center w-9 h-9 rounded-[10px] bg-pastel-teal text-brand-700 shrink-0">
                <i className={`bi ${langkah.ikon}`} aria-hidden="true" />
              </span>
              <span className="text-xs md:text-sm font-semibold text-ink">
                {idx + 1}. {langkah.teks}
              </span>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
