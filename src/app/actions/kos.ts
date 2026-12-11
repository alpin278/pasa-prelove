"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { requireAdmin } from "@/lib/auth";
import { resolveAdminActor, writeAdminLog } from "@/lib/adminLogs";
import {
  KECAMATAN_PADANG,
  isValidWhatsapp,
  normalizeWhatsapp,
} from "@/lib/constants";
import {
  KOS_CAMPUS_VALUES,
  KOS_FACILITY_MAP,
  MAX_KOS_PHOTOS,
  generateKosSlug,
  parseGoogleMapsUrl,
  type KosBathroom,
  type KosElectricity,
  type KosStatus,
  type KosType,
} from "@/lib/kos";

export interface KosMutationInput {
  title: string;
  description: string;
  price_monthly: number;
  kos_type: KosType;
  address: string;
  kecamatan: string;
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
}

export interface KosActionResult {
  ok: boolean;
  error?: string;
  kosId?: string;
  slug?: string;
}

function extractKosStoragePath(pathOrUrl: string): string | null {
  const trimmed = pathOrUrl.trim();
  if (!trimmed) return null;
  const marker = "/storage/v1/object/public/listing-images/";
  const idx = trimmed.indexOf(marker);
  if (idx !== -1) {
    return decodeURIComponent(trimmed.slice(idx + marker.length));
  }
  if (!trimmed.startsWith("http://") && !trimmed.startsWith("https://")) {
    return trimmed.replace(/^\/+/, "");
  }
  return null;
}

function validateKosInput(input: KosMutationInput): {
  error: string | null;
  normalizedWhatsapp: string;
  cleanFacilities: string[];
  resolvedLat: number | null;
  resolvedLng: number | null;
  cleanMapsUrl: string | null;
  cleanCampus: string;
} {
  const normalizedWhatsapp = normalizeWhatsapp(input.whatsapp ?? "");
  const cleanFacilities = Array.from(
    new Set(
      (input.facilities ?? []).filter((f) => Boolean(KOS_FACILITY_MAP[f]))
    )
  );
  const cleanMapsUrl = input.google_maps_url?.trim() || null;

  let resolvedLat =
    typeof input.latitude === "number" && Number.isFinite(input.latitude)
      ? input.latitude
      : null;
  let resolvedLng =
    typeof input.longitude === "number" && Number.isFinite(input.longitude)
      ? input.longitude
      : null;

  if ((resolvedLat === null || resolvedLng === null) && cleanMapsUrl) {
    const parsed = parseGoogleMapsUrl(cleanMapsUrl);
    if (parsed) {
      resolvedLat = parsed.lat;
      resolvedLng = parsed.lng;
    }
  }

  const cleanCampus = KOS_CAMPUS_VALUES.includes(input.nearest_campus)
    ? input.nearest_campus
    : "lainnya";

  if (!input.title || input.title.trim().length < 3) {
    return {
      error: "Judul kos wajib diisi (minimal 3 karakter).",
      normalizedWhatsapp,
      cleanFacilities,
      resolvedLat,
      resolvedLng,
      cleanMapsUrl,
      cleanCampus,
    };
  }

  if (!Number.isFinite(input.price_monthly) || input.price_monthly <= 0) {
    return {
      error: "Harga sewa per bulan harus lebih dari 0.",
      normalizedWhatsapp,
      cleanFacilities,
      resolvedLat,
      resolvedLng,
      cleanMapsUrl,
      cleanCampus,
    };
  }

  if (!["putra", "putri", "campur"].includes(input.kos_type)) {
    return {
      error: "Tipe kos tidak valid.",
      normalizedWhatsapp,
      cleanFacilities,
      resolvedLat,
      resolvedLng,
      cleanMapsUrl,
      cleanCampus,
    };
  }

  if (!input.address || input.address.trim().length < 5) {
    return {
      error: "Alamat lengkap kos wajib diisi (minimal 5 karakter).",
      normalizedWhatsapp,
      cleanFacilities,
      resolvedLat,
      resolvedLng,
      cleanMapsUrl,
      cleanCampus,
    };
  }

  if (!KECAMATAN_PADANG.some((k) => k.nama === input.kecamatan)) {
    return {
      error: "Kecamatan wajib dipilih dari 11 kecamatan Kota Padang.",
      normalizedWhatsapp,
      cleanFacilities,
      resolvedLat,
      resolvedLng,
      cleanMapsUrl,
      cleanCampus,
    };
  }

  if (!isValidWhatsapp(normalizedWhatsapp)) {
    return {
      error:
        "Nomor WhatsApp wajib diisi dan valid (contoh: 081234567890 atau 6281234567890).",
      normalizedWhatsapp,
      cleanFacilities,
      resolvedLat,
      resolvedLng,
      cleanMapsUrl,
      cleanCampus,
    };
  }

  if (!Array.isArray(input.photos) || input.photos.length === 0) {
    return {
      error: "Unggah minimal 1 foto kos.",
      normalizedWhatsapp,
      cleanFacilities,
      resolvedLat,
      resolvedLng,
      cleanMapsUrl,
      cleanCampus,
    };
  }

  if (input.photos.length > MAX_KOS_PHOTOS) {
    return {
      error: `Maksimal ${MAX_KOS_PHOTOS} foto per kos.`,
      normalizedWhatsapp,
      cleanFacilities,
      resolvedLat,
      resolvedLng,
      cleanMapsUrl,
      cleanCampus,
    };
  }

  return {
    error: null,
    normalizedWhatsapp,
    cleanFacilities,
    resolvedLat,
    resolvedLng,
    cleanMapsUrl,
    cleanCampus,
  };
}

