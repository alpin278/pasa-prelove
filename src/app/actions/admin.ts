"use server";

import { revalidatePath, revalidateTag } from "next/cache";
import { CACHE_TAGS } from "@/lib/queries";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { requireAdmin } from "@/lib/auth";
import { resolveAdminActor, writeAdminLog } from "@/lib/adminLogs";

export interface AdminActionResult {
  ok: boolean;
  error?: string;
}

function extractStoragePath(publicUrl: string): string | null {
  const marker = "/storage/v1/object/public/listing-images/";
  const idx = publicUrl.indexOf(marker);
  if (idx === -1) return null;
  return decodeURIComponent(publicUrl.slice(idx + marker.length));
}

export async function adminTakedownListingAction(
  listingId: string,
  reason?: string
): Promise<AdminActionResult> {
  if (!isSupabaseConfigured()) {
    return { ok: false, error: "Supabase belum dikonfigurasi." };
  }

  const { user, profile } = await requireAdmin("/admin");
  const supabase = await createClient();

  const { data, error } = await supabase
    .from("listings")
    .update({ status: "diturunkan" })
    .eq("id", listingId)
    .select("slug, seller_id, judul")
    .single();

  if (error || !data) {
    return {
      ok: false,
      error: error?.message ?? "Gagal menurunkan listing.",
    };
  }

  await writeAdminLog(supabase, {
    actor: resolveAdminActor(user, profile),
    action: "takedown_listing",
    targetType: "listing",
    targetId: listingId,
    reason: reason?.trim() || `Menurunkan listing "${data.judul}" dari publik`,
  });

  revalidateTag(CACHE_TAGS.listings);
  revalidatePath("/");
  revalidatePath("/jelajah");
  revalidatePath(`/barang/${data.slug}`);
  revalidatePath(`/penjual/${data.seller_id}`);
  revalidatePath("/dashboard");
  revalidatePath("/admin");

  return { ok: true };
}

export async function adminRestoreListingAction(
  listingId: string,
  reason?: string
): Promise<AdminActionResult> {
  if (!isSupabaseConfigured()) {
    return { ok: false, error: "Supabase belum dikonfigurasi." };
  }

  const { user, profile } = await requireAdmin("/admin");
  const supabase = await createClient();

  const { data, error } = await supabase
    .from("listings")
    .update({ status: "aktif" })
    .eq("id", listingId)
    .select("slug, seller_id, judul")
    .single();

  if (error || !data) {
    return {
      ok: false,
      error: error?.message ?? "Gagal mengaktifkan kembali listing.",
    };
  }

  await writeAdminLog(supabase, {
    actor: resolveAdminActor(user, profile),
    action: "restore_listing",
    targetType: "listing",
    targetId: listingId,
    reason: reason?.trim() || `Mengaktifkan kembali listing "${data.judul}"`,
  });

  revalidateTag(CACHE_TAGS.listings);
  revalidatePath("/");
  revalidatePath("/jelajah");
  revalidatePath(`/barang/${data.slug}`);
  revalidatePath(`/penjual/${data.seller_id}`);
  revalidatePath("/dashboard");
  revalidatePath("/admin");

  return { ok: true };
}

export async function adminDeleteListingAction(
  listingId: string,
  reason?: string
): Promise<AdminActionResult> {
  if (!isSupabaseConfigured()) {
    return { ok: false, error: "Supabase belum dikonfigurasi." };
  }

  const { user, profile } = await requireAdmin("/admin");
  const supabase = await createClient();

  const { data: images } = await supabase
    .from("listing_images")
    .select("url")
    .eq("listing_id", listingId);

  const { data: deleted, error } = await supabase
    .from("listings")
    .delete()
    .eq("id", listingId)
    .select("slug, seller_id, judul")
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
      .filter((p): p is string => Boolean(p));

    if (paths.length > 0) {
      await supabase.storage.from("listing-images").remove(paths);
    }
  }

  await writeAdminLog(supabase, {
    actor: resolveAdminActor(user, profile),
    action: "delete_listing",
    targetType: "listing",
    targetId: listingId,
    reason: reason?.trim() || `Menghapus permanen listing "${deleted.judul}"`,
  });

  revalidateTag(CACHE_TAGS.listings);
  revalidatePath("/");
  revalidatePath("/jelajah");
  revalidatePath(`/barang/${deleted.slug}`);
  revalidatePath(`/penjual/${deleted.seller_id}`);
  revalidatePath("/dashboard");
  revalidatePath("/admin");

  return { ok: true };
}

