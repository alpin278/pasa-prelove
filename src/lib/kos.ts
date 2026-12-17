import {
  SITE_URL,
  formatRupiah,
  normalizeWhatsapp,
  slugify,
} from "@/lib/constants";
import type { PublicProfile } from "@/lib/types";

export type KosType = "putra" | "putri" | "campur";
export type KosBathroom = "dalam" | "luar";
export type KosElectricity = "termasuk" | "token";
export type KosStatus = "tersedia" | "penuh" | "diturunkan";

export interface KosListing {
  id: string;
  owner_id: string;
  slug: string;
  title: string;
  description: string;
  price_monthly: number;
  kos_type: KosType;
  address: string;
  kecamatan: string;
  kelurahan: string | null;
  nearest_campus: string;
  latitude: number | null;
  longitude: number | null;
  google_maps_url: string | null;
  facilities: string[];
  bathroom: KosBathroom;
  electricity: KosElectricity;
  rules: string;
  whatsapp: string;
  photos: string[];
  status: KosStatus;
  takedown_reason: string | null;
  rooms_total: number | null;
  rooms_available: number | null;
  availability_updated_at: string;
  created_at: string;
  updated_at: string;
}

export interface KosListingWithOwner extends KosListing {
  owner?: PublicProfile | null;
}

export interface KosFacilityMeta {
  key: string;
  label: string;
  icon: string;
}

export const KOS_FACILITIES: readonly KosFacilityMeta[] = [
  { key: "wifi", label: "WiFi", icon: "bi-wifi" },
  { key: "kamar_mandi_dalam", label: "Kamar Mandi Dalam", icon: "bi-droplet" },
  { key: "ac", label: "AC", icon: "bi-snow" },
  { key: "dapur_bersama", label: "Dapur Bersama", icon: "bi-fire" },
  { key: "parkir_motor", label: "Parkir Motor", icon: "bi-bicycle" },
  { key: "parkir_mobil", label: "Parkir Mobil", icon: "bi-car-front" },
  { key: "kasur", label: "Kasur", icon: "bi-moon" },
  { key: "lemari", label: "Lemari", icon: "bi-door-closed" },
  { key: "meja_belajar", label: "Meja Belajar", icon: "bi-book" },
  { key: "kipas", label: "Kipas Angin", icon: "bi-fan" },
  { key: "kulkas_bersama", label: "Kulkas Bersama", icon: "bi-box" },
  { key: "laundry", label: "Laundry", icon: "bi-basket" },
  { key: "cctv", label: "CCTV", icon: "bi-camera-video" },
  { key: "penjaga", label: "Penjaga Kos", icon: "bi-shield-check" },
] as const;

export const KOS_FACILITY_MAP: Record<string, KosFacilityMeta> = Object.fromEntries(
  KOS_FACILITIES.map((item) => [item.key, item])
);

export const KOS_CAMPUSES = [
  { value: "UNP", label: "UNP (Universitas Negeri Padang)" },
  { value: "Unand", label: "Unand (Universitas Andalas)" },
  { value: "UIN Imam Bonjol", label: "UIN Imam Bonjol" },
  { value: "Universitas Bung Hatta", label: "Universitas Bung Hatta" },
  { value: "Politeknik Negeri Padang", label: "Politeknik Negeri Padang" },
  { value: "lainnya", label: "Lainnya" },
] as const;

export const KOS_CAMPUS_VALUES: readonly string[] = KOS_CAMPUSES.map((c) => c.value);

export const KOS_TYPE_OPTIONS: ReadonlyArray<{
  value: KosType;
  label: string;
  icon: string;
}> = [
  { value: "putra", label: "Putra", icon: "bi-gender-male" },
  { value: "putri", label: "Putri", icon: "bi-gender-female" },
  { value: "campur", label: "Campur", icon: "bi-people" },
];

export const KOS_MAX_PRICE_OPTIONS = [
  { value: "", label: "Semua Harga" },
  { value: "500000", label: "Maks. Rp500.000" },
  { value: "750000", label: "Maks. Rp750.000" },
  { value: "1000000", label: "Maks. Rp1.000.000" },
  { value: "1500000", label: "Maks. Rp1.500.000" },
  { value: "2000000", label: "Maks. Rp2.000.000" },
] as const;

export const KOS_SORT_OPTIONS = [
  { value: "terbaru", label: "Terbaru", icon: "bi-clock" },
  { value: "termurah", label: "Termurah", icon: "bi-sort-numeric-down" },
  { value: "termahal", label: "Termahal", icon: "bi-sort-numeric-up" },
] as const;

export const MAX_KOS_PHOTOS = 8;