function revalidateKosRoutes(slug?: string | null) {
  revalidatePath("/");
  revalidatePath("/kos");
  if (slug) {
    revalidatePath(`/kos/${slug}`);
  }
  revalidatePath("/dashboard/kos");
  revalidatePath("/admin");
  revalidatePath("/sitemap.xml");
}

export async function createKosAction(
  input: KosMutationInput
): Promise<KosActionResult> {
  if (!isSupabaseConfigured()) {
    return { ok: false, error: "Supabase belum dikonfigurasi." };
  }

  const check = validateKosInput(input);
  if (check.error) {
    return { ok: false, error: check.error };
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
        "Akun admin khusus mengelola platform. Gunakan akun pengguna terpisah untuk memasang info kos.",
    };
  }

  const slug = generateKosSlug(input.title.trim());

  const { data: created, error: createError } = await supabase
    .from("kos_listings")
    .insert({
      owner_id: user.id,
      slug,
      title: input.title.trim(),
      description: (input.description ?? "").trim(),
      price_monthly: Math.round(input.price_monthly),
      kos_type: input.kos_type,
      address: input.address.trim(),
      kecamatan: input.kecamatan,
      nearest_campus: check.cleanCampus,
      latitude: check.resolvedLat,
      longitude: check.resolvedLng,
      google_maps_url: check.cleanMapsUrl,
      facilities: check.cleanFacilities,
      bathroom: input.bathroom === "dalam" ? "dalam" : "luar",
      electricity: input.electricity === "token" ? "token" : "termasuk",
      rules: (input.rules ?? "").trim(),
      whatsapp: check.normalizedWhatsapp,
      photos: input.photos.map((p) => p.trim()).filter(Boolean),
      status: "tersedia",
    })
    .select("id, slug")
    .single();

  if (createError || !created) {
    return {
      ok: false,
      error: createError?.message ?? "Gagal menyimpan data kos.",
    };
  }

  revalidateKosRoutes(created.slug);
  return { ok: true, kosId: created.id, slug: created.slug };
}

