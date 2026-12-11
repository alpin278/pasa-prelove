import { Suspense } from "react";
import Link from "next/link";
import {
  getCategories,
  getHomeFeedSignals,
  getPublicListings,
} from "@/lib/queries";
import { getLatestAvailableKos } from "@/lib/kosQueries";
import { getMobileCategoryLabel, SITE_URL } from "@/lib/constants";
import { SetupNotice } from "@/components/SetupNotice";
import { HomeSearchForm } from "@/components/HomeSearchForm";
import { HomeFeedClientSection } from "@/components/HomeFeedClientSection";
import { FeedbackBannerSection } from "@/components/FeedbackModal";
import { KosCard } from "@/components/kos/KosCard";

export const revalidate = 60;

function HomeCategoriesSkeleton() {
  return (
    <section className="max-w-6xl mx-auto px-4 py-3 md:py-6 animate-pulse">
      <div className="flex items-center justify-between mb-3 md:mb-4">
        <div className="h-6 w-24 rounded bg-line" />
        <div className="h-4 w-20 rounded bg-line/70" />
      </div>
      <div className="grid grid-cols-4 gap-2 md:gap-3">
        {Array.from({ length: 8 }).map((_, idx) => (
          <div
            key={idx}
            className="h-[74px] md:h-[66px] rounded-[14px] md:rounded-[16px] bg-surface border border-line"
          />
        ))}
      </div>
    </section>
  );
}