export function getKosTypeLabel(type: KosType): string {
  switch (type) {
    case "putra":
      return "Kos Putra";
    case "putri":
      return "Kos Putri";
    case "campur":
      return "Kos Campur";
  }
}

export function getKosTypeBadgeClass(type: KosType): string {
  switch (type) {
    case "putra":
      return "bg-pastel-blue text-ink";
    case "putri":
      return "bg-pastel-teal text-brand-700";
    case "campur":
      return "bg-pastel-orange text-ink";
  }
}

export function getCampusShortLabel(campus: string): string {
  if (!campus || campus === "lainnya") return "Area Padang";
  return campus;
}

export function getKosStatusLabel(status: KosStatus): string {
  switch (status) {
    case "tersedia":
      return "Tersedia";
    case "penuh":
      return "Penuh";
    case "diturunkan":
      return "Diturunkan";
  }
}

export function getKosStatusBadgeClass(status: KosStatus): string {
  switch (status) {
    case "tersedia":
      return "bg-pastel-green text-ink";
    case "penuh":
      return "bg-line text-muted";
    case "diturunkan":
      return "bg-danger/15 text-danger";
  }
}

/**
 * Teks ketersediaan kamar dari data sisa kamar pemilik.
 * Mengembalikan null bila pemilik belum mengisi sisa kamar,
 * sehingga tampilan memakai lencana status lama.
 */
export function formatKosAvailability(
  kos: Pick<KosListing, "rooms_total" | "rooms_available">
): string | null {
  if (kos.rooms_available === null || kos.rooms_available === undefined) {
    return null;
  }
  if (kos.rooms_available <= 0) {
    return "Penuh";
  }
  if (
    kos.rooms_total !== null &&
    kos.rooms_total !== undefined &&
    kos.rooms_total > 0
  ) {
    return `Sisa ${kos.rooms_available} dari ${kos.rooms_total} kamar`;
  }
  return `Sisa ${kos.rooms_available} kamar`;
}

/**
 * Label relatif waktu pembaruan ketersediaan, dihitung per hari kalender Asia/Jakarta.
 * Contoh hasil: "Diperbarui hari ini", "Diperbarui kemarin", "Diperbarui 5 hari lalu".
 */
export function relativeUpdatedLabel(iso: string): string {
  const then = new Date(iso);
  if (Number.isNaN(then.getTime())) return "";
  const fmt = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Jakarta",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  });
  const toDayNumber = (d: Date): number => {
    const [y, m, day] = fmt.format(d).split("-").map(Number);
    return Date.UTC(y, m - 1, day);
  };
  const diffDays = Math.round(
    (toDayNumber(new Date()) - toDayNumber(then)) / 86_400_000
  );
  if (diffDays <= 0) return "Diperbarui hari ini";
  if (diffDays === 1) return "Diperbarui kemarin";
  return `Diperbarui ${diffDays} hari lalu`;
}

function isValidCoordinate(lat: number, lng: number): boolean {
  return (
    Number.isFinite(lat) &&
    Number.isFinite(lng) &&
    lat >= -90 &&
    lat <= 90 &&
    lng >= -180 &&
    lng <= 180
  );
}

/**
 * Mengekstrak koordinat { lat, lng } dari tautan Google Maps.
 * Mendukung pola:
 * - @lat,lng (contoh: /@-0.9145,100.3542,17z)
 * - q=lat,lng atau query=lat,lng atau ll=lat,lng
 * - !3d{lat} dan !4d{lng}
 */
export function parseGoogleMapsUrl(
  url: string | null | undefined
): { lat: number; lng: number } | null {
  if (!url) return null;
  const trimmed = url.trim();
  if (!trimmed) return null;

  let decoded = trimmed;
  try {
    decoded = decodeURIComponent(trimmed);
  } catch {
    decoded = trimmed;
  }

  // 1. Pola !3d{lat}!4d{lng} (paling akurat karena titik pin tempat)
  const bangMatch = decoded.match(/!3d(-?\d+(?:\.\d+)?)!4d(-?\d+(?:\.\d+)?)/);
  if (bangMatch) {
    const lat = Number(bangMatch[1]);
    const lng = Number(bangMatch[2]);
    if (isValidCoordinate(lat, lng)) {
      return { lat, lng };
    }
  }

  // 2. Pola @lat,lng
  const atMatch = decoded.match(/@(-?\d+(?:\.\d+)?),(-?\d+(?:\.\d+)?)/);
  if (atMatch) {
    const lat = Number(atMatch[1]);
    const lng = Number(atMatch[2]);
    if (isValidCoordinate(lat, lng)) {
      return { lat, lng };
    }
  }

  // 3. Pola q=lat,lng atau query=lat,lng atau ll=lat,lng
  const queryMatch = decoded.match(
    /[?&](?:q|query|ll)=(-?\d+(?:\.\d+)?)\s*,\s*(-?\d+(?:\.\d+)?)/
  );
  if (queryMatch) {
    const lat = Number(queryMatch[1]);
    const lng = Number(queryMatch[2]);
    if (isValidCoordinate(lat, lng)) {
      return { lat, lng };
    }
  }

  return null;
}