export async function updateKosAction(
  kosId: string,
  input: KosMutationInput
): Promise<KosActionResult> {
  if (!isSupabaseConfigured()) {
    return { ok: false, error: "Supabase belum dikonfigurasi." };
  }

  const check = validateKosInput(input);
  if (check.error) {
    return { ok: false, error: check.error };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { ok: false, error: "Anda harus masuk terlebih dahulu." };
  }

  const { data: existing } = await supabase
    .from("kos_listings")
    .select("id, owner_id, slug, status")
    .eq("id", kosId)
    .single();

  if (!existing || existing.owner_id !== user.id) {
    return { ok: false, error: "Data kos tidak ditemukan atau bukan milik Anda." };
  }

  if (existing.status === "diturunkan") {
    return {
      ok: false,
      error: "Kos yang diturunkan admin tidak dapat diubah sampai dipulihkan.",
    };
  }

  const { error: updateError } = await supabase
    .from("kos_listings")
    .update({
      title: input.title.trim(),
      description: (input.description ?? "").trim(),
      price_monthly: Math.round(input.price_monthly),
      kos_type: input.kos_type,
      address: input.address.trim(),
      kecamatan: input.kecamatan,
      nearest_campus: check.cleanCampus,
      latitude: check.resolvedLat,
      longitude: check.resolvedLng,
      google_maps_url: check.cleanMapsUrl,
      facilities: check.cleanFacilities,
      bathroom: input.bathroom === "dalam" ? "dalam" : "luar",
      electricity: input.electricity === "token" ? "token" : "termasuk",
      rules: (input.rules ?? "").trim(),
      whatsapp: check.normalizedWhatsapp,
      photos: input.photos.map((p) => p.trim()).filter(Boolean),
    })
    .eq("id", kosId)
    .eq("owner_id", user.id);

  if (updateError) {
    return { ok: false, error: updateError.message };
  }

  revalidateKosRoutes(existing.slug);
  return { ok: true, kosId, slug: existing.slug };
}

export async function setKosStatusAction(
  kosId: string,
  nextStatus: Extract<KosStatus, "tersedia" | "penuh">
): Promise<KosActionResult> {
  if (!isSupabaseConfigured()) {
    return { ok: false, error: "Supabase belum dikonfigurasi." };
  }

  if (nextStatus !== "tersedia" && nextStatus !== "penuh") {
    return { ok: false, error: "Status kos tidak valid." };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { ok: false, error: "Anda harus masuk terlebih dahulu." };
  }

  const { data: existing } = await supabase
    .from("kos_listings")
    .select("id, owner_id, slug, status")
    .eq("id", kosId)
    .single();

  if (!existing || existing.owner_id !== user.id) {
    return { ok: false, error: "Data kos tidak ditemukan atau bukan milik Anda." };
  }

  if (existing.status === "diturunkan") {
    return {
      ok: false,
      error: "Kos yang diturunkan admin tidak dapat diubah statusnya.",
    };
  }

  const { error } = await supabase
    .from("kos_listings")
    .update({ status: nextStatus })
    .eq("id", kosId)
    .eq("owner_id", user.id);

  if (error) {
    return { ok: false, error: error.message };
  }

  revalidateKosRoutes(existing.slug);
  return { ok: true, kosId, slug: existing.slug };
}

export async function deleteKosAction(kosId: string): Promise<KosActionResult> {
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

  const { data: existing } = await supabase
    .from("kos_listings")
    .select("id, owner_id, slug, photos")
    .eq("id", kosId)
    .single();

  if (!existing || existing.owner_id !== user.id) {
    return { ok: false, error: "Data kos tidak ditemukan atau bukan milik Anda." };
  }

  const { error } = await supabase
    .from("kos_listings")
    .delete()
    .eq("id", kosId)
    .eq("owner_id", user.id);

  if (error) {
    return { ok: false, error: error.message };
  }

  const photoPaths = (Array.isArray(existing.photos) ? existing.photos : [])
    .map((p) => extractKosStoragePath(String(p)))
    .filter((p): p is string => Boolean(p));

  if (photoPaths.length > 0) {
    await supabase.storage.from("listing-images").remove(photoPaths);
  }

  revalidateKosRoutes(existing.slug);
  return { ok: true, kosId };
}

export async function reportKosAction(input: {
  kosId: string;
  pelaporNama: string;
  alasan: string;
}): Promise<KosActionResult> {
  if (!isSupabaseConfigured()) {
    return { ok: false, error: "Supabase belum dikonfigurasi." };
  }

  const pelaporNama = (input.pelaporNama ?? "").trim().slice(0, 80);
  const alasan = (input.alasan ?? "").trim().slice(0, 500);

  if (pelaporNama.length < 2) {
    return { ok: false, error: "Nama pelapor minimal 2 karakter." };
  }
  if (alasan.length < 5) {
    return { ok: false, error: "Alasan laporan minimal 5 karakter." };
  }

  const supabase = await createClient();
  const { error } = await supabase.from("kos_reports").insert({
    kos_id: input.kosId,
    pelapor_nama: pelaporNama,
    alasan,
    status: "baru",
  });

  if (error) {
    return { ok: false, error: error.message };
  }

  revalidatePath("/admin");
  return { ok: true };
}

