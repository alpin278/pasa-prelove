import { createClient as createAnonClient } from "@supabase/supabase-js";
import { getSupabaseConfig, isSupabaseConfigured } from "@/lib/supabase/config";
import type { KosListing, KosListingWithOwner, KosType } from "@/lib/kos";
import type { PublicProfile } from "@/lib/types";

export const KOS_CACHE_TAG = "kos_listings";

export interface KosPublicFilters {
  tipe?: string;
  kecamatan?: string;
  kelurahan?: string;
  kampus?: string;
  maxHarga?: string;
  fasilitas?: string[];
  urutan?: string;
  onlyAvailable?: boolean;
  limit?: number;
}

function getStatelessSupabase() {
  const { url, anonKey } = getSupabaseConfig();
  return createAnonClient(url, anonKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

/**
 * Mengubah path storage (mis. "kos/{owner_id}/file.webp") menjadi URL publik penuh.
 * Jika sudah berupa URL http(s), dikembalikan apa adanya.
 */
export function resolveKosPhotoUrl(pathOrUrl: string): string {
  const trimmed = pathOrUrl.trim();
  if (!trimmed) return "";
  if (trimmed.startsWith("http://") || trimmed.startsWith("https://")) {
    return trimmed;
  }
  const { url } = getSupabaseConfig();
  if (!url) return trimmed;
  const cleanPath = trimmed.replace(/^\/+/, "");
  return `${url.replace(/\/$/, "")}/storage/v1/object/public/listing-images/${cleanPath}`;
}

async function attachOwners(
  rows: KosListing[]
): Promise<KosListingWithOwner[]> {
  if (rows.length === 0) return [];

  const supabase = getStatelessSupabase();
  const ownerIds = Array.from(new Set(rows.map((r) => r.owner_id)));

  const { data: owners } = await supabase
    .from("public_profiles")
    .select(
      "id, nama, kecamatan, foto_url, dibuat_pada, avg_rating, rating_count"
    )
    .in("id", ownerIds);

  const ownerMap = new Map<string, PublicProfile>();
  for (const o of owners ?? []) {
    ownerMap.set(String(o.id), {
      id: String(o.id),
      nama: String(o.nama),
      kecamatan: String(o.kecamatan),
      foto_url: (o.foto_url as string | null) ?? null,
      dibuat_pada: String(o.dibuat_pada),
      avg_rating: Number(o.avg_rating ?? 0),
      rating_count: Number(o.rating_count ?? 0),
    });
  }

  return rows.map((row) => ({
    ...row,
    owner: ownerMap.get(row.owner_id) ?? null,
  }));
}

function normalizeKosRow(raw: Record<string, unknown>): KosListing {
  return {
    id: String(raw.id),
    owner_id: String(raw.owner_id),
    slug: String(raw.slug),
    title: String(raw.title),
    description: String(raw.description ?? ""),
    price_monthly: Number(raw.price_monthly),
    kos_type: raw.kos_type as KosType,
    address: String(raw.address),
    kecamatan: String(raw.kecamatan),
    kelurahan: (raw.kelurahan as string | null) ?? null,
    nearest_campus: String(raw.nearest_campus ?? "lainnya"),
    latitude:
      raw.latitude !== null && raw.latitude !== undefined
        ? Number(raw.latitude)
        : null,
    longitude:
      raw.longitude !== null && raw.longitude !== undefined
        ? Number(raw.longitude)
        : null,
    google_maps_url: (raw.google_maps_url as string | null) ?? null,
    facilities: Array.isArray(raw.facilities)
      ? raw.facilities.map(String)
      : [],
    bathroom: raw.bathroom === "dalam" ? "dalam" : "luar",
    electricity: raw.electricity === "token" ? "token" : "termasuk",
    rules: String(raw.rules ?? ""),
    whatsapp: String(raw.whatsapp),
    photos: Array.isArray(raw.photos) ? raw.photos.map(String) : [],
    status:
      raw.status === "penuh"
        ? "penuh"
        : raw.status === "diturunkan"
        ? "diturunkan"
        : "tersedia",
    takedown_reason: (raw.takedown_reason as string | null) ?? null,
    rooms_total:
      raw.rooms_total !== null && raw.rooms_total !== undefined
        ? Number(raw.rooms_total)
        : null,
    rooms_available:
      raw.rooms_available !== null && raw.rooms_available !== undefined
        ? Number(raw.rooms_available)
        : null,
    availability_updated_at: String(
      raw.availability_updated_at ?? raw.updated_at ?? raw.created_at ?? ""
    ),
    created_at: String(raw.created_at),
    updated_at: String(raw.updated_at),
  };
}

export async function getPublicKosListings(
  filters: KosPublicFilters = {}
): Promise<KosListingWithOwner[]> {
  if (!isSupabaseConfigured()) return [];

  const supabase = getStatelessSupabase();
  let query = supabase
    .from("kos_listings")
    .select("*")
    .in("status", ["tersedia", "penuh"]);

  if (filters.onlyAvailable) {
    // Status tersinkron dengan sisa kamar: 0 menjadi penuh, di atas 0 menjadi tersedia
    query = query.eq("status", "tersedia");
  }

  if (
    filters.tipe &&
    ["putra", "putri", "campur"].includes(filters.tipe)
  ) {
    query = query.eq("kos_type", filters.tipe);
  }

  if (filters.kecamatan && filters.kecamatan.trim()) {
    query = query.eq("kecamatan", filters.kecamatan.trim());
  }

  if (filters.kampus && filters.kampus.trim()) {
    query = query.eq("nearest_campus", filters.kampus.trim());
  }

  if (filters.maxHarga) {
    const parsedMax = Number(filters.maxHarga);
    if (Number.isFinite(parsedMax) && parsedMax > 0) {
      query = query.lte("price_monthly", parsedMax);
    }
  }

  if (filters.fasilitas && filters.fasilitas.length > 0) {
    query = query.contains("facilities", filters.fasilitas);
  }

  switch (filters.urutan) {
    case "termurah":
      query = query.order("price_monthly", { ascending: true });
      break;
    case "termahal":
      query = query.order("price_monthly", { ascending: false });
      break;
    default:
      query = query.order("created_at", { ascending: false });
      break;
  }

  const limit = filters.limit ?? 60;
  const { data, error } = await query.limit(limit);

  if (error || !data) {
    return [];
  }

  const allNormalized = data.map((row) =>
    normalizeKosRow(row as Record<string, unknown>)
  );

  // Saring kelurahan di memori supaya halaman tetap jalan sebelum kolom
  // kelurahan dimigrasi, kos lama tanpa kelurahan tidak ikut tersaring masuk.
  const kelurahanFilter = filters.kelurahan?.trim();
  const normalized = kelurahanFilter
    ? allNormalized.filter((item) => item.kelurahan === kelurahanFilter)
    : allNormalized;

  // Kos berstatus penuh selalu tampil terakhir sambil mempertahankan urutan di masing-masing grup
  const available = normalized.filter((item) => item.status === "tersedia");
  const full = normalized.filter((item) => item.status === "penuh");

  return attachOwners([...available, ...full]);
}

export async function getLatestAvailableKos(
  limit = 8
): Promise<KosListingWithOwner[]> {
  if (!isSupabaseConfigured()) return [];

  const supabase = getStatelessSupabase();
  const { data, error } = await supabase
    .from("kos_listings")
    .select("*")
    .eq("status", "tersedia")
    .order("created_at", { ascending: false })
    .limit(limit);

  if (error || !data) {
    return [];
  }

  const normalized = data.map((row) =>
    normalizeKosRow(row as Record<string, unknown>)
  );
  return attachOwners(normalized);
}

export async function getKosBySlug(
  slug: string
): Promise<KosListingWithOwner | null> {
  if (!isSupabaseConfigured() || !slug) return null;

  const supabase = getStatelessSupabase();
  const { data, error } = await supabase
    .from("kos_listings")
    .select("*")
    .eq("slug", slug)
    .in("status", ["tersedia", "penuh"])
    .single();

  if (error || !data) {
    return null;
  }

  const normalized = normalizeKosRow(data as Record<string, unknown>);
  const [enriched] = await attachOwners([normalized]);
  return enriched ?? normalized;
}