export async function adminToggleSellerActiveAction(
  targetSellerId: string,
  nextActive: boolean,
  reason?: string
): Promise<AdminActionResult> {
  if (!isSupabaseConfigured()) {
    return { ok: false, error: "Supabase belum dikonfigurasi." };
  }

  const { user, profile: caller } = await requireAdmin("/admin");
  if (targetSellerId === user.id) {
    return {
      ok: false,
      error: "Anda tidak dapat menonaktifkan akun Anda sendiri.",
    };
  }

  const supabase = await createClient();
  const { data: targetProfile } = await supabase
    .from("profiles")
    .select("id, nama, role, peran")
    .eq("id", targetSellerId)
    .single();

  if (!targetProfile) {
    return { ok: false, error: "Profil penjual tidak ditemukan." };
  }

  const targetRole = targetProfile.role ?? targetProfile.peran;
  if (targetRole === "super_admin") {
    return {
      ok: false,
      error: "Akun super_admin tidak dapat dinonaktifkan.",
    };
  }

  if (targetRole === "admin" && caller.role !== "super_admin") {
    return {
      ok: false,
      error: "Hanya super_admin yang dapat menonaktifkan sesama admin.",
    };
  }

  const { error } = await supabase
    .from("profiles")
    .update({ is_active: nextActive })
    .eq("id", targetSellerId);

  if (error) {
    return { ok: false, error: error.message };
  }

  // Bila dinonaktifkan, turunkan seluruh listing aktif milik penjual tersebut
  if (!nextActive) {
    await supabase
      .from("listings")
      .update({ status: "diturunkan" })
      .eq("seller_id", targetSellerId)
      .eq("status", "aktif");
  }

  await writeAdminLog(supabase, {
    actor: resolveAdminActor(user, caller),
    action: nextActive ? "activate_user" : "deactivate_user",
    targetType: "profile",
    targetId: targetSellerId,
    reason:
      reason?.trim() ||
      (nextActive
        ? `Mengaktifkan kembali akun "${targetProfile.nama}"`
        : `Menonaktifkan akun "${targetProfile.nama}" beserta listing aktifnya`),
  });

  revalidateTag(CACHE_TAGS.listings);
  revalidatePath("/");
  revalidatePath("/jelajah");
  revalidatePath(`/penjual/${targetSellerId}`);
  revalidatePath("/dashboard");
  revalidatePath("/admin");

  return { ok: true };
}

export async function adminDeleteRatingAction(
  ratingId: string,
  reason?: string
): Promise<AdminActionResult> {
  if (!isSupabaseConfigured()) {
    return { ok: false, error: "Supabase belum dikonfigurasi." };
  }

  const { user, profile } = await requireAdmin("/admin");
  const supabase = await createClient();

  const { data: deleted, error } = await supabase
    .from("ratings")
    .delete()
    .eq("id", ratingId)
    .select("seller_id, score")
    .single();

  if (error || !deleted) {
    return {
      ok: false,
      error: error?.message ?? "Gagal menghapus rating.",
    };
  }

  await writeAdminLog(supabase, {
    actor: resolveAdminActor(user, profile),
    action: "delete_rating",
    targetType: "rating",
    targetId: ratingId,
    reason:
      reason?.trim() ||
      `Menghapus rating skor ${deleted.score}/5 pada penjual ${deleted.seller_id}`,
  });

  revalidateTag(CACHE_TAGS.ratings);
  revalidateTag(CACHE_TAGS.listings);
  revalidatePath("/");
  revalidatePath("/jelajah");
  revalidatePath(`/penjual/${deleted.seller_id}`);
  revalidatePath("/admin");

  return { ok: true };
}
