export const KONDISI_OPTIONS = [
  "Baru",
  "Seperti Baru",
  "Bekas Baik",
  "Bekas Ada Minus",
] as const;

export type Kondisi = (typeof KONDISI_OPTIONS)[number];

export const LISTING_STATUS_OPTIONS = [
  "aktif",
  "terjual",
  "diturunkan",
  "kedaluwarsa",
] as const;

export type ListingStatus = (typeof LISTING_STATUS_OPTIONS)[number];

export const KECAMATAN_PADANG = [
  { nama: "Bungus Teluk Kabung", slug: "bungus-teluk-kabung", urutan: 1 },
  { nama: "Koto Tangah", slug: "koto-tangah", urutan: 2 },
  { nama: "Kuranji", slug: "kuranji", urutan: 3 },
  { nama: "Lubuk Begalung", slug: "lubuk-begalung", urutan: 4 },
  { nama: "Lubuk Kilangan", slug: "lubuk-kilangan", urutan: 5 },
  { nama: "Nanggalo", slug: "nanggalo", urutan: 6 },
  { nama: "Padang Barat", slug: "padang-barat", urutan: 7 },
  { nama: "Padang Selatan", slug: "padang-selatan", urutan: 8 },
  { nama: "Padang Timur", slug: "padang-timur", urutan: 9 },
  { nama: "Padang Utara", slug: "padang-utara", urutan: 10 },
  { nama: "Pauh", slug: "pauh", urutan: 11 },
] as const;

/**
 * Kelurahan resmi Kota Padang per kecamatan, 104 kelurahan di 11 kecamatan.
 * Sumber, daftar kecamatan dan kelurahan di Kota Padang, Wikipedia bahasa
 * Indonesia, merujuk Permendagri 137 Tahun 2017 dan perubahannya 72 Tahun 2019.
 * Dua nama kawasan populer ditambahkan karena begitulah orang Padang menyebut
 * daerahnya, Tunggul Hitam di Koto Tangah, bagian dari Dadok Tunggul Hitam,
 * dan Siteba di Nanggalo, kawasan di Kelurahan Surau Gadang.
 */
export const KELURAHAN_PADANG: Record<string, readonly string[]> = {
  "Bungus Teluk Kabung": [
    "Bungus Barat",
    "Bungus Selatan",
    "Bungus Timur",
    "Teluk Kabung Selatan",
    "Teluk Kabung Tengah",
    "Teluk Kabung Utara",
  ],
  "Koto Tangah": [
    "Air Pacah",
    "Balai Gadang",
    "Batang Kabung Ganting",
    "Batipuh Panjang",
    "Bungo Pasang",
    "Dadok Tunggul Hitam",
    "Koto Panjang Ikua Koto",
    "Koto Pulai",
    "Lubuk Buaya",
    "Lubuk Minturun",
    "Padang Sarai",
    "Parupuk Tabing",
    "Pasir Nan Tigo",
    "Tunggul Hitam",
  ],
  Kuranji: [
    "Ampang",
    "Anduring",
    "Gunung Sarik",
    "Kalumbuk",
    "Korong Gadang",
    "Kuranji",
    "Lubuk Lintah",
    "Pasar Ambacang",
    "Sungai Sapih",
  ],
  "Lubuk Begalung": [
    "Banuaran Nan XX",
    "Batung Taba Nan XX",
    "Cengkeh Nan XX",
    "Gates Nan XX",
    "Gurun Laweh Nan XX",
    "Kampung Baru Nan XX",
    "Kampung Jua Nan XX",
    "Koto Baru Nan XX",
    "Lubuk Begalung Nan XX",
    "Pagambiran Ampalu Nan XX",
    "Pampangan Nan XX",
    "Parak Laweh Pulau Air Nan XX",
    "Tanjung Saba Pitameh Nan XX",
    "Tanah Sirah Piai Nan XX",
    "Tanjung Aur Nan XX",
  ],
  "Lubuk Kilangan": [
    "Bandar Buat",
    "Batu Gadang",
    "Beringin",
    "Indarung",
    "Koto Lalang",
    "Padang Besi",
    "Tarantang",
  ],
  Nanggalo: [
    "Gurun Laweh",
    "Kampung Lapai",
    "Kampung Olo",
    "Kurao Pagang",
    "Siteba",
    "Surau Gadang",
    "Tabing Banda Gadang",
  ],
  "Padang Barat": [
    "Belakang Tangsi",
    "Berok Nipah",
    "Flamboyan Baru",
    "Kampung Jao",
    "Kampung Pondok",
    "Olo",
    "Padang Pasir",
    "Purus",
    "Rimbo Kaluang",
    "Ujung Gurun",
  ],
  "Padang Selatan": [
    "Air Manis",
    "Alang Laweh",
    "Batang Arau",
    "Belakang Pondok",
    "Bukit Gado-Gado",
    "Mato Aie",
    "Pasa Gadang",
    "Ranah Parak Rumbio",
    "Rawang",
    "Seberang Padang",
    "Seberang Palinggam",
    "Teluk Bayur",
  ],
  "Padang Timur": [
    "Andalas",
    "Ganting Parak Gadang",
    "Jati",
    "Jati Baru",
    "Kubu Dalam Parak Karakah",
    "Kubu Marapalam",
    "Parak Gadang Timur",
    "Sawahan",
    "Sawahan Timur",
    "Simpang Haru",
  ],
  "Padang Utara": [
    "Air Tawar Barat",
    "Air Tawar Timur",
    "Alai Parak Kopi",
    "Gunung Pangilun",
    "Lolong Belanti",
    "Ulak Karang Selatan",
    "Ulak Karang Utara",
  ],
  Pauh: [
    "Binuang Kampuang Dalam",
    "Cupak Tangah",
    "Kapalo Koto",
    "Koto Luar",
    "Lambung Bukit",
    "Limau Manis",
    "Limau Manis Selatan",
    "Piai Tangah",
    "Pisang",
  ],
};

