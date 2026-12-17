import { unstable_cache } from "next/cache";
import { createClient as createAnonClient } from "@supabase/supabase-js";
import { getSupabaseConfig, isSupabaseConfigured } from "@/lib/supabase/config";
import { DEFAULT_CATEGORIES, KECAMATAN_PADANG } from "@/lib/constants";
import type { UserHabitPrefs } from "@/lib/habitTracker";
import type {
  Category,
  KecamatanItem,
  LeaderboardEntry,
  ListingImage,
  ListingWithRelations,
  PublicProfile,
  RatingWithDetails,
} from "@/lib/types";

export const CACHE_TAGS = {
  listings: "listings",
  categories: "categories",
  kecamatan: "kecamatan",
  ratings: "ratings",
  donations: "donations",
} as const;

export interface ExploreFilters {
  q?: string;
  kategori?: string;
  minHarga?: string;
  maxHarga?: string;
  kondisi?: string;
  kecamatan?: string;
  kelurahan?: string;
  nego?: string;
  urutan?: string;
  limit?: number;
}

function getStatelessSupabase() {
  const { url, anonKey } = getSupabaseConfig();
  return createAnonClient(url, anonKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

function mapEnrichedRow(raw: Record<string, unknown>): ListingWithRelations {
  const rawImages = Array.isArray(raw.images_json)
    ? (raw.images_json as ListingImage[])
    : [];
  const sortedImages = [...rawImages].sort((a, b) => a.urutan - b.urutan);

  const category: Category | null = raw.category_nama
    ? {
        id: String(raw.category_id),
        nama: String(raw.category_nama),
        slug: String(raw.category_slug ?? ""),
        ikon: String(raw.category_ikon ?? "bi-tag"),
        urutan: Number(raw.category_urutan ?? 0),
      }
    : null;

  const seller: PublicProfile = {
    id: String(raw.seller_id),
    nama: String(raw.seller_nama ?? "Penjual"),
    kecamatan: String(raw.seller_kecamatan ?? raw.kecamatan ?? ""),
    foto_url: (raw.seller_foto_url as string | null) ?? null,
    dibuat_pada: String(raw.seller_dibuat_pada ?? raw.dibuat_pada),
    avg_rating: Number(raw.seller_avg_rating ?? 0),
    rating_count: Number(raw.seller_rating_count ?? 0),
  };

  return {
    id: String(raw.id),
    seller_id: String(raw.seller_id),
    category_id: String(raw.category_id),
    slug: String(raw.slug),
    judul: String(raw.judul),
    deskripsi: String(raw.deskripsi),
    harga: Number(raw.harga),
    bisa_nego: Boolean(raw.bisa_nego),
    kondisi: raw.kondisi as ListingWithRelations["kondisi"],
    kecamatan: String(raw.kecamatan),
    kelurahan: (raw.kelurahan as string | null) ?? null,
    status: raw.status as ListingWithRelations["status"],
    tayang_sampai: String(raw.tayang_sampai),
    dibuat_pada: String(raw.dibuat_pada),
    diperbarui_pada: String(raw.diperbarui_pada),
    category,
    images: sortedImages,
    seller,
  };
}

async function attachPublicSellersFallback(
  rawListings: Array<Record<string, unknown>>
): Promise<ListingWithRelations[]> {
  if (rawListings.length === 0) return [];

  const supabase = getStatelessSupabase();
  const sellerIds = Array.from(
    new Set(rawListings.map((r) => String(r.seller_id)))
  );

  const { data: sellers } = await supabase
    .from("public_profiles")
    .select(
      "id, nama, kecamatan, foto_url, dibuat_pada, avg_rating, rating_count"
    )
    .in("id", sellerIds);

  const sellerMap = new Map<string, PublicProfile>();
  for (const s of sellers ?? []) {
    sellerMap.set(String(s.id), {
      id: String(s.id),
      nama: String(s.nama),
      kecamatan: String(s.kecamatan),
      foto_url: (s.foto_url as string | null) ?? null,
      dibuat_pada: String(s.dibuat_pada),
      avg_rating: Number(s.avg_rating ?? 0),
      rating_count: Number(s.rating_count ?? 0),
    });
  }

  return rawListings
    .map((raw) => {
      const cat = Array.isArray(raw.categories)
        ? (raw.categories[0] as Category | undefined)
        : (raw.categories as Category | null | undefined);
      const imgs = Array.isArray(raw.listing_images)
        ? (raw.listing_images as ListingImage[])
        : [];
      const sortedImages = [...imgs].sort((a, b) => a.urutan - b.urutan);
      const seller = sellerMap.get(String(raw.seller_id)) ?? null;

      return {
        id: String(raw.id),
        seller_id: String(raw.seller_id),
        category_id: String(raw.category_id),
        slug: String(raw.slug),
        judul: String(raw.judul),
        deskripsi: String(raw.deskripsi),
        harga: Number(raw.harga),
        bisa_nego: Boolean(raw.bisa_nego),
        kondisi: raw.kondisi as ListingWithRelations["kondisi"],
        kecamatan: String(raw.kecamatan),
        kelurahan: (raw.kelurahan as string | null) ?? null,
        status: raw.status as ListingWithRelations["status"],
        tayang_sampai: String(raw.tayang_sampai),
        dibuat_pada: String(raw.dibuat_pada),
        diperbarui_pada: String(raw.diperbarui_pada),
        category: cat ?? null,
        images: sortedImages,
        seller,
      };
    })
    .filter((item) => item.seller !== null);
}

const fetchCategoriesCached = unstable_cache(
  async (): Promise<Category[]> => {
    if (!isSupabaseConfigured()) {
      return DEFAULT_CATEGORIES.map((c, idx) => ({
        id: `default-${idx}`,
        ...c,
      }));
    }

    const supabase = getStatelessSupabase();
    const { data } = await supabase
      .from("categories")
      .select("id, nama, slug, ikon, urutan")
      .order("urutan", { ascending: true });

    if (!data || data.length === 0) {
      return DEFAULT_CATEGORIES.map((c, idx) => ({
        id: `default-${idx}`,
        ...c,
      }));
    }

    return data as Category[];
  },
  ["pasa-prelove-categories-v1"],
  { revalidate: 86400, tags: [CACHE_TAGS.categories] }
);

const fetchKecamatanCached = unstable_cache(
  async (): Promise<KecamatanItem[]> => {
    if (!isSupabaseConfigured()) {
      return KECAMATAN_PADANG.map((k, idx) => ({
        id: `kec-${idx}`,
        ...k,
      }));
    }

    const supabase = getStatelessSupabase();
    const { data } = await supabase
      .from("kecamatan")
      .select("id, nama, slug, urutan")
      .order("urutan", { ascending: true });

    if (!data || data.length === 0) {
      return KECAMATAN_PADANG.map((k, idx) => ({
        id: `kec-${idx}`,
        ...k,
      }));
    }

    return data as KecamatanItem[];
  },
  ["pasa-prelove-kecamatan-v1"],
  { revalidate: 86400, tags: [CACHE_TAGS.kecamatan] }
);

export async function getCategories(): Promise<Category[]> {
  return fetchCategoriesCached();
}

export async function getKecamatanList(): Promise<KecamatanItem[]> {
  return fetchKecamatanCached();
}

function normalizeFiltersKey(filters: ExploreFilters): string {
  return JSON.stringify({
    q: filters.q?.trim() || "",
    kategori: filters.kategori || "",
    minHarga: filters.minHarga || "",
    maxHarga: filters.maxHarga || "",
    kondisi: filters.kondisi || "",
    kecamatan: filters.kecamatan || "",
    kelurahan: filters.kelurahan || "",
    nego: filters.nego === "1" || filters.nego === "true" ? "1" : "",
    urutan: filters.urutan || "terbaru",
    limit: filters.limit ?? 24,
  });
}

async function fetchPublicListingsUncached(
  serializedFilters: string
): Promise<ListingWithRelations[]> {
  if (!isSupabaseConfigured()) {
    return [];
  }

  const filters = JSON.parse(serializedFilters) as ExploreFilters;
  let categoryIdFilter: string | null = null;
  if (filters.kategori) {
    const categories = await getCategories();
    const matched = categories.find((c) => c.slug === filters.kategori);
    if (!matched || matched.id.startsWith("default-")) {
      return [];
    }
    categoryIdFilter = matched.id;
  }

  const supabase = getStatelessSupabase();
  const nowIso = new Date().toISOString();

  // Jalur utama: SATU query gabungan ke view public_listings_enriched (penjual + rating + foto)
  let enrichedQuery = supabase
    .from("public_listings_enriched")
    .select("*")
    .eq("status", "aktif")
    .gt("tayang_sampai", nowIso);

  if (filters.q && filters.q.trim().length > 0) {
    const term = filters.q.trim().replace(/[,%()]/g, " ");
    enrichedQuery = enrichedQuery.or(
      `judul.ilike.%${term}%,deskripsi.ilike.%${term}%`
    );
  }
  if (categoryIdFilter) {
    enrichedQuery = enrichedQuery.eq("category_id", categoryIdFilter);
  }
  if (filters.minHarga && !Number.isNaN(Number(filters.minHarga))) {
    enrichedQuery = enrichedQuery.gte("harga", Number(filters.minHarga));
  }
  if (filters.maxHarga && !Number.isNaN(Number(filters.maxHarga))) {
    enrichedQuery = enrichedQuery.lte("harga", Number(filters.maxHarga));
  }
  if (filters.kondisi) {
    enrichedQuery = enrichedQuery.eq("kondisi", filters.kondisi);
  }
  if (filters.kecamatan) {
    enrichedQuery = enrichedQuery.eq("kecamatan", filters.kecamatan);
  }
  if (filters.kelurahan) {
    // Sebelum migrasi 014 kolom ini belum ada di view, query gagal dan
    // jalur fallback di bawah yang menjawab (hasil kosong, halaman jalan).
    enrichedQuery = enrichedQuery.eq("kelurahan", filters.kelurahan);
  }
  if (filters.nego === "1" || filters.nego === "true") {
    enrichedQuery = enrichedQuery.eq("bisa_nego", true);
  }

  switch (filters.urutan) {
    case "termurah":
      enrichedQuery = enrichedQuery.order("harga", { ascending: true });
      break;
    case "termahal":
      enrichedQuery = enrichedQuery.order("harga", { ascending: false });
      break;
    default:
      enrichedQuery = enrichedQuery.order("dibuat_pada", { ascending: false });
      break;
  }

  const { data: enrichedData, error: enrichedError } = await enrichedQuery.limit(
    filters.limit ?? 24
  );

  if (!enrichedError && enrichedData) {
    return (enrichedData as unknown as Array<Record<string, unknown>>).map(
      mapEnrichedRow
    );
  }

  // Fallback otomatis bila migrasi 010_public_listings_view.sql belum dijalankan
  let fallbackQuery = supabase
    .from("listings")
    .select(
      // * supaya kelurahan ikut terbaca sesudah migrasi 014 dan query
      // tetap jalan sebelum kolomnya ada
      `*, categories(id, nama, slug, ikon, urutan), listing_images(id, listing_id, url, urutan)`
    )
    .eq("status", "aktif")
    .gt("tayang_sampai", nowIso);

  if (filters.q && filters.q.trim().length > 0) {
    const term = filters.q.trim().replace(/[,%()]/g, " ");
    fallbackQuery = fallbackQuery.or(
      `judul.ilike.%${term}%,deskripsi.ilike.%${term}%`
    );
  }
  if (categoryIdFilter) {
    fallbackQuery = fallbackQuery.eq("category_id", categoryIdFilter);
  }
  if (filters.minHarga && !Number.isNaN(Number(filters.minHarga))) {
    fallbackQuery = fallbackQuery.gte("harga", Number(filters.minHarga));
  }
  if (filters.maxHarga && !Number.isNaN(Number(filters.maxHarga))) {
    fallbackQuery = fallbackQuery.lte("harga", Number(filters.maxHarga));
  }
  if (filters.kondisi) {
    fallbackQuery = fallbackQuery.eq("kondisi", filters.kondisi);
  }
  if (filters.kecamatan) {
    fallbackQuery = fallbackQuery.eq("kecamatan", filters.kecamatan);
  }
  if (filters.kelurahan) {
    fallbackQuery = fallbackQuery.eq("kelurahan", filters.kelurahan);
  }
  if (filters.nego === "1" || filters.nego === "true") {
    fallbackQuery = fallbackQuery.eq("bisa_nego", true);
  }

  switch (filters.urutan) {
    case "termurah":
      fallbackQuery = fallbackQuery.order("harga", { ascending: true });
      break;
    case "termahal":
      fallbackQuery = fallbackQuery.order("harga", { ascending: false });
      break;
    default:
      fallbackQuery = fallbackQuery.order("dibuat_pada", { ascending: false });
      break;
  }

  const { data } = await fallbackQuery.limit(filters.limit ?? 24);
  if (!data || data.length === 0) return [];

  return attachPublicSellersFallback(
    data as unknown as Array<Record<string, unknown>>
  );
}

const fetchPublicListingsCached = unstable_cache(
  fetchPublicListingsUncached,
  ["pasa-prelove-public-listings-v2"],
  {
    revalidate: 60,
    tags: [CACHE_TAGS.listings, CACHE_TAGS.categories, CACHE_TAGS.ratings],
  }
);

export async function getPublicListings(
  filters: ExploreFilters = {}
): Promise<ListingWithRelations[]> {
  return fetchPublicListingsCached(normalizeFiltersKey(filters));
}

async function fetchPublicListingsCountUncached(
  serializedFilters: string
): Promise<number> {
  if (!isSupabaseConfigured()) {
    return 0;
  }

  const filters = JSON.parse(serializedFilters) as ExploreFilters;
  let categoryIdFilter: string | null = null;
  if (filters.kategori) {
    const categories = await getCategories();
    const matched = categories.find((c) => c.slug === filters.kategori);
    if (!matched || matched.id.startsWith("default-")) {
      return 0;
    }
    categoryIdFilter = matched.id;
  }

  const supabase = getStatelessSupabase();
  let query = supabase
    .from("listings")
    .select("id", { count: "exact", head: true })
    .eq("status", "aktif")
    .gt("tayang_sampai", new Date().toISOString());

  if (filters.q && filters.q.trim().length > 0) {
    const term = filters.q.trim().replace(/[,%()]/g, " ");
    query = query.or(`judul.ilike.%${term}%,deskripsi.ilike.%${term}%`);
  }
  if (categoryIdFilter) {
    query = query.eq("category_id", categoryIdFilter);
  }
  if (filters.minHarga && !Number.isNaN(Number(filters.minHarga))) {
    query = query.gte("harga", Number(filters.minHarga));
  }
  if (filters.maxHarga && !Number.isNaN(Number(filters.maxHarga))) {
    query = query.lte("harga", Number(filters.maxHarga));
  }
  if (filters.kondisi) {
    query = query.eq("kondisi", filters.kondisi);
  }
  if (filters.kecamatan) {
    query = query.eq("kecamatan", filters.kecamatan);
  }
  if (filters.kelurahan) {
    // Sebelum migrasi 014 count gagal dan terbaca 0, sesuai isi data.
    query = query.eq("kelurahan", filters.kelurahan);
  }
  if (filters.nego === "1" || filters.nego === "true") {
    query = query.eq("bisa_nego", true);
  }

  const { count } = await query;
  return count ?? 0;
}

const fetchPublicListingsCountCached = unstable_cache(
  fetchPublicListingsCountUncached,
  ["pasa-prelove-public-listings-count-v2"],
  {
    revalidate: 60,
    tags: [CACHE_TAGS.listings, CACHE_TAGS.categories],
  }
);

export async function getPublicListingsCount(
  filters: ExploreFilters = {}
): Promise<number> {
  return fetchPublicListingsCountCached(normalizeFiltersKey(filters));
}

async function fetchListingBySlugUncached(
  slug: string
): Promise<ListingWithRelations | null> {
  if (!isSupabaseConfigured()) {
    return null;
  }

  const supabase = getStatelessSupabase();

  const { data: enrichedRow, error: enrichedErr } = await supabase
    .from("public_listings_enriched")
    .select("*")
    .eq("slug", slug)
    .in("status", ["aktif", "terjual"])
    .single();

  if (!enrichedErr && enrichedRow) {
    return mapEnrichedRow(enrichedRow as unknown as Record<string, unknown>);
  }

  const { data } = await supabase
    .from("listings")
    .select(
      // * supaya kelurahan ikut terbaca sesudah migrasi 014 dan query
      // tetap jalan sebelum kolomnya ada
      `*, categories(id, nama, slug, ikon, urutan), listing_images(id, listing_id, url, urutan)`
    )
    .eq("slug", slug)
    .in("status", ["aktif", "terjual"])
    .single();

  if (!data) return null;

  const list = await attachPublicSellersFallback([
    data as unknown as Record<string, unknown>,
  ]);
  return list[0] ?? null;
}

const fetchListingBySlugCached = unstable_cache(
  fetchListingBySlugUncached,
  ["pasa-prelove-listing-by-slug-v2"],
  {
    revalidate: 60,
    tags: [CACHE_TAGS.listings, CACHE_TAGS.ratings],
  }
);

export async function getListingBySlug(
  slug: string
): Promise<ListingWithRelations | null> {
  return fetchListingBySlugCached(slug);
}

async function fetchSellerPublicDataUncached(sellerId: string): Promise<{
  seller: PublicProfile | null;
  activeListings: ListingWithRelations[];
  soldCount: number;
  reviews: RatingWithDetails[];
}> {
  if (!isSupabaseConfigured()) {
    return { seller: null, activeListings: [], soldCount: 0, reviews: [] };
  }

  const supabase = getStatelessSupabase();
  const nowIso = new Date().toISOString();

  const [
    { data: seller },
    enrichedRes,
    { count: soldCount },
    { data: rawRatings },
  ] = await Promise.all([
    supabase
      .from("public_profiles")
      .select(
        "id, nama, kecamatan, foto_url, dibuat_pada, avg_rating, rating_count"
      )
      .eq("id", sellerId)
      .single(),
    supabase
      .from("public_listings_enriched")
      .select("*")
      .eq("seller_id", sellerId)
      .eq("status", "aktif")
      .gt("tayang_sampai", nowIso)
      .order("dibuat_pada", { ascending: false }),
    supabase
      .from("listings")
      .select("id", { count: "exact", head: true })
      .eq("seller_id", sellerId)
      .eq("status", "terjual"),
    supabase
      .from("ratings")
      .select(
        "id, listing_id, seller_id, rater_id, score, komentar, created_at, listings(judul, slug)"
      )
      .eq("seller_id", sellerId)
      .order("created_at", { ascending: false })
      .limit(30),
  ]);

  if (!seller) {
    return { seller: null, activeListings: [], soldCount: 0, reviews: [] };
  }

  let activeListings: ListingWithRelations[] = [];
  if (!enrichedRes.error && enrichedRes.data) {
    activeListings = (
      enrichedRes.data as unknown as Array<Record<string, unknown>>
    ).map(mapEnrichedRow);
  } else {
    const { data: activeRaw } = await supabase
      .from("listings")
      .select(
        `*, categories(id, nama, slug, ikon, urutan), listing_images(id, listing_id, url, urutan)`
      )
      .eq("seller_id", sellerId)
      .eq("status", "aktif")
      .gt("tayang_sampai", nowIso)
      .order("dibuat_pada", { ascending: false });

    activeListings = await attachPublicSellersFallback(
      (activeRaw ?? []) as unknown as Array<Record<string, unknown>>
    );
  }

  const raterIds = Array.from(
    new Set((rawRatings ?? []).map((r) => String(r.rater_id)))
  );
  const raterMap = new Map<string, string>();
  if (raterIds.length > 0) {
    const { data: raters } = await supabase
      .from("public_profiles")
      .select("id, nama")
      .in("id", raterIds);
    for (const r of raters ?? []) {
      raterMap.set(String(r.id), String(r.nama));
    }
  }

  const reviews: RatingWithDetails[] = (rawRatings ?? []).map((row) => {
    const rawListing = row.listings as
      | { judul?: string; slug?: string }
      | Array<{ judul?: string; slug?: string }>
      | null;
    const listingObj = Array.isArray(rawListing) ? rawListing[0] : rawListing;

    return {
      id: String(row.id),
      listing_id: String(row.listing_id),
      seller_id: String(row.seller_id),
      rater_id: String(row.rater_id),
      score: Number(row.score),
      komentar: (row.komentar as string | null) ?? null,
      created_at: String(row.created_at),
      rater_nama: raterMap.get(String(row.rater_id)) ?? "Pembeli Terverifikasi",
      listing_judul: listingObj?.judul,
      listing_slug: listingObj?.slug,
    };
  });

  const mappedSeller: PublicProfile = {
    id: String(seller.id),
    nama: String(seller.nama),
    kecamatan: String(seller.kecamatan),
    foto_url: (seller.foto_url as string | null) ?? null,
    dibuat_pada: String(seller.dibuat_pada),
    avg_rating: Number(seller.avg_rating ?? 0),
    rating_count: Number(seller.rating_count ?? 0),
  };

  return {
    seller: mappedSeller,
    activeListings,
    soldCount: soldCount ?? 0,
    reviews,
  };
}

const fetchSellerPublicDataCached = unstable_cache(
  fetchSellerPublicDataUncached,
  ["pasa-prelove-seller-public-v2"],
  {
    revalidate: 60,
    tags: [CACHE_TAGS.listings, CACHE_TAGS.ratings],
  }
);

export async function getSellerPublicData(sellerId: string) {
  return fetchSellerPublicDataCached(sellerId);
}

async function fetchSellerReviewsUncached(
  sellerId: string,
  limit: number
): Promise<RatingWithDetails[]> {
  if (!isSupabaseConfigured()) {
    return [];
  }

  const supabase = getStatelessSupabase();
  const { data: rawRatings } = await supabase
    .from("ratings")
    .select(
      "id, listing_id, seller_id, rater_id, score, komentar, created_at, listings(judul, slug)"
    )
    .eq("seller_id", sellerId)
    .order("created_at", { ascending: false })
    .limit(limit);

  if (!rawRatings || rawRatings.length === 0) return [];

  const raterIds = Array.from(
    new Set(rawRatings.map((r) => String(r.rater_id)))
  );
  const raterMap = new Map<string, string>();
  if (raterIds.length > 0) {
    const { data: raters } = await supabase
      .from("public_profiles")
      .select("id, nama")
      .in("id", raterIds);
    for (const r of raters ?? []) {
      raterMap.set(String(r.id), String(r.nama));
    }
  }

  return rawRatings.map((row) => {
    const rawListing = row.listings as
      | { judul?: string; slug?: string }
      | Array<{ judul?: string; slug?: string }>
      | null;
    const listingObj = Array.isArray(rawListing) ? rawListing[0] : rawListing;

    return {
      id: String(row.id),
      listing_id: String(row.listing_id),
      seller_id: String(row.seller_id),
      rater_id: String(row.rater_id),
      score: Number(row.score),
      komentar: (row.komentar as string | null) ?? null,
      created_at: String(row.created_at),
      rater_nama: raterMap.get(String(row.rater_id)) ?? "Pembeli Terverifikasi",
      listing_judul: listingObj?.judul,
      listing_slug: listingObj?.slug,
    };
  });
}

const fetchSellerReviewsCached = unstable_cache(
  fetchSellerReviewsUncached,
  ["pasa-prelove-seller-reviews-v2"],
  {
    revalidate: 60,
    tags: [CACHE_TAGS.ratings],
  }
);

export async function getSellerReviews(
  sellerId: string,
  limit = 6
): Promise<RatingWithDetails[]> {
  return fetchSellerReviewsCached(sellerId, limit);
}

const fetchDonationLeaderboardCached = unstable_cache(
  async (limit: number): Promise<LeaderboardEntry[]> => {
    if (!isSupabaseConfigured()) {
      return [];
    }

    try {
      const supabase = getStatelessSupabase();
      const { data, error } = await supabase.rpc("get_donation_leaderboard", {
        p_limit: limit,
      });

      if (error || !Array.isArray(data)) {
        return [];
      }

      return data.map((row: Record<string, unknown>, index: number) => ({
        rank: Number(row.rank ?? index + 1),
        display_name: String(row.display_name ?? "Anonim"),
        total_amount: Number(row.total_amount ?? 0),
        latest_message:
          row.latest_message !== null && row.latest_message !== undefined
            ? String(row.latest_message)
            : null,
        donation_count: Number(row.donation_count ?? 1),
      }));
    } catch {
      return [];
    }
  },
  ["pasa-prelove-donation-leaderboard-v2"],
  { revalidate: 60, tags: [CACHE_TAGS.donations] }
);

export async function getDonationLeaderboard(
  limit = 10
): Promise<LeaderboardEntry[]> {
  return fetchDonationLeaderboardCached(limit);
}

export type HomeFeedTab =
  | "rekomendasi"
  | "terbaru"
  | "top-seller"
  | "naik-daun";

export interface HomeFeedSignalRow {
  listing_id: string;
  seller_id: string;
  recent_wa_clicks: number;
  seller_sold_count: number;
}

const fetchHomeFeedSignalsCached = unstable_cache(
  async (): Promise<HomeFeedSignalRow[]> => {
    if (!isSupabaseConfigured()) return [];
    try {
      const supabase = getStatelessSupabase();
      const { data, error } = await supabase.rpc("get_home_feed_signals");
      if (error || !Array.isArray(data)) {
        return [];
      }
      return data.map((row: Record<string, unknown>) => ({
        listing_id: String(row.listing_id ?? ""),
        seller_id: String(row.seller_id ?? ""),
        recent_wa_clicks: Number(row.recent_wa_clicks ?? 0),
        seller_sold_count: Number(row.seller_sold_count ?? 0),
      }));
    } catch {
      return [];
    }
  },
  ["pasa-prelove-home-feed-signals-v1"],
  { revalidate: 60, tags: [CACHE_TAGS.listings, CACHE_TAGS.ratings] }
);

export async function getHomeFeedSignals(): Promise<HomeFeedSignalRow[]> {
  return fetchHomeFeedSignalsCached();
}

function applySellerDiversityCap(
  sorted: ListingWithRelations[],
  limit: number,
  maxPerSeller = 2
): ListingWithRelations[] {
  const primary: ListingWithRelations[] = [];
  const overflow: ListingWithRelations[] = [];
  const sellerCounts = new Map<string, number>();

  for (const item of sorted) {
    const count = sellerCounts.get(item.seller_id) ?? 0;
    if (count < maxPerSeller) {
      primary.push(item);
      sellerCounts.set(item.seller_id, count + 1);
    } else {
      overflow.push(item);
    }
  }

  return [...primary, ...overflow].slice(0, limit);
}

export async function getHomeFeedListings(options: {
  tab: HomeFeedTab;
  kategori?: string;
  habits?: UserHabitPrefs;
  limit?: number;
}): Promise<ListingWithRelations[]> {
  const limit = options.limit ?? 12;

  if (options.tab === "terbaru") {
    return getPublicListings({
      kategori: options.kategori || undefined,
      urutan: "terbaru",
      limit,
    });
  }

  const [candidates, signals] = await Promise.all([
    getPublicListings({
      kategori: options.kategori || undefined,
      urutan: "terbaru",
      limit: 60,
    }),
    fetchHomeFeedSignalsCached(),
  ]);

  if (candidates.length === 0) return [];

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

  const nowMs = Date.now();
  const habits = options.habits ?? { cats: {}, kecs: {}, terms: [] };

  const scored = candidates.map((item) => {
    const avgRating = item.seller?.avg_rating ?? 0;
    const ratingCount = item.seller?.rating_count ?? 0;
    const listingWa = listingWaMap.get(item.id) ?? 0;
    const sellerWa = sellerWaMap.get(item.seller_id) ?? 0;
    const soldCount = sellerSoldMap.get(item.seller_id) ?? 0;

    const listingAgeDays = Math.max(
      0,
      (nowMs - new Date(item.dibuat_pada).getTime()) / (1000 * 60 * 60 * 24)
    );
    const sellerJoinedDays = item.seller?.dibuat_pada
      ? Math.max(
          0,
          (nowMs - new Date(item.seller.dibuat_pada).getTime()) /
            (1000 * 60 * 60 * 24)
        )
      : 999;

    let score = 0;

    if (options.tab === "rekomendasi") {
      const catSlug = item.category?.slug ?? "";
      const catHabit = habits.cats[catSlug] ?? 0;
      score += Math.min(catHabit * 12, 60);

      const kecHabit = habits.kecs[item.kecamatan] ?? 0;
      score += Math.min(kecHabit * 6, 24);

      if (habits.terms.length > 0) {
        const haystack = `${item.judul} ${item.deskripsi}`.toLowerCase();
        let matchedTerms = 0;
        for (const term of habits.terms) {
          if (haystack.includes(term)) matchedTerms += 1;
        }
        score += Math.min(matchedTerms * 22, 44);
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
    } else if (options.tab === "top-seller") {
      const bayesianRating =
        (avgRating * ratingCount + 3.8 * 2) / (ratingCount + 2);
      const hasTrackRecord = ratingCount > 0 || soldCount > 0;
      score += hasTrackRecord ? 40 : 0;
      score += bayesianRating * 10;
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
      if (ratingCount < 10) {
        score += 6;
      }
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

  return applySellerDiversityCap(
    scored.map((s) => s.item),
    limit,
    2
  );
}
