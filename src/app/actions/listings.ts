"use server";

import { revalidatePath, revalidateTag } from "next/cache";
import { CACHE_TAGS } from "@/lib/queries";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import {
  KECAMATAN_PADANG,
  KONDISI_OPTIONS,
  LISTING_ACTIVE_DAYS,
  MAX_LISTING_IMAGES,
  generateListingSlug,
  isValidKelurahan,
  type Kondisi,
} from "@/lib/constants";

export interface ListingMutationInput {
  judul: string;
  category_id: string;
  harga: number;
  bisa_nego: boolean;
  kondisi: Kondisi;
  kecamatan: string;
  kelurahan?: string | null;
  deskripsi: string;
  imageUrls: string[];
}

export interface ListingActionResult {
  ok: boolean;
  error?: string;
  listingId?: string;
  slug?: string;
  transactionCode?: string;
}

/**
 * Mendeteksi galat kolom kelurahan yang belum ada (migrasi 014 belum
 * diterapkan), supaya simpan barang tetap jalan sebelum migrasi masuk.
 */
function isMissingKelurahanColumn(
  error: { message?: string; code?: string } | null
): boolean {
  if (!error) return false;
  const msg = error.message ?? "";
  return msg.includes("kelurahan");
}

function validateListingInput(input: ListingMutationInput): string | null {
  if (!input.judul || input.judul.trim().length < 3) {
    return "Judul barang minimal 3 karakter.";
  }
  if (!input.category_id) {
    return "Kategori wajib dipilih.";
  }
  if (!Number.isFinite(input.harga) || input.harga < 0) {
    return "Harga dalam Rupiah tidak valid.";
  }
  if (!KONDISI_OPTIONS.includes(input.kondisi)) {
    return "Kondisi barang tidak valid.";
  }
  if (!KECAMATAN_PADANG.some((k) => k.nama === input.kecamatan)) {
    return "Kecamatan wajib dipilih dari 11 kecamatan Kota Padang.";
  }
  const rawKelurahan = (input.kelurahan ?? "").trim();
  if (rawKelurahan && !isValidKelurahan(input.kecamatan, rawKelurahan)) {
    return "Kelurahan harus termasuk kecamatan yang dipilih.";
  }
  if (!input.deskripsi || input.deskripsi.trim().length < 5) {
    return "Deskripsi barang minimal 5 karakter.";
  }
  if (input.imageUrls.length === 0) {
    return "Unggah minimal 1 foto barang.";
  }
  if (input.imageUrls.length > MAX_LISTING_IMAGES) {
    return `Maksimal ${MAX_LISTING_IMAGES} foto per listing.`;
  }
  return null;
}

export async function createListingAction(
  input: ListingMutationInput
): Promise<ListingActionResult> {
  if (!isSupabaseConfigured()) {
    return { ok: false, error: "Supabase belum dikonfigurasi." };
  }

  const validationError = validateListingInput(input);
  if (validationError) {
    return { ok: false, error: validationError };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { ok: false, error: "Anda harus masuk terlebih dahulu." };
  }

  const { data: callerProfile } = await supabase
    .from("profiles")
    .select("role, peran")
    .eq("id", user.id)
    .single();

  const callerRole = callerProfile?.role ?? callerProfile?.peran;
  if (callerRole === "admin" || callerRole === "super_admin") {
    return {
      ok: false,
      error:
        "Akun admin khusus mengelola platform. Gunakan akun penjual terpisah untuk memposting barang.",
    };
  }

  const slug = generateListingSlug(input.judul.trim(), input.kecamatan);
  const tayangSampai = new Date(
    Date.now() + LISTING_ACTIVE_DAYS * 24 * 60 * 60 * 1000
  ).toISOString();

  const basePayload = {
    seller_id: user.id,
    category_id: input.category_id,
    slug,
    judul: input.judul.trim(),
    deskripsi: input.deskripsi.trim(),
    harga: Math.round(input.harga),
    bisa_nego: Boolean(input.bisa_nego),
    kondisi: input.kondisi,
    kecamatan: input.kecamatan,
    kelurahan: (input.kelurahan ?? "").trim() || null,
    status: "aktif",
    tayang_sampai: tayangSampai,
  };

  let { data: created, error: createError } = await supabase
    .from("listings")
    .insert(basePayload)
    .select("id, slug")
    .single();

  if (createError && isMissingKelurahanColumn(createError)) {
    // Kolom kelurahan belum dimigrasi (014), simpan tanpa kelurahan dulu.
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const { kelurahan: _kelurahan, ...payloadTanpaKelurahan } = basePayload;
    const retry = await supabase
      .from("listings")
      .insert(payloadTanpaKelurahan)
      .select("id, slug")
      .single();
    created = retry.data;
    createError = retry.error;
  }

  if (createError || !created) {
    return {
      ok: false,
      error: createError?.message ?? "Gagal menyimpan listing.",
    };
  }

  const imageRows = input.imageUrls.map((url, idx) => ({
    listing_id: created.id,
    url,
    urutan: idx,
  }));

  const { error: imagesError } = await supabase
    .from("listing_images")
    .insert(imageRows);

  if (imagesError) {
    // Gulung balik jika gagal menyimpan gambar
    await supabase.from("listings").delete().eq("id", created.id);
    return { ok: false, error: `Gagal menyimpan foto: ${imagesError.message}` };
  }

  revalidateTag(CACHE_TAGS.listings);
  revalidatePath("/");
  revalidatePath("/jelajah");
  revalidatePath("/dashboard");
  revalidatePath(`/penjual/${user.id}`);

  return { ok: true, listingId: created.id, slug: created.slug };
}