export function getKelurahanByKecamatan(kecamatan: string): readonly string[] {
  return KELURAHAN_PADANG[kecamatan] ?? [];
}

export function isValidKelurahan(kecamatan: string, kelurahan: string): boolean {
  return getKelurahanByKecamatan(kecamatan).includes(kelurahan);
}

export const DEFAULT_CATEGORIES = [
  { nama: "Elektronik", slug: "elektronik", ikon: "bi-laptop", urutan: 1 },
  { nama: "Fashion", slug: "fashion", ikon: "bi-bag", urutan: 2 },
  { nama: "Kendaraan", slug: "kendaraan", ikon: "bi-bicycle", urutan: 3 },
  {
    nama: "Furnitur dan Rumah Tangga",
    slug: "furnitur-dan-rumah-tangga",
    ikon: "bi-house-door",
    urutan: 4,
  },
  {
    nama: "Hobi dan Olahraga",
    slug: "hobi-dan-olahraga",
    ikon: "bi-controller",
    urutan: 5,
  },
  { nama: "Anak dan Bayi", slug: "anak-dan-bayi", ikon: "bi-balloon", urutan: 6 },
  {
    nama: "Kesehatan dan Kecantikan",
    slug: "kesehatan-dan-kecantikan",
    ikon: "bi-heart-pulse",
    urutan: 7,
  },
  { nama: "Lainnya", slug: "lainnya", ikon: "bi-box-seam", urutan: 8 },
] as const;

export const MOBILE_CATEGORY_LABELS: Record<string, string> = {
  elektronik: "Elektronik",
  fashion: "Fashion",
  kendaraan: "Kendaraan",
  "furnitur-dan-rumah-tangga": "Furnitur",
  "hobi-dan-olahraga": "Hobi",
  "anak-dan-bayi": "Anak",
  "kesehatan-dan-kecantikan": "Kesehatan",
  lainnya: "Lainnya",
};

export function getMobileCategoryLabel(slug: string, fallbackNama: string): string {
  return MOBILE_CATEGORY_LABELS[slug] ?? fallbackNama.split(" ")[0] ?? fallbackNama;
}

export const MAX_LISTING_IMAGES = 8;
export const TARGET_IMAGE_MAX_BYTES = 300 * 1024; // 300 KB
export const LISTING_ACTIVE_DAYS = 30;
export const WELCOME_STORAGE_KEY = "pasa-welcome-seen";