function HomeFeedSkeleton() {
  return (
    <section className="max-w-6xl mx-auto px-4 py-3 md:py-6 animate-pulse space-y-3">
      <div className="flex items-center justify-between">
        <div className="h-6 w-44 rounded bg-line" />
        <div className="h-4 w-20 rounded bg-line/70" />
      </div>
      <div className="flex gap-1.5">
        {Array.from({ length: 4 }).map((_, idx) => (
          <div key={idx} className="h-8 w-24 rounded-full bg-line/70" />
        ))}
      </div>
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 md:gap-4">
        {Array.from({ length: 8 }).map((_, idx) => (
          <div
            key={idx}
            className="rounded-[16px] bg-surface border border-line overflow-hidden"
          >
            <div className="aspect-[4/3] bg-line/60" />
            <div className="p-3 space-y-2">
              <div className="h-5 w-24 rounded bg-line" />
              <div className="h-4 w-full rounded bg-line/70" />
              <div className="h-3 w-2/3 rounded bg-line/60" />
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}

async function HomeCategoriesSection() {
  const categories = await getCategories();

  return (
    <section className="max-w-6xl mx-auto px-4 py-3 md:py-6">
      <div className="flex items-center justify-between gap-2 mb-3 md:mb-4">
        <h2 className="font-display text-base md:text-xl font-bold text-ink whitespace-nowrap">
          Kategori
        </h2>
        <Link
          href="/jelajah"
          className="text-xs md:text-sm font-semibold text-brand-700 hover:underline whitespace-nowrap shrink-0"
        >
          Lihat semua
        </Link>
      </div>

      <div className="grid grid-cols-4 gap-2 md:gap-3">
        {categories.map((cat) => (
          <Link
            key={cat.slug}
            href={`/jelajah?kategori=${encodeURIComponent(cat.slug)}`}
            className="min-h-[44px] flex flex-col md:flex-row items-center justify-center md:justify-start gap-1.5 md:gap-3 py-2 px-1 md:p-3.5 rounded-[14px] md:rounded-[16px] bg-surface border border-line hover:border-brand-500 text-center md:text-left transition-transform duration-200 hover:-translate-y-0.5"
          >
            <span className="w-9 h-9 md:w-10 md:h-10 rounded-[10px] md:rounded-[12px] bg-pastel-teal text-brand-700 flex items-center justify-center shrink-0">
              <i
                className={`bi ${cat.ikon} text-base md:text-lg`}
                aria-hidden="true"
              />
            </span>
            <span className="md:hidden text-[11px] leading-tight font-semibold text-ink whitespace-nowrap">
              {getMobileCategoryLabel(cat.slug, cat.nama)}
            </span>
            <span className="hidden md:block md:line-clamp-2 text-sm font-semibold text-ink">
              {cat.nama}
            </span>
          </Link>
        ))}
      </div>
    </section>
  );
}

async function HomeFeedSection() {
  const [categories, listingsPool, signals] = await Promise.all([
    getCategories(),
    getPublicListings({ urutan: "terbaru", limit: 48 }),
    getHomeFeedSignals(),
  ]);

  return (
    <Suspense fallback={<HomeFeedSkeleton />}>
      <HomeFeedClientSection
        categories={categories}
        listingsPool={listingsPool}
        signals={signals}
      />
    </Suspense>
  );
}

function HomeKosSkeleton() {
  return (
    <section className="max-w-6xl mx-auto px-4 py-3 md:py-6 animate-pulse space-y-3">
      <div className="flex items-center justify-between">
        <div className="h-6 w-48 rounded bg-line" />
        <div className="h-4 w-28 rounded bg-line/70" />
      </div>
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 md:gap-4">
        {Array.from({ length: 4 }).map((_, idx) => (
          <div
            key={idx}
            className="rounded-[16px] bg-surface border border-line overflow-hidden"
          >
            <div className="aspect-[4/3] bg-line/60" />
            <div className="p-3 space-y-2">
              <div className="h-5 w-24 rounded bg-line" />
              <div className="h-4 w-full rounded bg-line/70" />
              <div className="h-3 w-2/3 rounded bg-line/60" />
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}

async function HomeKosSection() {
  const kosList = await getLatestAvailableKos(8);

  return (
    <section className="max-w-6xl mx-auto px-4 py-2 md:py-4">
      {kosList.length > 0 && (
        <div className="flex items-center justify-between gap-2 mb-3 md:mb-4">
          <div className="flex items-center gap-2 min-w-0">
            <h2 className="font-display text-base md:text-xl font-bold text-ink truncate">
              Kos Terbaru di Padang
            </h2>
          </div>
          <Link
            href="/kos"
            className="text-xs md:text-sm font-semibold text-brand-700 hover:underline whitespace-nowrap shrink-0"
          >
            Lihat semua kos
          </Link>
        </div>
      )}

      {kosList.length === 0 ? (
        <div className="rounded-[16px] bg-surface border border-line p-5 md:p-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <span className="w-10 h-10 rounded-[12px] bg-pastel-teal text-brand-700 flex items-center justify-center shrink-0">
              <i className="bi bi-house-door text-lg" aria-hidden="true" />
            </span>
            <div>
              <p className="text-[11px] uppercase tracking-widest font-semibold text-brand-700">
                Info Kos Padang
              </p>
              <p className="font-display text-sm md:text-base font-bold text-ink">
                Punya kamar kos kosong di Kota Padang?
              </p>
              <p className="text-xs text-muted">
                Pasang info kos gratis agar mudah ditemukan mahasiswa UNP, Unand, dan pekerja di Padang.
              </p>
            </div>
          </div>
          <Link
            href="/dashboard/kos/tambah"
            className="px-4 py-2 rounded-[12px] bg-brand-600 hover:opacity-95 text-white text-xs sm:text-sm font-semibold shrink-0 transition-opacity duration-150"
          >
            Pasang Kos Gratis
          </Link>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 md:gap-4">
            {kosList.map((kos) => (
              <KosCard key={kos.id} kos={kos} />
            ))}
          </div>
          <div className="mt-3 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 rounded-[14px] bg-pastel-teal/60 border border-line px-4 py-3">
            <p className="text-xs sm:text-sm text-ink">
              <span className="font-semibold">Punya kamar kos kosong?</span>{" "}
              Pasang info kos gratis agar mudah ditemukan mahasiswa dan pekerja di Padang.
            </p>
            <Link
              href="/dashboard/kos/tambah"
              className="px-4 py-2 rounded-[12px] bg-brand-600 hover:opacity-95 text-white text-xs sm:text-sm font-semibold shrink-0 transition-opacity duration-150"
            >
              Pasang Kos Gratis
            </Link>
          </div>
        </>
      )}
    </section>
  );
}

export default async function BerandaPage() {
  const categories = await getCategories();

  const homeJsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebSite",
        name: "Pasa Prelove",
        url: SITE_URL,
        description:
          "Pasa Prelove adalah marketplace barang preloved di Kota Padang. Jual beli barang bekas berkualitas langsung via WhatsApp dan COD.",
        potentialAction: {
          "@type": "SearchAction",
          target: {
            "@type": "EntryPoint",
            urlTemplate: `${SITE_URL}/jelajah?q={search_term_string}`,
          },
          "query-input": "required name=search_term_string",
        },
      },
      {
        "@type": "Organization",
        name: "Pasa Prelove",
        url: SITE_URL,
        logo: `${SITE_URL}/icon.svg`,
        areaServed: {
          "@type": "City",
          name: "Kota Padang",
        },
      },
    ],
  };

  return (
    <div>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(homeJsonLd) }}
      />
      <SetupNotice />

      {/* Pencarian & Ringkasan Beranda */}
      <section className="max-w-6xl mx-auto px-4 pt-4 pb-3 md:pt-8 md:pb-6">
        <div className="rounded-[20px] md:rounded-[24px] bg-gradient-to-r from-brand-from to-brand-to p-4 md:p-10 text-white space-y-3 md:space-y-5">
          <div className="max-w-2xl space-y-1 md:space-y-2">
            <p className="hidden md:block text-xs uppercase tracking-widest font-semibold text-white/90">
              Pasa Prelove • Marketplace Barang Preloved di Kota Padang
            </p>
            <h1 className="font-display text-xl sm:text-2xl md:text-4xl font-extrabold leading-tight">
              <span className="md:hidden">
                Pasa Prelove — Barang Preloved di Kota Padang
              </span>
              <span className="hidden md:inline">
                Temukan Barang Preloved di Kota Padang dengan Mudah
              </span>
            </h1>
            <p className="text-xs sm:text-sm md:text-base text-white/90">
              <span className="md:hidden">
                Temukan barang preloved dan info kos Padang langsung lewat WhatsApp tanpa biaya admin.
              </span>
              <span className="hidden md:inline">
                Pasa Prelove menghubungkan warga untuk jual beli barang preloved dan info kos Padang di 11 kecamatan. Cek langsung, COD aman, dan chat lewat WhatsApp tanpa biaya admin.
              </span>
            </p>
          </div>

          <HomeSearchForm categories={categories} />
        </div>
      </section>

      {/* Streaming per section dengan Suspense + skeleton masing-masing */}
      <Suspense fallback={<HomeCategoriesSkeleton />}>
        <HomeCategoriesSection />
      </Suspense>

      <Suspense fallback={<HomeFeedSkeleton />}>
        <HomeFeedSection />
      </Suspense>

      <Suspense fallback={<HomeKosSkeleton />}>
        <HomeKosSection />
      </Suspense>

      {/* Ajakan Jadi Penjual */}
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
            Mulai Jualan Gratis
          </Link>
        </div>
      </section>

      {/* Section Saran & Masukan untuk Admin */}
      <FeedbackBannerSection />
    </div>
  );
}