export async function updateListingAction(
  listingId: string,
  input: ListingMutationInput
): Promise<ListingActionResult> {
  if (!isSupabaseConfigured()) {
    return { ok: false, error: "Supabase belum dikonfigurasi." };
  }

  const validationError = validateListingInput(input);
  if (validationError) {
    return { ok: false, error: validationError };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { ok: false, error: "Anda harus masuk terlebih dahulu." };
  }

  const { data: callerProfile } = await supabase
    .from("profiles")
    .select("role, peran")
    .eq("id", user.id)
    .single();

  const callerRole = callerProfile?.role ?? callerProfile?.peran;
  if (callerRole === "admin" || callerRole === "super_admin") {
    return {
      ok: false,
      error:
        "Akun admin khusus mengelola platform. Gunakan akun penjual terpisah untuk memposting barang.",
    };
  }

  const baseUpdate = {
    category_id: input.category_id,
    judul: input.judul.trim(),
    deskripsi: input.deskripsi.trim(),
    harga: Math.round(input.harga),
    bisa_nego: Boolean(input.bisa_nego),
    kondisi: input.kondisi,
    kecamatan: input.kecamatan,
    kelurahan: (input.kelurahan ?? "").trim() || null,
  };

  let { data: updated, error: updateError } = await supabase
    .from("listings")
    .update(baseUpdate)
    .eq("id", listingId)
    .eq("seller_id", user.id)
    .select("id, slug")
    .single();

  if (updateError && isMissingKelurahanColumn(updateError)) {
    // Kolom kelurahan belum dimigrasi (014), simpan tanpa kelurahan dulu
    // supaya barang lama tetap bisa diubah.
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const { kelurahan: _kelurahan, ...updateTanpaKelurahan } = baseUpdate;
    const retry = await supabase
      .from("listings")
      .update(updateTanpaKelurahan)
      .eq("id", listingId)
      .eq("seller_id", user.id)
      .select("id, slug")
      .single();
    updated = retry.data;
    updateError = retry.error;
  }

  if (updateError || !updated) {
    return {
      ok: false,
      error:
        updateError?.message ??
        "Gagal memperbarui listing. Pastikan Anda pemilik barang ini.",
    };
  }

  // Ganti daftar foto secara bersih sesuai urutan baru
  await supabase.from("listing_images").delete().eq("listing_id", listingId);

  const imageRows = input.imageUrls.map((url, idx) => ({
    listing_id: listingId,
    url,
    urutan: idx,
  }));

  const { error: imgErr } = await supabase
    .from("listing_images")
    .insert(imageRows);

  if (imgErr) {
    return { ok: false, error: `Gagal memperbarui foto: ${imgErr.message}` };
  }

  revalidateTag(CACHE_TAGS.listings);
  revalidatePath("/");
  revalidatePath("/jelajah");
  revalidatePath("/dashboard");
  revalidatePath(`/barang/${updated.slug}`);
  revalidatePath(`/penjual/${user.id}`);

  return { ok: true, listingId: updated.id, slug: updated.slug };
}