export const SITE_URL =
  process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/$/, "") || "https://pasaprelove.my.id";

export const SAWERIA_USERNAME = "alfinfebrian";
export const SOCIABUZZ_USERNAME = "apinbian"; // Ubah username Sociabuzz di sini kapan saja

export const SUPPORT_LINKS = {
  saweria: `https://saweria.co/${SAWERIA_USERNAME}`,
  sociabuzz: `https://sociabuzz.com/${SOCIABUZZ_USERNAME}`,
  qrisImage: "/qris.png",
} as const;

const idIntegerFormatter = new Intl.NumberFormat("id-ID", {
  maximumFractionDigits: 0,
});

const idDecimalFormatter = new Intl.NumberFormat("id-ID", {
  minimumFractionDigits: 1,
  maximumFractionDigits: 1,
});

/**
 * Memformat angka ke Rupiah Indonesia tanpa spasi pemisah,
 * contoh: formatRupiah(1000000) -> "Rp1.000.000"
 */
export function formatRupiah(nominal: number): string {
  const safe = Number.isFinite(nominal) ? Math.round(nominal) : 0;
  if (safe < 0) {
    return `-Rp${idIntegerFormatter.format(Math.abs(safe))}`;
  }
  return `Rp${idIntegerFormatter.format(safe)}`;
}

/**
 * Mengambil digit angka murni dari string input harga.
 */
export function extractPureDigits(raw: string): string {
  const digits = raw.replace(/\D/g, "");
  if (!digits) return "";
  // Hilangkan nol di depan kecuali nilainya memang "0"
  return digits.replace(/^0+(?=\d)/, "");
}

/**
 * Memformat string angka murni menjadi tampilan ribuan Indonesia (1.000.000).
 */
export function formatRibuanId(pureDigits: string): string {
  const clean = extractPureDigits(pureDigits);
  if (!clean) return "";
  const numeric = Number(clean);
  if (!Number.isSafeInteger(numeric)) return clean;
  return idIntegerFormatter.format(numeric);
}

export function formatRatingScore(score: number): string {
  if (!Number.isFinite(score) || score <= 0) return "0,0";
  return idDecimalFormatter.format(score);
}

export function isAdminRole(role?: string | null): boolean {
  return role === "admin" || role === "super_admin";
}

export function normalizeWhatsapp(input: string): string {
  const digits = input.replace(/\D/g, "");
  if (digits.startsWith("0")) {
    return `62${digits.slice(1)}`;
  }
  if (digits.startsWith("8")) {
    return `62${digits}`;
  }
  return digits;
}

export function isValidWhatsapp(value: string): boolean {
  return /^62[0-9]{8,14}$/.test(value);
}

export function slugify(text: string): string {
  return text
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9\s-]/g, "")
    .trim()
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .slice(0, 64);
}

export function generateListingSlug(judul: string, kecamatan: string): string {
  const base = slugify(`${judul} ${kecamatan}`) || "barang";
  const suffix = Math.random().toString(36).slice(2, 7);
  return `${base}-${suffix}`;
}

export function getEffectiveStatus(
  status: ListingStatus,
  tayangSampai: string
): ListingStatus {
  if (status === "aktif" && new Date(tayangSampai).getTime() <= Date.now()) {
    return "kedaluwarsa";
  }
  return status;
}

export function getRemainingDays(tayangSampai: string): number {
  const diff = new Date(tayangSampai).getTime() - Date.now();
  return Math.max(0, Math.ceil(diff / (1000 * 60 * 60 * 24)));
}

export function buildWhatsappMessage(params: {
  judul: string;
  harga: number;
  listingUrl: string;
}): string {
  return `Halo Kak, saya tertarik dengan barang "${params.judul}" seharga ${formatRupiah(
    params.harga
  )} di Pasa Prelove. Apakah masih tersedia?\n\nTautan: ${params.listingUrl}`;
}

export function formatTanggalId(isoDate: string): string {
  return new Intl.DateTimeFormat("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(new Date(isoDate));
}

/** Nomor WhatsApp Business CS Pasa Prelove, format internasional tanpa tanda tambah. */
export const PASA_WHATSAPP_NUMBER = "6285121993627";
