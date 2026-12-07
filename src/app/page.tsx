import Link from "next/link";
import { cookies } from "next/headers";
import {
  getCategories,
  getHomeFeedListings,
  type HomeFeedTab,
} from "@/lib/queries";
import { getMobileCategoryLabel } from "@/lib/constants";
import {
  HABIT_COOKIE_NAME,
  hasRecordedHabits,
  parseHabitCookie,
} from "@/lib/habitTracker";
import { ListingCard } from "@/components/ListingCard";
import { SetupNotice } from "@/components/SetupNotice";
import { HomeSearchForm } from "@/components/HomeSearchForm";
import { HomeMobileCategorySelect } from "@/components/HomeMobileCategorySelect";
import { HomeFeedTabs } from "@/components/HomeFeedTabs";
import { FeedbackBannerSection } from "@/components/FeedbackModal";

export const dynamic = "force-dynamic";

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

export default async function BerandaPage({
  searchParams,
}: {
  searchParams: Promise<{ kategori?: string; feed?: string }>;
}) {
  const params = await searchParams;
  const selectedKategori = params.kategori ?? "";
  const selectedFeed: HomeFeedTab = VALID_FEEDS.includes(
    params.feed as HomeFeedTab
  )
    ? (params.feed as HomeFeedTab)
    : "rekomendasi";

  const cookieStore = await cookies();
  const habitPrefs = parseHabitCookie(cookieStore.get(HABIT_COOKIE_NAME)?.value);
  const hasPersonalHabits = hasRecordedHabits(habitPrefs);

  const [categories, feedListings] = await Promise.all([
    getCategories(),
    getHomeFeedListings({
      tab: selectedFeed,
      kategori: selectedKategori || undefined,
      habits: habitPrefs,
      limit: 12,
    }),
  ]);

  const title = FEED_TITLES[selectedFeed];

  return (
    <div>
      <SetupNotice />

      {/* Pencarian & Ringkasan Beranda */}
      <section className="max-w-6xl mx-auto px-4 pt-4 pb-3 md:pt-8 md:pb-6">
        <div className="rounded-[20px] md:rounded-[24px] bg-gradient-to-r from-brand-from to-brand-to p-4 md:p-10 text-white space-y-3 md:space-y-5">
          <div className="max-w-2xl space-y-1 md:space-y-2">
            <p className="hidden md:block text-xs uppercase tracking-widest font-semibold text-white/90">
              Pasar Preloved Khusus Kota Padang
            </p>
            <h1 className="font-display text-xl sm:text-2xl md:text-4xl font-extrabold leading-tight">
              <span className="md:hidden">Preloved Kota Padang</span>
              <span className="hidden md:inline">
                Temukan Barang Bekas Berkualitas di Dekat Anda
              </span>
            </h1>
            <p className="hidden md:block text-sm sm:text-base text-white/90">
              Semua barang berada di 11 kecamatan Kota Padang. Bisa cek langsung, COD aman, dan chat penjual lewat WhatsApp tanpa biaya langganan.
            </p>
          </div>

          <HomeSearchForm categories={categories} />
        </div>
      </section>

      {/* Kategori: 4 kolom x 2 baris label 1 kata di mobile, tetap kartu baris di desktop */}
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
                <i className={`bi ${cat.ikon} text-base md:text-lg`} aria-hidden="true" />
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

      {/* Feed Pintar Beranda: Kategori + Filter Rekomendasi / Terbaru / Top Seller / Naik Daun */}
      <section className="max-w-6xl mx-auto px-4 py-3 md:py-6">
        <div className="flex items-center justify-between gap-2 mb-3 md:mb-4">
          <h2 className="font-display text-base md:text-xl font-bold text-ink whitespace-nowrap truncate">
            <span className="md:hidden">{title.mobile}</span>
            <span className="hidden md:inline">{title.desktop}</span>
          </h2>
          <Link
            href="/jelajah"
            className="text-xs md:text-sm font-semibold text-brand-700 hover:underline whitespace-nowrap shrink-0"
          >
            Lihat semua
          </Link>
        </div>

        <HomeMobileCategorySelect
          categories={categories}
          selectedSlug={selectedKategori}
          selectedFeed={selectedFeed}
        />

        <HomeFeedTabs
          selectedFeed={selectedFeed}
          selectedKategori={selectedKategori}
          hasPersonalHabits={hasPersonalHabits}
        />

        {feedListings.length === 0 ? (
          <div className="rounded-[20px] bg-surface border border-line p-8 md:p-10 text-center space-y-3">
            <i
              className="bi bi-box-seam text-4xl text-muted block"
              aria-hidden="true"
            />
            <p className="text-sm text-muted">
              Belum ada barang aktif yang cocok pada kategori ini.
            </p>
            <Link
              href="/dashboard/tambah"
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-[12px] bg-brand-600 text-white text-sm font-semibold"
            >
              <i className="bi bi-plus-circle" aria-hidden="true" />
              <span>Posting Barang Pertama</span>
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 md:gap-4">
            {feedListings.map((item) => (
              <ListingCard key={item.id} listing={item} />
            ))}
          </div>
        )}
      </section>

      {/* Ajakan Jadi Penjual */}
      <section className="max-w-6xl mx-auto px-4 py-3 md:py-6">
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
