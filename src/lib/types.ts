import type { Kondisi, ListingStatus } from "./constants";

export type UserRole = "seller" | "admin" | "super_admin";

export interface Profile {
  id: string;
  nama: string;
  whatsapp: string;
  kecamatan: string;
  foto_url: string | null;
  peran: UserRole;
  role: UserRole;
  is_active: boolean;
  dibuat_pada: string;
}

export interface PublicProfile {
  id: string;
  nama: string;
  kecamatan: string;
  foto_url: string | null;
  dibuat_pada: string;
  avg_rating: number;
  rating_count: number;
}

export interface Category {
  id: string;
  nama: string;
  slug: string;
  ikon: string;
  urutan: number;
}

export interface KecamatanItem {
  id: string;
  nama: string;
  slug: string;
  urutan: number;
}

export interface ListingImage {
  id: string;
  listing_id: string;
  url: string;
  urutan: number;
}

export interface Listing {
  id: string;
  seller_id: string;
  category_id: string;
  slug: string;
  judul: string;
  deskripsi: string;
  harga: number;
  bisa_nego: boolean;
  kondisi: Kondisi;
  kecamatan: string;
  kelurahan?: string | null;
  status: ListingStatus;
  tayang_sampai: string;
  dibuat_pada: string;
  diperbarui_pada: string;
}

export interface ListingWithRelations extends Listing {
  category?: Category | null;
  images?: ListingImage[];
  seller?: PublicProfile | null;
  wa_click_count?: number;
}

export interface TransactionCode {
  id: string;
  listing_id: string;
  seller_id: string;
  code: string;
  used_by: string | null;
  used_at: string | null;
  created_at: string;
}

export interface Rating {
  id: string;
  listing_id: string;
  seller_id: string;
  rater_id: string;
  score: number;
  komentar: string | null;
  created_at: string;
}

export interface RatingWithDetails extends Rating {
  rater_nama?: string;
  seller_nama?: string;
  listing_judul?: string;
  listing_slug?: string;
}

export interface Report {
  id: string;
  listing_id: string;
  pelapor_nama: string;
  alasan: string;
  status: "baru" | "ditinjau" | "selesai";
  dibuat_pada: string;
}

export type DonationSource = "saweria" | "sociabuzz" | "qris" | "lainnya";
export type DonationStatus = "pending" | "verified" | "rejected";

export interface Donation {
  id: string;
  donor_name: string;
  amount: number;
  message: string | null;
  source: DonationSource;
  is_anonymous: boolean;
  status: DonationStatus;
  raw_payload?: Record<string, unknown> | null;
  verified_by?: string | null;
  verified_at?: string | null;
  created_at: string;
}

export interface LeaderboardEntry {
  rank: number;
  display_name: string;
  total_amount: number;
  latest_message: string | null;
  donation_count: number;
}

export type FeedbackCategory = "saran" | "bug" | "pertanyaan" | "lainnya";
export type FeedbackStatus = "baru" | "dibaca" | "selesai";

export interface FeedbackItem {
  id: string;
  sender_name: string;
  contact: string | null;
  category: FeedbackCategory;
  message: string;
  status: FeedbackStatus;
  created_at: string;
}

export interface AdminLog {
  id: string;
  actor: string;
  action: string;
  target_type: string;
  target_id: string | null;
  reason: string | null;
  created_at: string;
}
