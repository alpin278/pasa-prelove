"use client";

import { useEffect, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import type { Category, KecamatanItem } from "@/lib/types";
import { CustomSelect } from "@/components/ui/CustomSelect";

export type AdminTabKey =
  | "listing"
  | "kos"
  | "pengguna"
  | "rating"
  | "donasi"
  | "saran"
  | "log";

export interface AdminQueryState {
  tab: AdminTabKey;
  page: number;
  perPage: number;
  q: string;
  status: string;
  kategori: string;
  kecamatan: string;
  role: string;
  aktif: string;
  skor: string;
}

interface AdminWorkspaceShellProps {
  query: AdminQueryState;
  hasExplicitPerPage: boolean;
  totalCount: number;
  totalPages: number;
  hasActiveFilters: boolean;
  pendingDonationCount: number;
  newFeedbackCount: number;
  categories: Category[];
  kecamatanList: KecamatanItem[];
  children: React.ReactNode;
}

const TABS: Array<{ key: AdminTabKey; label: string; icon: string }> = [
  { key: "listing", label: "Listing", icon: "bi-box-seam" },
  { key: "kos", label: "Kos", icon: "bi-house-door" },
  { key: "pengguna", label: "Pengguna", icon: "bi-people" },
  { key: "rating", label: "Rating", icon: "bi-star" },
  { key: "donasi", label: "Donasi", icon: "bi-heart" },
  { key: "saran", label: "Saran", icon: "bi-chat-square-text" },
  { key: "log", label: "Log Admin", icon: "bi-journal-text" },
];

function buildAdminUrl(next: Partial<AdminQueryState> & { tab: AdminTabKey }) {
  const params = new URLSearchParams();
  params.set("tab", next.tab);

  if (next.page && next.page > 1) {
    params.set("page", String(next.page));
  }
  if (next.perPage === 10 || next.perPage === 20) {
    params.set("perPage", String(next.perPage));
  }
  if (next.q && next.q.trim()) {
    params.set("q", next.q.trim());
  }
  if (next.status && next.status !== "semua") {
    params.set("status", next.status);
  }
  if (next.kategori && next.kategori !== "semua") {
    params.set("kategori", next.kategori);
  }
  if (next.kecamatan && next.kecamatan !== "semua") {
    params.set("kecamatan", next.kecamatan);
  }
  if (next.role && next.role !== "semua") {
    params.set("role", next.role);
  }
  if (next.aktif && next.aktif !== "semua") {
    params.set("aktif", next.aktif);
  }
  if (next.skor && next.skor !== "semua") {
    params.set("skor", next.skor);
  }

  return `/admin?${params.toString()}`;
}

function AdminTabSkeleton({ rows }: { rows: number }) {
  const count = Math.min(rows, 8);
  return (
    <div className="space-y-4 animate-pulse" aria-busy="true" aria-label="Memuat data admin">
      {/* Mobile card skeletons */}
      <div className="md:hidden space-y-3">
        {Array.from({ length: Math.min(count, 5) }).map((_, idx) => (
          <div
            key={idx}
            className="rounded-[14px] border border-line bg-page p-3.5 space-y-2.5"
          >
            <div className="flex items-start justify-between gap-2">
              <div className="space-y-1.5 flex-1">
                <div className="h-4 w-3/4 rounded bg-line" />
                <div className="h-3 w-1/2 rounded bg-line/70" />
              </div>
              <div className="h-5 w-16 rounded-full bg-line shrink-0" />
            </div>
            <div className="h-5 w-28 rounded bg-line/80" />
            <div className="grid grid-cols-2 gap-2 pt-1">
              <div className="h-9 rounded-[8px] bg-line/70" />
              <div className="h-9 rounded-[8px] bg-line/70" />
            </div>
          </div>
        ))}
      </div>

      {/* Desktop table skeletons */}
      <div className="hidden md:block space-y-2.5">
        <div className="h-9 w-full rounded-[10px] bg-line/60" />
        {Array.from({ length: count }).map((_, idx) => (
          <div
            key={idx}
            className="h-14 w-full rounded-[12px] bg-page border border-line/70 px-4 flex items-center justify-between gap-4"
          >
            <div className="space-y-1.5 flex-1">
              <div className="h-3.5 w-2/5 rounded bg-line" />
              <div className="h-3 w-1/4 rounded bg-line/60" />
            </div>
            <div className="h-3.5 w-24 rounded bg-line/70" />
            <div className="h-5 w-20 rounded-full bg-line/70" />
            <div className="flex items-center gap-2">
              <div className="h-7 w-16 rounded-[8px] bg-line/80" />
              <div className="h-7 w-14 rounded-[8px] bg-line/60" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export function AdminWorkspaceShell({
  query,
  hasExplicitPerPage,
  totalCount,
  totalPages,
  hasActiveFilters,
  pendingDonationCount,
  newFeedbackCount,
  categories,
  kecamatanList,
  children,
}: AdminWorkspaceShellProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [pendingTab, setPendingTab] = useState<AdminTabKey | null>(null);

  // Local state for controlled filter inputs (synced when server query changes)
  const [searchText, setSearchText] = useState(query.q);
  const [statusVal, setStatusVal] = useState(query.status);
  const [kategoriVal, setKategoriVal] = useState(query.kategori);
  const [kecamatanVal, setKecamatanVal] = useState(query.kecamatan);
  const [roleVal, setRoleVal] = useState(query.role);
  const [aktifVal, setAktifVal] = useState(query.aktif);
  const [skorVal, setSkorVal] = useState(query.skor);

  useEffect(() => {
    setSearchText(query.q);
    setStatusVal(query.status);
    setKategoriVal(query.kategori);
    setKecamatanVal(query.kecamatan);
    setRoleVal(query.role);
    setAktifVal(query.aktif);
    setSkorVal(query.skor);
    setPendingTab(null);
  }, [
    query.tab,
    query.q,
    query.status,
    query.kategori,
    query.kecamatan,
    query.role,
    query.aktif,
    query.skor,
  ]);

  // Sinkronisasi perPage otomatis: 10 di mobile (< 768px), 20 di desktop (>= 768px)
  useEffect(() => {
    const media = window.matchMedia("(max-width: 767px)");

    function syncViewportPageSize(isMobile: boolean) {
      const targetPerPage = isMobile ? 10 : 20;
      if (query.perPage !== targetPerPage || !hasExplicitPerPage) {
        if (query.perPage !== targetPerPage) {
          const url = buildAdminUrl({
            ...query,
            page: 1,
            perPage: targetPerPage,
          });
          startTransition(() => {
            router.replace(url, { scroll: false });
          });
        }
      }
    }

    syncViewportPageSize(media.matches);

    const onChange = (e: MediaQueryListEvent) => syncViewportPageSize(e.matches);
    media.addEventListener("change", onChange);
    return () => media.removeEventListener("change", onChange);
  }, [hasExplicitPerPage, query, router]);

  function getClientPerPage() {
    if (typeof window === "undefined") return query.perPage;
    return window.innerWidth < 768 ? 10 : 20;
  }

  function navigateTo(next: Partial<AdminQueryState> & { tab: AdminTabKey }) {
    const url = buildAdminUrl({
      ...next,
      perPage: next.perPage ?? getClientPerPage(),
    });
    startTransition(() => {
      router.push(url, { scroll: false });
    });
  }

  function handleTabChange(nextTab: AdminTabKey) {
    if (nextTab === query.tab && !hasActiveFilters && query.page === 1) return;
    setPendingTab(nextTab);
    navigateTo({
      tab: nextTab,
      page: 1,
      perPage: getClientPerPage(),
    });
  }

  function handleListingSubmit(e: React.FormEvent) {
    e.preventDefault();
    navigateTo({
      tab: "listing",
      page: 1,
      q: searchText,
      status: statusVal,
      kategori: kategoriVal,
      kecamatan: kecamatanVal,
    });
  }

  function handleKosSubmit(e: React.FormEvent) {
    e.preventDefault();
    navigateTo({
      tab: "kos",
      page: 1,
      q: searchText,
      status: statusVal,
      kecamatan: kecamatanVal,
    });
  }

  function handlePenggunaSubmit(e: React.FormEvent) {
    e.preventDefault();
    navigateTo({
      tab: "pengguna",
      page: 1,
      q: searchText,
      role: roleVal,
      aktif: aktifVal,
    });
  }

  function handleDonasiSubmit(e: React.FormEvent) {
    e.preventDefault();
    navigateTo({
      tab: "donasi",
      page: 1,
      q: searchText,
      status: statusVal,
    });
  }

  function handleSaranSubmit(e: React.FormEvent) {
    e.preventDefault();
    navigateTo({
      tab: "saran",
      page: 1,
      q: searchText,
      status: statusVal,
      kategori: kategoriVal,
    });
  }

  function handleLogSubmit(e: React.FormEvent) {
    e.preventDefault();
    navigateTo({
      tab: "log",
      page: 1,
      q: searchText,
      kategori: kategoriVal,
    });
  }

  function handleResetFilters() {
    setSearchText("");
    setStatusVal("semua");
    setKategoriVal("semua");
    setKecamatanVal("semua");
    setRoleVal("semua");
    setAktifVal("semua");
    setSkorVal("semua");
    navigateTo({
      tab: query.tab,
      page: 1,
    });
  }

  function handlePageChange(nextPage: number) {
    if (nextPage < 1 || nextPage > totalPages || nextPage === query.page) return;
    navigateTo({
      ...query,
      page: nextPage,
    });
  }

  const activeTabVisual = pendingTab ?? query.tab;
  const safeTotalPages = Math.max(1, totalPages);
  const startRow = totalCount === 0 ? 0 : (query.page - 1) * query.perPage + 1;
  const endRow = Math.min(query.page * query.perPage, totalCount);

  return (
    <div className="space-y-4">
      {/* Navigasi Tab Admin */}
      <nav
        aria-label="Navigasi tab panel admin"
        className="bg-surface border border-line rounded-[18px] p-1.5 grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-1.5 lg:sticky lg:top-20 lg:z-20 lg:shadow-sm"
      >
        {TABS.map((tabItem) => {
          const isActive = activeTabVisual === tabItem.key;
          const badgeCount =
            tabItem.key === "donasi"
              ? pendingDonationCount
              : tabItem.key === "saran"
              ? newFeedbackCount
              : 0;

          return (
            <button
              key={tabItem.key}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => handleTabChange(tabItem.key)}
              className={`min-h-[42px] px-2.5 py-2 rounded-[13px] text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-1.5 transition-[transform,opacity] duration-150 active:scale-[0.99] cursor-pointer whitespace-nowrap ${
                isActive
                  ? "bg-brand-600 text-white shadow-sm"
                  : "bg-transparent text-muted hover:text-ink hover:opacity-90"
              }`}
            >
              <i className={`bi ${tabItem.icon} text-sm`} aria-hidden="true" />
              <span>{tabItem.label}</span>
              {badgeCount > 0 && (
                <span
                  className={`px-1.5 py-0.5 rounded-full text-[10px] font-bold tabular-nums leading-none ${
                    isActive
                      ? "bg-white/25 text-white"
                      : "bg-pastel-orange text-ink"
                  }`}
                >
                  {badgeCount}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      {/* Panel Konten Tab Aktif */}
      <section className="bg-surface border border-line rounded-[20px] p-4 sm:p-5 space-y-4">
        {/* Filter & Search Bar sesuai Tab Aktif */}
        {activeTabVisual === "kos" && (
          <form onSubmit={handleKosSubmit} className="space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <h2 className="font-display text-lg font-bold text-ink">
                  Kelola Info Kos
                </h2>
                <p className="text-xs text-muted">
                  Tinjau seluruh info kos di Padang, turunkan dengan alasan, atau pulihkan ke publik.
                </p>
              </div>
              <span className="text-xs font-semibold text-muted tabular-nums">
                {totalCount.toLocaleString("id-ID")} kos cocok
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-2.5">
              <div className="sm:col-span-2 lg:col-span-5 relative">
                <i
                  className="bi bi-search absolute left-3 top-1/2 -translate-y-1/2 text-muted text-xs pointer-events-none"
                  aria-hidden="true"
                />
                <input
                  type="search"
                  value={searchText}
                  onChange={(e) => setSearchText(e.target.value)}
                  placeholder="Cari judul kos, alamat, atau pemilik..."
                  aria-label="Cari judul kos, alamat, atau pemilik"
                  className="w-full pl-8 pr-3 py-2 rounded-[12px] border border-line bg-page text-sm text-ink placeholder:text-muted focus:outline-none focus:ring-2 focus:ring-brand-500"
                />
              </div>

              <CustomSelect
                value={statusVal}
                onChange={(val) => {
                  setStatusVal(val);
                  navigateTo({
                    tab: "kos",
                    page: 1,
                    q: searchText,
                    status: val,
                    kecamatan: kecamatanVal,
                  });
                }}
                ariaLabel="Filter status kos"
                className="lg:col-span-2"
                options={[
                  { value: "semua", label: "Semua Status", icon: "bi-funnel" },
                  { value: "tersedia", label: "Tersedia", icon: "bi-check-circle" },
                  { value: "penuh", label: "Penuh", icon: "bi-door-closed" },
                  { value: "diturunkan", label: "Diturunkan", icon: "bi-eye-slash" },
                ]}
              />

              <CustomSelect
                value={kecamatanVal}
                onChange={(val) => {
                  setKecamatanVal(val);
                  navigateTo({
                    tab: "kos",
                    page: 1,
                    q: searchText,
                    status: statusVal,
                    kecamatan: val,
                  });
                }}
                ariaLabel="Filter kecamatan kos"
                className="lg:col-span-3"
                defaultIcon="bi-geo-alt"
                options={[
                  { value: "semua", label: "Semua Kecamatan", icon: "bi-geo-alt" },
                  ...kecamatanList.map((k) => ({
                    value: k.nama,
                    label: k.nama,
                    icon: "bi-geo-alt",
                  })),
                ]}
              />

              <div className="lg:col-span-2 flex items-center gap-2">
                <button
                  type="submit"
                  className="flex-1 px-3.5 py-2 rounded-[12px] bg-brand-600 text-white text-sm font-semibold hover:opacity-95 cursor-pointer"
                >
                  Cari
                </button>
                {hasActiveFilters && (
                  <button
                    type="button"
                    onClick={handleResetFilters}
                    className="px-3 py-2 rounded-[12px] border border-line text-xs font-semibold text-muted hover:text-ink cursor-pointer"
                  >
                    Reset
                  </button>
                )}
              </div>
            </div>
          </form>
        )}

        {activeTabVisual === "listing" && (
          <form onSubmit={handleListingSubmit} className="space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <h2 className="font-display text-lg font-bold text-ink">
                  Kelola Listing
                </h2>
                <p className="text-xs text-muted">
                  Cari berdasarkan judul barang atau nama penjual, urut terbaru lebih dulu.
                </p>
              </div>
              <span className="text-xs font-semibold text-muted tabular-nums">
                {totalCount.toLocaleString("id-ID")} listing cocok
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-2.5">
              <div className="sm:col-span-2 lg:col-span-4 relative">
                <i
                  className="bi bi-search absolute left-3 top-1/2 -translate-y-1/2 text-muted text-xs pointer-events-none"
                  aria-hidden="true"
                />
                <input
                  type="search"
                  value={searchText}
                  onChange={(e) => setSearchText(e.target.value)}
                  placeholder="Cari judul barang atau nama penjual..."
                  aria-label="Cari judul barang atau nama penjual"
                  className="w-full pl-8 pr-3 py-2 rounded-[12px] border border-line bg-page text-sm text-ink placeholder:text-muted focus:outline-none focus:ring-2 focus:ring-brand-500"
                />
              </div>

              <CustomSelect
                value={statusVal}
                onChange={(val) => {
                  setStatusVal(val);
                  navigateTo({
                    tab: "listing",
                    page: 1,
                    q: searchText,
                    status: val,
                    kategori: kategoriVal,
                    kecamatan: kecamatanVal,
                  });
                }}
                ariaLabel="Filter status listing"
                className="lg:col-span-2"
                options={[
                  { value: "semua", label: "Semua Status", icon: "bi-funnel" },
                  { value: "aktif", label: "Aktif", icon: "bi-check-circle" },
                  { value: "terjual", label: "Terjual", icon: "bi-bag-check" },
                  {
                    value: "diturunkan",
                    label: "Diturunkan",
                    icon: "bi-eye-slash",
                  },
                ]}
              />

              <CustomSelect
                value={kategoriVal}
                onChange={(val) => {
                  setKategoriVal(val);
                  navigateTo({
                    tab: "listing",
                    page: 1,
                    q: searchText,
                    status: statusVal,
                    kategori: val,
                    kecamatan: kecamatanVal,
                  });
                }}
                ariaLabel="Filter kategori listing"
                className="lg:col-span-2"
                options={[
                  { value: "semua", label: "Semua Kategori", icon: "bi-grid" },
                  ...categories.map((cat) => ({
                    value: cat.slug,
                    label: cat.nama,
                    icon: cat.ikon,
                  })),
                ]}
              />

              <CustomSelect
                value={kecamatanVal}
                onChange={(val) => {
                  setKecamatanVal(val);
                  navigateTo({
                    tab: "listing",
                    page: 1,
                    q: searchText,
                    status: statusVal,
                    kategori: kategoriVal,
                    kecamatan: val,
                  });
                }}
                ariaLabel="Filter kecamatan listing"
                className="lg:col-span-2"
                defaultIcon="bi-geo-alt"
                options={[
                  {
                    value: "semua",
                    label: "Semua Kecamatan",
                    icon: "bi-geo-alt",
                  },
                  ...kecamatanList.map((kec) => ({
                    value: kec.nama,
                    label: kec.nama,
                    icon: "bi-geo-alt",
                  })),
                ]}
              />

              <div className="sm:col-span-2 lg:col-span-2 flex items-center gap-2">
                <button
                  type="submit"
                  className="flex-1 min-h-[38px] px-3 py-2 rounded-[12px] bg-brand-600 text-white text-xs font-semibold hover:opacity-95 active:scale-[0.99] transition-[transform,opacity] duration-150 cursor-pointer"
                >
                  Cari
                </button>
                {hasActiveFilters && (
                  <button
                    type="button"
                    onClick={handleResetFilters}
                    className="min-h-[38px] px-3 py-2 rounded-[12px] border border-line text-xs font-semibold text-ink hover:opacity-80 transition-opacity duration-150 cursor-pointer whitespace-nowrap"
                  >
                    Reset
                  </button>
                )}
              </div>
            </div>
          </form>
        )}

        {activeTabVisual === "pengguna" && (
          <form onSubmit={handlePenggunaSubmit} className="space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <h2 className="font-display text-lg font-bold text-ink">
                  Kelola Pengguna &amp; Penjual
                </h2>
                <p className="text-xs text-muted">
                  Cari berdasarkan nama pengguna, filter peran akun, dan status keaktifan.
                </p>
              </div>
              <span className="text-xs font-semibold text-muted tabular-nums">
                {totalCount.toLocaleString("id-ID")} pengguna cocok
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-2.5">
              <div className="sm:col-span-2 lg:col-span-5 relative">
                <i
                  className="bi bi-search absolute left-3 top-1/2 -translate-y-1/2 text-muted text-xs pointer-events-none"
                  aria-hidden="true"
                />
                <input
                  type="search"
                  value={searchText}
                  onChange={(e) => setSearchText(e.target.value)}
                  placeholder="Cari nama pengguna..."
                  aria-label="Cari nama pengguna"
                  className="w-full pl-8 pr-3 py-2 rounded-[12px] border border-line bg-page text-sm text-ink placeholder:text-muted focus:outline-none focus:ring-2 focus:ring-brand-500"
                />
              </div>

              <CustomSelect
                value={roleVal}
                onChange={(val) => {
                  setRoleVal(val);
                  navigateTo({
                    tab: "pengguna",
                    page: 1,
                    q: searchText,
                    role: val,
                    aktif: aktifVal,
                  });
                }}
                ariaLabel="Filter peran pengguna"
                className="lg:col-span-3"
                options={[
                  { value: "semua", label: "Semua Peran", icon: "bi-people" },
                  { value: "seller", label: "seller", icon: "bi-shop" },
                  { value: "admin", label: "admin", icon: "bi-shield" },
                  {
                    value: "super_admin",
                    label: "super_admin",
                    icon: "bi-shield-lock-fill",
                  },
                ]}
              />

              <CustomSelect
                value={aktifVal}
                onChange={(val) => {
                  setAktifVal(val);
                  navigateTo({
                    tab: "pengguna",
                    page: 1,
                    q: searchText,
                    role: roleVal,
                    aktif: val,
                  });
                }}
                ariaLabel="Filter status aktif pengguna"
                className="lg:col-span-2"
                options={[
                  { value: "semua", label: "Semua Status", icon: "bi-funnel" },
                  { value: "aktif", label: "Aktif", icon: "bi-check-circle" },
                  { value: "nonaktif", label: "Nonaktif", icon: "bi-slash-circle" },
                ]}
              />

              <div className="sm:col-span-2 lg:col-span-2 flex items-center gap-2">
                <button
                  type="submit"
                  className="flex-1 min-h-[38px] px-3 py-2 rounded-[12px] bg-brand-600 text-white text-xs font-semibold hover:opacity-95 active:scale-[0.99] transition-[transform,opacity] duration-150 cursor-pointer"
                >
                  Cari
                </button>
                {hasActiveFilters && (
                  <button
                    type="button"
                    onClick={handleResetFilters}
                    className="min-h-[38px] px-3 py-2 rounded-[12px] border border-line text-xs font-semibold text-ink hover:opacity-80 transition-opacity duration-150 cursor-pointer whitespace-nowrap"
                  >
                    Reset
                  </button>
                )}
              </div>
            </div>
          </form>
        )}

        {activeTabVisual === "rating" && (
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-lg font-bold text-ink">
                Kelola Rating &amp; Ulasan Penjual
              </h2>
              <p className="text-xs text-muted">
                Moderasi ulasan pembeli dari kode transaksi terverifikasi.
              </p>
            </div>
            <div className="flex items-center gap-2">
              <CustomSelect
                value={skorVal}
                onChange={(val) => {
                  setSkorVal(val);
                  navigateTo({
                    tab: "rating",
                    page: 1,
                    skor: val,
                  });
                }}
                ariaLabel="Filter skor rating"
                className="min-w-[168px]"
                options={[
                  { value: "semua", label: "Semua Bintang", icon: "bi-star" },
                  { value: "5", label: "5 Bintang", icon: "bi-star-fill" },
                  { value: "4", label: "4 Bintang", icon: "bi-star-fill" },
                  { value: "3", label: "3 Bintang", icon: "bi-star-fill" },
                  { value: "2", label: "2 Bintang", icon: "bi-star-fill" },
                  { value: "1", label: "1 Bintang", icon: "bi-star-fill" },
                ]}
              />
              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={handleResetFilters}
                  className="min-h-[38px] px-3 py-2 rounded-[12px] border border-line text-xs font-semibold text-ink hover:opacity-80 transition-opacity duration-150 cursor-pointer whitespace-nowrap"
                >
                  Reset
                </button>
              )}
            </div>
          </div>
        )}

        {activeTabVisual === "donasi" && (
          <form onSubmit={handleDonasiSubmit} className="space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <h2 className="font-display text-lg font-bold text-ink flex items-center gap-2">
                  <i
                    className="bi bi-heart-fill text-accent-pink text-base"
                    aria-hidden="true"
                  />
                  <span>Kelola Donasi &amp; Papan Dukungan</span>
                </h2>
                <p className="text-xs text-muted">
                  Verifikasi donasi masuk, cari donatur, tambah manual cepat, atau impor massal.
                </p>
              </div>
              <span className="text-xs font-semibold text-muted tabular-nums">
                {totalCount.toLocaleString("id-ID")} donasi cocok
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-2.5">
              <div className="sm:col-span-2 lg:col-span-6 relative">
                <i
                  className="bi bi-search absolute left-3 top-1/2 -translate-y-1/2 text-muted text-xs pointer-events-none"
                  aria-hidden="true"
                />
                <input
                  type="search"
                  value={searchText}
                  onChange={(e) => setSearchText(e.target.value)}
                  placeholder="Cari nama donatur atau pesan..."
                  aria-label="Cari nama donatur atau pesan"
                  className="w-full pl-8 pr-3 py-2 rounded-[12px] border border-line bg-page text-sm text-ink placeholder:text-muted focus:outline-none focus:ring-2 focus:ring-brand-500"
                />
              </div>

              <CustomSelect
                value={statusVal}
                onChange={(val) => {
                  setStatusVal(val);
                  navigateTo({
                    tab: "donasi",
                    page: 1,
                    q: searchText,
                    status: val,
                  });
                }}
                ariaLabel="Filter status donasi"
                className="lg:col-span-4"
                options={[
                  {
                    value: "semua",
                    label: "Semua Status Donasi",
                    icon: "bi-funnel",
                  },
                  {
                    value: "pending",
                    label: "Pending (Menunggu Verifikasi)",
                    icon: "bi-hourglass-split",
                  },
                  {
                    value: "verified",
                    label: "Terverifikasi",
                    icon: "bi-check-circle",
                  },
                  { value: "rejected", label: "Ditolak", icon: "bi-x-circle" },
                ]}
              />

              <div className="sm:col-span-2 lg:col-span-2 flex items-center gap-2">
                <button
                  type="submit"
                  className="flex-1 min-h-[38px] px-3 py-2 rounded-[12px] bg-brand-600 text-white text-xs font-semibold hover:opacity-95 active:scale-[0.99] transition-[transform,opacity] duration-150 cursor-pointer"
                >
                  Cari
                </button>
                {hasActiveFilters && (
                  <button
                    type="button"
                    onClick={handleResetFilters}
                    className="min-h-[38px] px-3 py-2 rounded-[12px] border border-line text-xs font-semibold text-ink hover:opacity-80 transition-opacity duration-150 cursor-pointer whitespace-nowrap"
                  >
                    Reset
                  </button>
                )}
              </div>
            </div>
          </form>
        )}

        {activeTabVisual === "saran" && (
          <form onSubmit={handleSaranSubmit} className="space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <h2 className="font-display text-lg font-bold text-ink flex items-center gap-2">
                  <i
                    className="bi bi-chat-square-text text-brand-700 text-base"
                    aria-hidden="true"
                  />
                  <span>Saran &amp; Masukan Pengunjung</span>
                </h2>
                <p className="text-xs text-muted">
                  Baca masukan fitur, laporan bug, atau pertanyaan dari pengguna Pasa Prelove.
                </p>
              </div>
              <span className="text-xs font-semibold text-muted tabular-nums">
                {totalCount.toLocaleString("id-ID")} masukan cocok
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-2.5">
              <div className="sm:col-span-2 lg:col-span-4 relative">
                <i
                  className="bi bi-search absolute left-3 top-1/2 -translate-y-1/2 text-muted text-xs pointer-events-none"
                  aria-hidden="true"
                />
                <input
                  type="search"
                  value={searchText}
                  onChange={(e) => setSearchText(e.target.value)}
                  placeholder="Cari pengirim atau isi pesan..."
                  aria-label="Cari pengirim atau isi pesan"
                  className="w-full pl-8 pr-3 py-2 rounded-[12px] border border-line bg-page text-sm text-ink placeholder:text-muted focus:outline-none focus:ring-2 focus:ring-brand-500"
                />
              </div>

              <CustomSelect
                value={statusVal}
                onChange={(val) => {
                  setStatusVal(val);
                  navigateTo({
                    tab: "saran",
                    page: 1,
                    q: searchText,
                    status: val,
                    kategori: kategoriVal,
                  });
                }}
                ariaLabel="Filter status saran"
                className="lg:col-span-3"
                options={[
                  { value: "semua", label: "Semua Status", icon: "bi-funnel" },
                  { value: "baru", label: "Baru", icon: "bi-envelope" },
                  {
                    value: "dibaca",
                    label: "Dibaca",
                    icon: "bi-envelope-open",
                  },
                  {
                    value: "selesai",
                    label: "Selesai",
                    icon: "bi-check-circle",
                  },
                ]}
              />

              <CustomSelect
                value={kategoriVal}
                onChange={(val) => {
                  setKategoriVal(val);
                  navigateTo({
                    tab: "saran",
                    page: 1,
                    q: searchText,
                    status: statusVal,
                    kategori: val,
                  });
                }}
                ariaLabel="Filter jenis saran"
                className="lg:col-span-3"
                options={[
                  { value: "semua", label: "Semua Jenis", icon: "bi-grid" },
                  {
                    value: "saran",
                    label: "Saran Fitur",
                    icon: "bi-lightbulb",
                  },
                  { value: "bug", label: "Lapor Bug", icon: "bi-bug" },
                  {
                    value: "pertanyaan",
                    label: "Pertanyaan",
                    icon: "bi-question-circle",
                  },
                  { value: "lainnya", label: "Lainnya", icon: "bi-chat-dots" },
                ]}
              />

              <div className="sm:col-span-2 lg:col-span-2 flex items-center gap-2">
                <button
                  type="submit"
                  className="flex-1 min-h-[38px] px-3 py-2 rounded-[12px] bg-brand-600 text-white text-xs font-semibold hover:opacity-95 active:scale-[0.99] transition-[transform,opacity] duration-150 cursor-pointer"
                >
                  Cari
                </button>
                {hasActiveFilters && (
                  <button
                    type="button"
                    onClick={handleResetFilters}
                    className="min-h-[38px] px-3 py-2 rounded-[12px] border border-line text-xs font-semibold text-ink hover:opacity-80 transition-opacity duration-150 cursor-pointer whitespace-nowrap"
                  >
                    Reset
                  </button>
                )}
              </div>
            </div>
          </form>
        )}

        {/* Isi Data Tab / Skeleton / Empty State */}
        {activeTabVisual === "log" && (
          <form onSubmit={handleLogSubmit} className="space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <h2 className="font-display text-lg font-bold text-ink flex items-center gap-2">
                  <i
                    className="bi bi-journal-text text-brand-700 text-base"
                    aria-hidden="true"
                  />
                  <span>Log Aktivitas Admin &amp; Operator</span>
                </h2>
                <p className="text-xs text-muted">
                  Riwayat audit moderasi listing, pengguna, rating, donasi, dan saran dari admin maupun operator.
                </p>
              </div>
              <span className="text-xs font-semibold text-muted tabular-nums">
                {totalCount.toLocaleString("id-ID")} entri log
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-2.5">
              <div className="sm:col-span-2 lg:col-span-6 relative">
                <i
                  className="bi bi-search absolute left-3 top-1/2 -translate-y-1/2 text-muted text-xs pointer-events-none"
                  aria-hidden="true"
                />
                <input
                  type="search"
                  value={searchText}
                  onChange={(e) => setSearchText(e.target.value)}
                  placeholder="Cari actor, aksi, atau alasan..."
                  aria-label="Cari actor, aksi, atau alasan"
                  className="w-full pl-8 pr-3 py-2 rounded-[12px] border border-line bg-page text-sm text-ink placeholder:text-muted focus:outline-none focus:ring-2 focus:ring-brand-500"
                />
              </div>

              <CustomSelect
                value={kategoriVal}
                onChange={(val) => {
                  setKategoriVal(val);
                  navigateTo({
                    tab: "log",
                    page: 1,
                    q: searchText,
                    kategori: val,
                  });
                }}
                ariaLabel="Filter target log"
                className="lg:col-span-4"
                options={[
                  { value: "semua", label: "Semua Target", icon: "bi-funnel" },
                  { value: "listing", label: "Listing", icon: "bi-box-seam" },
                  { value: "profile", label: "Pengguna", icon: "bi-people" },
                  { value: "rating", label: "Rating", icon: "bi-star" },
                  { value: "donation", label: "Donasi", icon: "bi-heart" },
                  {
                    value: "feedback",
                    label: "Saran",
                    icon: "bi-chat-square-text",
                  },
                ]}
              />

              <div className="sm:col-span-2 lg:col-span-2 flex items-center gap-2">
                <button
                  type="submit"
                  className="flex-1 min-h-[38px] px-3 py-2 rounded-[12px] bg-brand-600 text-white text-xs font-semibold hover:opacity-95 active:scale-[0.99] transition-[transform,opacity] duration-150 cursor-pointer"
                >
                  Cari
                </button>
                {hasActiveFilters && (
                  <button
                    type="button"
                    onClick={handleResetFilters}
                    className="min-h-[38px] px-3 py-2 rounded-[12px] border border-line text-xs font-semibold text-ink hover:opacity-80 transition-opacity duration-150 cursor-pointer whitespace-nowrap"
                  >
                    Reset
                  </button>
                )}
              </div>
            </div>
          </form>
        )}

        <div className="pt-2 border-t border-line">
          {isPending ? (
            <AdminTabSkeleton rows={query.perPage} />
          ) : totalCount === 0 && hasActiveFilters ? (
            <div className="py-10 px-4 text-center rounded-[16px] bg-page border border-line space-y-3">
              <div className="w-11 h-11 mx-auto rounded-full bg-pastel-teal text-brand-700 flex items-center justify-center">
                <i className="bi bi-search text-lg" aria-hidden="true" />
              </div>
              <div className="space-y-1">
                <p className="font-display text-base font-bold text-ink">
                  Tidak ada hasil untuk pencarian ini
                </p>
                <p className="text-xs text-muted">
                  Coba ubah kata kunci atau reset filter untuk melihat semua data.
                </p>
              </div>
              <button
                type="button"
                onClick={handleResetFilters}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-[12px] bg-brand-600 text-white text-xs font-semibold hover:opacity-95 active:scale-[0.99] transition-[transform,opacity] duration-150 cursor-pointer"
              >
                <i className="bi bi-arrow-counterclockwise" aria-hidden="true" />
                <span>Reset Filter</span>
              </button>
            </div>
          ) : (
            children
          )}
        </div>

        {/* Kontrol Paginasi Server-Side */}
        {!isPending && totalCount > 0 && (
          <div className="pt-3 border-t border-line flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <p className="text-xs text-muted tabular-nums text-center sm:text-left">
              Menampilkan{" "}
              <strong className="text-ink">
                {startRow}–{endRow}
              </strong>{" "}
              dari{" "}
              <strong className="text-ink">
                {totalCount.toLocaleString("id-ID")}
              </strong>{" "}
              data
            </p>

            <div className="flex items-center justify-between sm:justify-end gap-2">
              <button
                type="button"
                disabled={query.page <= 1}
                onClick={() => handlePageChange(query.page - 1)}
                className="min-h-[38px] px-3.5 py-2 rounded-[10px] border border-line bg-page text-xs font-semibold text-ink hover:opacity-85 disabled:opacity-40 disabled:cursor-not-allowed transition-opacity duration-150 inline-flex items-center gap-1 cursor-pointer"
              >
                <i className="bi bi-chevron-left" aria-hidden="true" />
                <span>Sebelumnya</span>
              </button>

              <span className="text-xs font-semibold text-ink tabular-nums px-2 whitespace-nowrap">
                Halaman {query.page} dari {safeTotalPages}
              </span>

              <button
                type="button"
                disabled={query.page >= safeTotalPages}
                onClick={() => handlePageChange(query.page + 1)}
                className="min-h-[38px] px-3.5 py-2 rounded-[10px] border border-line bg-page text-xs font-semibold text-ink hover:opacity-85 disabled:opacity-40 disabled:cursor-not-allowed transition-opacity duration-150 inline-flex items-center gap-1 cursor-pointer"
              >
                <span>Berikutnya</span>
                <i className="bi bi-chevron-right" aria-hidden="true" />
              </button>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