function isHttpUrl(raw: string | null | undefined): boolean {
  if (!raw) return false;
  try {
    const parsed = new URL(raw.trim());
    return parsed.protocol === "http:" || parsed.protocol === "https:";
  } catch {
    return false;
  }
}

/**
 * URL embed Google Maps iframe.
 * Aturan prioritas:
 * 1. Koordinat (latitude & longitude)
 * 2. google_maps_url (koordinat hasil parse atau query dari tautan)
 * 3. Alamat + ", Padang"
 */
export function kosMapEmbedUrl(
  kos: Pick<KosListing, "latitude" | "longitude" | "google_maps_url" | "address">
): string {
  if (
    typeof kos.latitude === "number" &&
    typeof kos.longitude === "number" &&
    isValidCoordinate(kos.latitude, kos.longitude)
  ) {
    return `https://www.google.com/maps?q=${kos.latitude},${kos.longitude}&output=embed`;
  }

  if (kos.google_maps_url?.trim()) {
    const parsed = parseGoogleMapsUrl(kos.google_maps_url);
    if (parsed) {
      return `https://www.google.com/maps?q=${parsed.lat},${parsed.lng}&output=embed`;
    }
    const placeMatch = kos.google_maps_url.match(/\/place\/([^/@?]+)/);
    if (placeMatch?.[1]) {
      const placeName = decodeURIComponent(placeMatch[1].replace(/\+/g, " "));
      return `https://www.google.com/maps?q=${encodeURIComponent(
        placeName
      )}&output=embed`;
    }
  }

  const fallbackQuery = `${kos.address.trim()}, Padang`;
  return `https://www.google.com/maps?q=${encodeURIComponent(
    fallbackQuery
  )}&output=embed`;
}

/**
 * URL untuk tombol "Buka di Google Maps".
 * Aturan prioritas:
 * 1. Koordinat -> https://www.google.com/maps/search/?api=1&query=lat,lng (selalu sama dengan titik pin peta)
 * 2. Tautan pemilik (google_maps_url) bila koordinat kosong
 * 3. Alamat + ", Padang" -> https://www.google.com/maps/search/?api=1&query=...
 */
export function kosMapOpenUrl(
  kos: Pick<KosListing, "latitude" | "longitude" | "google_maps_url" | "address">
): string {
  if (
    typeof kos.latitude === "number" &&
    typeof kos.longitude === "number" &&
    isValidCoordinate(kos.latitude, kos.longitude)
  ) {
    return `https://www.google.com/maps/search/?api=1&query=${kos.latitude},${kos.longitude}`;
  }

  if (isHttpUrl(kos.google_maps_url)) {
    return kos.google_maps_url!.trim();
  }

  const fallbackQuery = `${kos.address.trim()}, Padang`;
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
    fallbackQuery
  )}`;
}

/**
 * URL WhatsApp wa.me dengan pesan standar Info Kos Pasa Prelove.
 */
export function kosWhatsAppUrl(
  kos: Pick<KosListing, "title" | "price_monthly" | "whatsapp" | "slug">,
  customUrl?: string,
  opts?: { full?: boolean }
): string {
  const phone = normalizeWhatsapp(kos.whatsapp);
  const url = customUrl ?? `${SITE_URL}/kos/${kos.slug}`;
  const harga = formatRupiah(kos.price_monthly);
  const message = opts?.full
    ? `Halo, saya melihat kos ${kos.title} (${harga}/bulan) di Pasa Prelove. Kamarnya sedang penuh, apakah ada kamar yang akan kosong dalam waktu dekat atau bisa masuk daftar tunggu? ${url}`
    : `Halo, saya melihat kos ${kos.title} (${harga}/bulan) di Pasa Prelove, apakah masih tersedia? ${url}`;
  return `https://wa.me/${phone}?text=${encodeURIComponent(message)}`;
}

/**
 * Membuat slug unik dari title + 6 karakter acak alfanumerik.
 */
export function generateKosSlug(title: string): string {
  const base = slugify(title) || "kos";
  const chars = "abcdefghijklmnopqrstuvwxyz0123456789";
  let suffix = "";
  for (let i = 0; i < 6; i++) {
    suffix += chars[Math.floor(Math.random() * chars.length)];
  }
  return `${base}-${suffix}`;
}
