"use client";

import { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import type { Category, ListingWithRelations } from "@/lib/types";
import type { HomeFeedSignalRow, HomeFeedTab } from "@/lib/queries";
import {
  HABIT_COOKIE_NAME,
  hasRecordedHabits,
  parseHabitCookie,
  type UserHabitPrefs,
} from "@/lib/habitTracker";
import { ListingCard } from "@/components/ListingCard";
import { HomeMobileCategorySelect } from "@/components/HomeMobileCategorySelect";
import { HomeFeedTabs } from "@/components/HomeFeedTabs";

const VALID_FEEDS: HomeFeedTab[] = [
  "rekomendasi",
  "terbaru",
  "top-seller",
  "naik-daun",
];

const FEED_TITLES: Record<HomeFeedTab, { mobile: string; desktop: string }> = {
  rekomendasi: {
    mobile: "Pilihan untuk Anda",
    desktop: "Rekomendasi untuk Anda di Kota Padang",
  },
  terbaru: {
    mobile: "Barang Terbaru",
    desktop: "Barang Terbaru di Kota Padang",
  },
  "top-seller": {
    mobile: "Pilihan Top Seller",
    desktop: "Barang dari Top Seller Kota Padang",
  },
  "naik-daun": {
    mobile: "Sedang Naik Daun",
    desktop: "Seller & Barang Naik Daun di Padang",
  },
};

function readHabitCookieBrowser(): UserHabitPrefs {
  if (typeof document === "undefined") {
    return { cats: {}, kecs: {}, terms: [] };
  }
  const prefix = `${HABIT_COOKIE_NAME}=`;
  for (const part of document.cookie.split(";")) {
    const trimmed = part.trim();
    if (trimmed.startsWith(prefix)) {
      return parseHabitCookie(trimmed.slice(prefix.length));
    }
  }
  return { cats: {}, kecs: {}, terms: [] };
}

function applyDiversityCap(
  sorted: ListingWithRelations[],
  limit: number,
  maxPerSeller = 2
): ListingWithRelations[] {
  const primary: ListingWithRelations[] = [];
  const overflow: ListingWithRelations[] = [];
  const counts = new Map<string, number>();

  for (const item of sorted) {
    const c = counts.get(item.seller_id) ?? 0;
    if (c < maxPerSeller) {
      primary.push(item);
      counts.set(item.seller_id, c + 1);
    } else {
      overflow.push(item);
    }
  }

  return [...primary, ...overflow].slice(0, limit);
}

export function HomeFeedClientSection({
  categories,
  listingsPool,
  signals,
}: {
  categories: Category[];
  listingsPool: ListingWithRelations[];
  signals: HomeFeedSignalRow[];
}) {
  const searchParams = useSearchParams();
  const initialKategori = searchParams.get("kategori") ?? "";
  const rawFeed = searchParams.get("feed") ?? "rekomendasi";
  const initialFeed: HomeFeedTab = VALID_FEEDS.includes(rawFeed as HomeFeedTab)
    ? (rawFeed as HomeFeedTab)
    : "rekomendasi";

  // Tab feed dan kategori murni menyaring data yang sudah dimuat di klien,
  // jadi disimpan di state lokal. URL diperbarui shallow lewat history API
  // tanpa navigasi Next, supaya posisi gulir tidak melompat ke atas dan
  // tidak ada skeleton loading yang mengganti isi halaman.
  const [selectedKategori, setSelectedKategori] = useState(initialKategori);
  const [selectedFeed, setSelectedFeed] = useState<HomeFeedTab>(initialFeed);

  useEffect(() => {
    function handlePopState() {
      const params = new URLSearchParams(window.location.search);
      const feedParam = params.get("feed") ?? "rekomendasi";
      setSelectedKategori(params.get("kategori") ?? "");
      setSelectedFeed(
        VALID_FEEDS.includes(feedParam as HomeFeedTab)
          ? (feedParam as HomeFeedTab)
          : "rekomendasi"
      );
    }
    window.addEventListener("popstate", handlePopState);
    return () => window.removeEventListener("popstate", handlePopState);
  }, []);

  function syncUrlShallow(kategori: string, feed: HomeFeedTab) {
    const params = new URLSearchParams();
    if (kategori) params.set("kategori", kategori);
    if (feed !== "rekomendasi") params.set("feed", feed);
    const qs = params.toString();
    window.history.pushState(null, "", qs ? `/?${qs}` : "/");
  }

  function handleSelectFeed(feed: HomeFeedTab) {
    if (feed === selectedFeed) return;
    setSelectedFeed(feed);
    syncUrlShallow(selectedKategori, feed);
  }

  function handleSelectKategori(slug: string) {
    if (slug === selectedKategori) return;
    setSelectedKategori(slug);
    syncUrlShallow(slug, selectedFeed);
  }

  const [habits, setHabits] = useState<UserHabitPrefs>({
    cats: {},
    kecs: {},
    terms: [],
  });

  useEffect(() => {
    setHabits(readHabitCookieBrowser());
  }, []);

  const hasPersonalHabits = hasRecordedHabits(habits);

  const visibleListings = useMemo(() => {
    const filtered = selectedKategori
      ? listingsPool.filter((item) => item.category?.slug === selectedKategori)
      : listingsPool;

    if (filtered.length === 0) return [];
    if (selectedFeed === "terbaru") {
      return filtered.slice(0, 12);
    }

    const listingWaMap = new Map<string, number>();
    const sellerWaMap = new Map<string, number>();
    const sellerSoldMap = new Map<string, number>();

    for (const sig of signals) {
      if (!sig.listing_id) continue;
      listingWaMap.set(sig.listing_id, sig.recent_wa_clicks);
      sellerWaMap.set(
        sig.seller_id,
        (sellerWaMap.get(sig.seller_id) ?? 0) + sig.recent_wa_clicks
      );
      sellerSoldMap.set(sig.seller_id, sig.seller_sold_count);
    }

    const refTime = filtered[0]
      ? new Date(filtered[0].dibuat_pada).getTime()
      : 0;

    const scored = filtered.map((item) => {
      const avgRating = item.seller?.avg_rating ?? 0;
      const ratingCount = item.seller?.rating_count ?? 0;
      const listingWa = listingWaMap.get(item.id) ?? 0;
      const sellerWa = sellerWaMap.get(item.seller_id) ?? 0;
      const soldCount = sellerSoldMap.get(item.seller_id) ?? 0;

      const listingAgeDays = Math.max(
        0,
        (refTime - new Date(item.dibuat_pada).getTime()) / (1000 * 60 * 60 * 24)
      );
      const sellerJoinedDays = item.seller?.dibuat_pada
        ? Math.max(
            0,
            (refTime - new Date(item.seller.dibuat_pada).getTime()) /
              (1000 * 60 * 60 * 24)
          )
        : 999;

      let score = 0;

      if (selectedFeed === "rekomendasi") {
        const catSlug = item.category?.slug ?? "";
        score += Math.min((habits.cats[catSlug] ?? 0) * 12, 60);
        score += Math.min((habits.kecs[item.kecamatan] ?? 0) * 6, 24);

        if (habits.terms.length > 0) {
          const haystack = `${item.judul} ${item.deskripsi}`.toLowerCase();
          let matched = 0;
          for (const term of habits.terms) {
            if (haystack.includes(term)) matched += 1;
          }
          score += Math.min(matched * 22, 44);
        }

        if (ratingCount > 0) {
          score += avgRating * Math.min(ratingCount, 6) * 2.5;
        }
        score += Math.min(listingWa, 10) * 3;
        score += Math.min(soldCount, 10) * 1.5;

        if (listingAgeDays <= 1) score += 16;
        else if (listingAgeDays <= 3) score += 11;
        else if (listingAgeDays <= 7) score += 6;
        else if (listingAgeDays <= 14) score += 2;
      } else if (selectedFeed === "top-seller") {
        const bayesian =
          (avgRating * ratingCount + 3.8 * 2) / (ratingCount + 2);
        score += ratingCount > 0 || soldCount > 0 ? 40 : 0;
        score += bayesian * 10;
        score += Math.min(ratingCount, 20) * 2.5;
        score += Math.min(soldCount, 20) * 3;
        score += Math.min(sellerWa, 15) * 1.2;
        score += Math.max(0, 10 - listingAgeDays * 0.3);
      } else {
        score += Math.min(listingWa, 20) * 10;
        score += Math.min(sellerWa, 30) * 4;
        if (sellerJoinedDays <= 45) score += 14;
        else if (sellerJoinedDays <= 90) score += 6;
        if (listingAgeDays <= 7) score += 12;
        else if (listingAgeDays <= 14) score += 6;
        if (ratingCount >= 1 && ratingCount <= 8 && avgRating >= 4.0) {
          score += 14;
        }
        if (ratingCount < 10) score += 6;
      }

      return { item, score };
    });

    scored.sort((a, b) => {
      if (b.score !== a.score) return b.score - a.score;
      return (
        new Date(b.item.dibuat_pada).getTime() -
        new Date(a.item.dibuat_pada).getTime()
      );
    });

    return applyDiversityCap(
      scored.map((s) => s.item),
      12,
      2
    );
  }, [habits, listingsPool, selectedFeed, selectedKategori, signals]);

  const title = FEED_TITLES[selectedFeed];

  return (
    <section className="max-w-6xl mx-auto px-4 py-3 md:py-6">
      <div className="flex items-center justify-between gap-2 mb-3 md:mb-4">
        <h2 className="font-display text-base md:text-xl font-bold text-ink whitespace-nowrap truncate">
          <span className="md:hidden">{title.mobile}</span>
          <span className="hidden md:inline">{title.desktop}</span>
        </h2>
      </div>

      <HomeMobileCategorySelect
        categories={categories}
        selectedSlug={selectedKategori}
        onSelectKategori={handleSelectKategori}
      />

      <HomeFeedTabs
        selectedFeed={selectedFeed}
        hasPersonalHabits={hasPersonalHabits}
        onSelectFeed={handleSelectFeed}
      />

      {visibleListings.length === 0 ? (
        <div className="rounded-[20px] bg-surface border border-line p-8 md:p-10 text-center space-y-2">
          <i
            className="bi bi-box-seam text-4xl text-muted block"
            aria-hidden="true"
          />
          <p className="text-sm text-muted">
            Belum ada barang aktif yang cocok pada kategori ini.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 md:gap-4">
          {visibleListings.map((item) => (
            <ListingCard key={item.id} listing={item} />
          ))}
        </div>
      )}
    </section>
  );
}
