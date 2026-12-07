import type { Metadata } from "next";
import Link from "next/link";
import {
  getCategories,
  getKecamatanList,
  getPublicListings,
  getPublicListingsCount,
} from "@/lib/queries";
import { ListingCard } from "@/components/ListingCard";
import { SetupNotice } from "@/components/SetupNotice";
import { ExploreFilterForm } from "@/components/ExploreFilterForm";
import { ExploreActiveFilters } from "@/components/ExploreActiveFilters";

export const metadata: Metadata = {
  title: "Jelajah Barang Preloved Kota Padang",
};

export const dynamic = "force-dynamic";

interface JelajahSearchParams {
  q?: string;
  kategori?: string;
  minHarga?: string;
  maxHarga?: string;
  kondisi?: string;
  kecamatan?: string;
  nego?: string;
  urutan?: string;
}

export default async function JelajahPage({
  searchParams,
}: {
  searchParams: Promise<JelajahSearchParams>;
}) {
  const filters = await searchParams;

  const filterInput = {
    q: filters.q,
    kategori: filters.kategori,
    minHarga: filters.minHarga,
    maxHarga: filters.maxHarga,
    kondisi: filters.kondisi,
    kecamatan: filters.kecamatan,
    nego: filters.nego,
    urutan: filters.urutan,
  };

  const [categories, kecamatanList, listings, totalCount] = await Promise.all([
    getCategories(),
    getKecamatanList(),
    getPublicListings({
      ...filterInput,
      limit: 48,
    }),
    getPublicListingsCount(filterInput),
  ]);

  const hasActiveFilter = Boolean(
    filters.q ||
      filters.kategori ||
      filters.minHarga ||
      filters.maxHarga ||
      filters.kondisi ||
      filters.kecamatan ||
      filters.nego === "1" ||
      (filters.urutan && filters.urutan !== "terbaru")
  );

  return (
    <div>
      <SetupNotice />

      <div className="max-w-6xl mx-auto px-4 py-4 md:py-8">
        <div className="flex flex-col md:flex-row gap-4 md:gap-6 items-start">
          {/* Panel Saringan: Bottom Sheet Mobile & Sidebar Desktop */}
          <ExploreFilterForm
            categories={categories}
            kecamatanList={kecamatanList}
            initialFilters={filters}
            initialTotalCount={totalCount}
          />

          {/* Hasil Grid */}
          <div className="flex-1 min-w-0 w-full space-y-3 md:space-y-4">
            {/* Chips Filter Aktif + Hapus Semua */}
            <ExploreActiveFilters categories={categories} filters={filters} />

            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs sm:text-sm text-muted">
                Menampilkan{" "}
                <strong className="text-ink tabular-nums">
                  {listings.length}
                </strong>
                {totalCount > listings.length
                  ? ` dari ${totalCount.toLocaleString("id-ID")}`
                  : ""}{" "}
                barang aktif
                {filters.q ? ` untuk "${filters.q}"` : ""}
                {filters.kecamatan ? ` di ${filters.kecamatan}` : ""}
              </p>
            </div>

            {listings.length === 0 ? (
              <div className="rounded-[20px] bg-surface border border-line p-10 text-center space-y-3">
                <i
                  className="bi bi-search text-4xl text-muted block"
                  aria-hidden="true"
                />
                <p className="text-sm text-muted">
                  Tidak ada barang yang cocok dengan pencarian atau saringan Anda.
                </p>
                {hasActiveFilter && (
                  <Link
                    href="/jelajah"
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-[12px] bg-brand-600 text-white text-sm font-semibold"
                  >
                    Atur Ulang Saringan
                  </Link>
                )}
              </div>
            ) : (
              <div className="grid grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4">
                {listings.map((item) => (
                  <ListingCard key={item.id} listing={item} />
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
