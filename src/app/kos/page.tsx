import type { Metadata } from "next";
import Link from "next/link";
import { getKecamatanList } from "@/lib/queries";
import { getPublicKosListings } from "@/lib/kosQueries";
import { PASA_WHATSAPP_NUMBER, SITE_URL } from "@/lib/constants";
import { SetupNotice } from "@/components/SetupNotice";
import { KosCard } from "@/components/kos/KosCard";
import { KosFilterBar } from "@/components/kos/KosFilterBar";

export const revalidate = 60;

interface KosSearchParams {
  tipe?: string;
  kecamatan?: string;
  kelurahan?: string;
  kampus?: string;
  maxHarga?: string;
  fasilitas?: string;
  urutan?: string;
  tersedia?: string;
}

export const metadata: Metadata = {
  title: "Info Kos di Kota Padang",
  description:
    "Temukan kos putra, putri, dan campur di Kota Padang dekat UNP, Unand, UIN Imam Bonjol, Universitas Bung Hatta, dan Politeknik Negeri Padang. Hubungi pemilik langsung via WhatsApp.",
  alternates: {
    canonical: `${SITE_URL}/kos`,
  },
  openGraph: {
    type: "website",
    locale: "id_ID",
    url: `${SITE_URL}/kos`,
    siteName: "Pasa Prelove",
    title: "Info Kos di Kota Padang | Pasa Prelove",
    description:
      "Cari info kos murah dan nyaman di Kota Padang. Filter tipe, kecamatan, kampus terdekat, harga, dan fasilitas.",
    images: [
      {
        url: "/opengraph-image",
        width: 1200,
        height: 630,
        alt: "Info Kos di Kota Padang — Pasa Prelove",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Info Kos di Kota Padang | Pasa Prelove",
    description:
      "Cari info kos murah dan nyaman di Kota Padang. Hubungi pemilik langsung via WhatsApp.",
    images: ["/twitter-image"],
  },
};

export default async function KosListPage({
  searchParams,
}: {
  searchParams: Promise<KosSearchParams>;
}) {
  const sp = await searchParams;
  const tipe = (sp.tipe ?? "").trim();
  const kecamatan = (sp.kecamatan ?? "").trim();
  const kelurahan = (sp.kelurahan ?? "").trim();
  const kampus = (sp.kampus ?? "").trim();
  const maxHarga = (sp.maxHarga ?? "").trim();
  const urutan = (sp.urutan ?? "terbaru").trim();
  const fasilitas = (sp.fasilitas ?? "")
    .split(",")
    .map((f) => f.trim())
    .filter(Boolean);
  const onlyAvailable = (sp.tersedia ?? "1") !== "0";

  const [kecamatanList, kosList] = await Promise.all([
    getKecamatanList(),
    getPublicKosListings({
      tipe,
      kecamatan,
      kelurahan,
      kampus,
      maxHarga,
      fasilitas,
      urutan,
      onlyAvailable,
    }),
  ]);

  const mintaDicarikanUrl = `https://wa.me/${PASA_WHATSAPP_NUMBER}?text=${encodeURIComponent(
    `Halo Kak, saya sedang mencari kos di Padang lewat Pasa Prelove${tipe ? `, tipe ${tipe}` : ""}${kelurahan ? `, kelurahan ${kelurahan}` : ""}${kecamatan ? `, kecamatan ${kecamatan}` : ""}${kampus ? `, dekat ${kampus}` : ""}${maxHarga ? `, harga maksimal Rp${Number(maxHarga).toLocaleString("id-ID")}` : ""}. Belum ada yang cocok di situs, bisa dibantu carikan?`
  )}`;

  const hasOtherFilter = Boolean(
    tipe ||
      kecamatan ||
      kelurahan ||
      kampus ||
      maxHarga ||
      fasilitas.length > 0 ||
      (urutan && urutan !== "terbaru")
  );

  return (
    <div>
      <SetupNotice />

      <div className="max-w-6xl mx-auto px-4 py-5 md:py-8 space-y-5">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
          <div className="space-y-1">
            <h1 className="font-display text-xl sm:text-2xl md:text-3xl font-extrabold text-ink leading-tight">
              Info Kos di Kota Padang
            </h1>
            <p className="text-xs sm:text-sm text-muted">
              Menampilkan{" "}
              <strong className="text-ink tabular-nums">
                {kosList.length}
              </strong>{" "}
              kos di Kota Padang
              {kelurahan ? ` • ${kelurahan}` : ""}
              {kecamatan ? ` • ${kecamatan}` : ""}
              {kampus ? ` • Dekat ${kampus}` : ""}
            </p>
          </div>
          <Link
            href="/mulai?tujuan=kos"
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-[12px] bg-brand-600 hover:opacity-95 text-white text-sm font-semibold shrink-0 transition-opacity duration-150"
          >
            <i className="bi bi-house-add" aria-hidden="true" />
            <span>Pasang Kos</span>
          </Link>
        </div>

        {/* Filter */}
        <KosFilterBar
          kecamatanList={kecamatanList}
          initialFilters={{
            tipe,
            kecamatan,
            kelurahan,
            kampus,
            maxHarga,
            fasilitas,
            urutan,
            onlyAvailable,
          }}
        />

        {/* Daftar Kos */}
        {kosList.length === 0 ? (
          <div className="rounded-[20px] bg-surface border border-line p-8 md:p-12 text-center space-y-4">
            <div className="w-14 h-14 mx-auto rounded-full bg-pastel-teal text-brand-700 flex items-center justify-center">
              <i className="bi bi-house-door text-2xl" aria-hidden="true" />
            </div>
            <div className="space-y-1 max-w-md mx-auto">
              <h2 className="font-display text-base md:text-lg font-bold text-ink">
                {hasOtherFilter
                  ? "Belum ada kos yang cocok dengan saringan Anda"
                  : onlyAvailable
                    ? "Belum ada kamar kos yang tersedia saat ini"
                    : "Belum ada info kos yang tayang"}
              </h2>
              <p className="text-xs sm:text-sm text-muted">
                Coba longgarkan saringan, atau minta dibantu carikan lewat
                WhatsApp CS Pasa Prelove. Punya kamar kos kosong? Pasang info
                kos gratis lewat tombol Pasang Kos di atas.
              </p>
            </div>
            <div className="flex flex-wrap items-center justify-center gap-2.5">
              <a
                href={mintaDicarikanUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-[12px] bg-brand-600 hover:opacity-95 text-white text-sm font-semibold transition-opacity duration-150"
              >
                <i className="bi bi-whatsapp" aria-hidden="true" />
                <span>Minta Dicarikan via WhatsApp</span>
              </a>
              {onlyAvailable && !hasOtherFilter && (
                <Link
                  href="/kos?tersedia=0"
                  scroll={false}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-[12px] border border-line text-sm font-semibold text-ink hover:border-brand-500"
                >
                  <i className="bi bi-door-closed" aria-hidden="true" />
                  <span>Lihat Kos Penuh Juga</span>
                </Link>
              )}
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-4">
            {kosList.map((kos) => (
              <KosCard key={kos.id} kos={kos} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
