"use client";

import type { HomeFeedTab } from "@/lib/queries";

interface HomeFeedTabsProps {
  selectedFeed: HomeFeedTab;
  hasPersonalHabits: boolean;
  onSelectFeed: (feed: HomeFeedTab) => void;
}

const FEED_TABS: Array<{
  key: HomeFeedTab;
  label: string;
  icon: string;
}> = [
  { key: "rekomendasi", label: "Rekomendasi", icon: "bi-stars" },
  { key: "terbaru", label: "Terbaru", icon: "bi-clock" },
  { key: "top-seller", label: "Top Seller", icon: "bi-award" },
  { key: "naik-daun", label: "Naik Daun", icon: "bi-graph-up-arrow" },
];

export function HomeFeedTabs({
  selectedFeed,
  hasPersonalHabits,
  onSelectFeed,
}: HomeFeedTabsProps) {
  // State lokal di induk, bukan navigasi, supaya posisi gulir tetap
  function handleSelect(feed: HomeFeedTab) {
    onSelectFeed(feed);
  }

  let helperText: string | null = null;
  if (selectedFeed === "rekomendasi") {
    helperText = hasPersonalHabits
      ? "Disusun otomatis dari kategori, barang, dan pencarian yang sering Anda lihat."
      : "Pilihan terbaik dari penjual terpercaya dan barang terbaru di Kota Padang.";
  } else if (selectedFeed === "top-seller") {
    helperText =
      "Barang dari penjual dengan rating bintang dan riwayat transaksi terbaik.";
  } else if (selectedFeed === "naik-daun") {
    helperText =
      "Penjual aktif dan barang yang sedang ramai diminati dalam 14 hari terakhir.";
  }

  return (
    <div className="mb-3 md:mb-4 space-y-1.5">
      <div
        role="tablist"
        aria-label="Filter tampilan barang beranda"
        className="flex items-center gap-1.5 overflow-x-auto no-scrollbar -mx-4 px-4 md:mx-0 md:px-0 pb-0.5"
      >
        {FEED_TABS.map((item) => {
          const active = selectedFeed === item.key;
          return (
            <button
              key={item.key}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => handleSelect(item.key)}
              className={`inline-flex items-center gap-1.5 px-3 py-2 min-h-[38px] rounded-full border text-xs sm:text-sm font-semibold whitespace-nowrap shrink-0 transition-[transform,opacity] duration-150 active:scale-[0.98] cursor-pointer ${
                active
                  ? "bg-brand-600 text-white border-brand-600 shadow-xs"
                  : "bg-surface text-ink border-line hover:border-brand-500"
              }`}
            >
              <i className={`bi ${item.icon} text-xs`} aria-hidden="true" />
              <span>{item.label}</span>
            </button>
          );
        })}
      </div>

      {helperText && (
        <p className="text-[11px] sm:text-xs text-muted">{helperText}</p>
      )}
    </div>
  );
}