export async function markListingSoldAction(
  listingId: string
): Promise<ListingActionResult> {
  if (!isSupabaseConfigured()) {
    return { ok: false, error: "Supabase belum dikonfigurasi." };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { ok: false, error: "Anda harus masuk terlebih dahulu." };
  }

  const { data: callerProfile } = await supabase
    .from("profiles")
    .select("role, peran")
    .eq("id", user.id)
    .single();

  const callerRole = callerProfile?.role ?? callerProfile?.peran;
  if (callerRole === "admin" || callerRole === "super_admin") {
    return {
      ok: false,
      error:
        "Akun admin khusus mengelola platform. Gunakan akun penjual terpisah untuk memposting barang.",
    };
  }

  const { data, error } = await supabase.rpc("mark_listing_sold_with_code", {
    p_listing_id: listingId,
  });

  if (error || !data) {
    return {
      ok: false,
      error: error?.message ?? "Gagal menandai barang sebagai terjual.",
    };
  }

  const row = Array.isArray(data) ? data[0] : data;
  const slug = row?.slug as string | undefined;
  const code = row?.code as string | undefined;

  revalidateTag(CACHE_TAGS.listings);
  revalidatePath("/");
  revalidatePath("/jelajah");
  revalidatePath("/dashboard");
  if (slug) revalidatePath(`/barang/${slug}`);
  revalidatePath(`/penjual/${user.id}`);

  return {
    ok: true,
    listingId,
    slug,
    transactionCode: code,
  };
}

export async function renewListingAction(
  listingId: string
): Promise<ListingActionResult> {
  if (!isSupabaseConfigured()) {
    return { ok: false, error: "Supabase belum dikonfigurasi." };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { ok: false, error: "Anda harus masuk terlebih dahulu." };
  }

  const { data: callerProfile } = await supabase
    .from("profiles")
    .select("role, peran")
    .eq("id", user.id)
    .single();

  const callerRole = callerProfile?.role ?? callerProfile?.peran;
  if (callerRole === "admin" || callerRole === "super_admin") {
    return {
      ok: false,
      error:
        "Akun admin khusus mengelola platform. Gunakan akun penjual terpisah untuk memposting barang.",
    };
  }

  const tayangSampaiBaru = new Date(
    Date.now() + LISTING_ACTIVE_DAYS * 24 * 60 * 60 * 1000
  ).toISOString();

  const { data, error } = await supabase
    .from("listings")
    .update({
      status: "aktif",
      tayang_sampai: tayangSampaiBaru,
    })
    .eq("id", listingId)
    .eq("seller_id", user.id)
    .neq("status", "diturunkan")
    .select("id, slug")
    .single();

  if (error || !data) {
    return {
      ok: false,
      error: error?.message ?? "Gagal memperbarui masa tayang listing.",
    };
  }

  revalidateTag(CACHE_TAGS.listings);
  revalidatePath("/");
  revalidatePath("/jelajah");
  revalidatePath("/dashboard");
  revalidatePath(`/barang/${data.slug}`);
  revalidatePath(`/penjual/${user.id}`);

  return { ok: true, listingId: data.id, slug: data.slug };
}

function extractStoragePath(publicUrl: string): string | null {
  const marker = "/storage/v1/object/public/listing-images/";
  const idx = publicUrl.indexOf(marker);
  if (idx === -1) return null;
  return decodeURIComponent(publicUrl.slice(idx + marker.length));
}

export async function deleteListingAction(
  listingId: string
): Promise<ListingActionResult> {
  if (!isSupabaseConfigured()) {
    return { ok: false, error: "Supabase belum dikonfigurasi." };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { ok: false, error: "Anda harus masuk terlebih dahulu." };
  }

  const { data: callerProfile } = await supabase
    .from("profiles")
    .select("role, peran")
    .eq("id", user.id)
    .single();

  const callerRole = callerProfile?.role ?? callerProfile?.peran;
  if (callerRole === "admin" || callerRole === "super_admin") {
    return {
      ok: false,
      error:
        "Akun admin khusus mengelola platform. Gunakan akun penjual terpisah untuk memposting barang.",
    };
  }

  // Ambil daftar foto terlebih dahulu untuk membersihkan Storage
  const { data: images } = await supabase
    .from("listing_images")
    .select("url")
    .eq("listing_id", listingId);

  const { data: deleted, error } = await supabase
    .from("listings")
    .delete()
    .eq("id", listingId)
    .eq("seller_id", user.id)
    .select("id, slug")
    .single();

  if (error || !deleted) {
    return {
      ok: false,
      error: error?.message ?? "Gagal menghapus listing.",
    };
  }

  if (images && images.length > 0) {
    const paths = images
      .map((img) => extractStoragePath(img.url))
      .filter((p): p is string => Boolean(p && p.startsWith(`${user.id}/`)));

    if (paths.length > 0) {
      await supabase.storage.from("listing-images").remove(paths);
    }
  }

  revalidateTag(CACHE_TAGS.listings);
  revalidatePath("/");
  revalidatePath("/jelajah");
  revalidatePath("/dashboard");
  revalidatePath(`/penjual/${user.id}`);

  return { ok: true, listingId: deleted.id };
}