export async function adminTakedownKosAction(
  kosId: string,
  reason: string
): Promise<KosActionResult> {
  if (!isSupabaseConfigured()) {
    return { ok: false, error: "Supabase belum dikonfigurasi." };
  }

  const cleanReason = (reason ?? "").trim();
  if (cleanReason.length < 3) {
    return { ok: false, error: "Alasan penurunan wajib diisi (minimal 3 karakter)." };
  }

  const { user, profile } = await requireAdmin("/admin");
  const supabase = await createClient();

  const { data, error } = await supabase
    .from("kos_listings")
    .update({
      status: "diturunkan",
      takedown_reason: cleanReason.slice(0, 500),
    })
    .eq("id", kosId)
    .select("slug, title")
    .single();

  if (error || !data) {
    return { ok: false, error: error?.message ?? "Gagal menurunkan kos." };
  }

  await writeAdminLog(supabase, {
    actor: resolveAdminActor(user, profile),
    action: "takedown_kos",
    targetType: "kos",
    targetId: kosId,
    reason: cleanReason,
  });

  revalidateKosRoutes(data.slug);
  return { ok: true, kosId, slug: data.slug };
}

export async function adminRestoreKosAction(
  kosId: string,
  reason?: string
): Promise<KosActionResult> {
  if (!isSupabaseConfigured()) {
    return { ok: false, error: "Supabase belum dikonfigurasi." };
  }

  const { user, profile } = await requireAdmin("/admin");
  const supabase = await createClient();

  const { data, error } = await supabase
    .from("kos_listings")
    .update({
      status: "tersedia",
      takedown_reason: null,
    })
    .eq("id", kosId)
    .select("slug, title")
    .single();

  if (error || !data) {
    return { ok: false, error: error?.message ?? "Gagal memulihkan kos." };
  }

  await writeAdminLog(supabase, {
    actor: resolveAdminActor(user, profile),
    action: "restore_kos",
    targetType: "kos",
    targetId: kosId,
    reason: reason?.trim() || `Memulihkan kos "${data.title}" ke publik`,
  });

  revalidateKosRoutes(data.slug);
  return { ok: true, kosId, slug: data.slug };
}

export async function adminDeleteKosAction(
  kosId: string,
  reason: string
): Promise<KosActionResult> {
  if (!isSupabaseConfigured()) {
    return { ok: false, error: "Supabase belum dikonfigurasi." };
  }

  const cleanReason = (reason ?? "").trim();
  if (cleanReason.length < 3) {
    return { ok: false, error: "Alasan penghapusan wajib diisi (minimal 3 karakter)." };
  }

  const { user, profile } = await requireAdmin("/admin");
  const supabase = await createClient();

  const { data: existing } = await supabase
    .from("kos_listings")
    .select("id, slug, title, photos")
    .eq("id", kosId)
    .single();

  if (!existing) {
    return { ok: false, error: "Data kos tidak ditemukan." };
  }

  const { error } = await supabase
    .from("kos_listings")
    .delete()
    .eq("id", kosId);

  if (error) {
    return { ok: false, error: error.message };
  }

  const photoPaths = (Array.isArray(existing.photos) ? existing.photos : [])
    .map((p) => extractKosStoragePath(String(p)))
    .filter((p): p is string => Boolean(p));

  if (photoPaths.length > 0) {
    await supabase.storage.from("listing-images").remove(photoPaths);
  }

  await writeAdminLog(supabase, {
    actor: resolveAdminActor(user, profile),
    action: "delete_kos",
    targetType: "kos",
    targetId: kosId,
    reason: `Menghapus permanen kos "${existing.title}": ${cleanReason}`,
  });

  revalidateKosRoutes(existing.slug);
  return { ok: true, kosId, slug: existing.slug };
}
