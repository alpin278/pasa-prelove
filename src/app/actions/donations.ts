"use server";

import { revalidatePath, revalidateTag } from "next/cache";
import { CACHE_TAGS } from "@/lib/queries";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { requireAdmin } from "@/lib/auth";
import { extractPureDigits, formatRupiah } from "@/lib/constants";
import { resolveAdminActor, writeAdminLog } from "@/lib/adminLogs";
import type { DonationSource, DonationStatus } from "@/lib/types";

const VALID_SOURCES: DonationSource[] = [
  "saweria",
  "sociabuzz",
  "qris",
  "lainnya",
];

function normalizeSource(raw?: string | null): DonationSource {
  const clean = (raw ?? "").trim().toLowerCase();
  if (VALID_SOURCES.includes(clean as DonationSource)) {
    return clean as DonationSource;
  }
  return "lainnya";
}

export interface DonationActionResult {
  ok: boolean;
  error?: string;
  importedCount?: number;
}

/**
 * Form publik "Saya Sudah Donasi" untuk konfirmasi QRIS.
 * Selalu disimpan dengan status 'pending' (tidak langsung tampil di Papan Dukungan).
 */
export async function submitPublicDonationAction(input: {
  donorName: string;
  amount: string | number;
  message?: string;
  isAnonymous: boolean;
}): Promise<DonationActionResult> {
  if (!isSupabaseConfigured()) {
    return { ok: false, error: "Supabase belum dikonfigurasi." };
  }

  const trimmedName = input.donorName.trim();
  const isAnon =
    Boolean(input.isAnonymous) || trimmedName.toLowerCase() === "anonim";

  if (!isAnon && trimmedName.length < 2) {
    return {
      ok: false,
      error: "Masukkan nama Anda minimal 2 karakter, atau centang pilihan Anonim.",
    };
  }

  const pureDigits = extractPureDigits(String(input.amount));
  const numericAmount = Number(pureDigits);
  if (!pureDigits || !Number.isFinite(numericAmount) || numericAmount < 1000) {
    return {
      ok: false,
      error: "Masukkan nominal donasi yang valid (minimal Rp1.000).",
    };
  }

  const cleanMessage = input.message?.trim()
    ? input.message.trim().slice(0, 280)
    : null;

  const supabase = await createClient();
  const { error } = await supabase.from("donations").insert({
    donor_name: trimmedName || "Anonim",
    amount: Math.round(numericAmount),
    message: cleanMessage,
    source: "qris",
    is_anonymous: isAnon,
    status: "pending",
  });

  if (error) {
    return { ok: false, error: error.message };
  }

  revalidatePath("/admin");
  return { ok: true };
}

/**
 * Verifikasi atau tolak donasi satu klik oleh admin / super_admin.
 * Mengisi verified_by & verified_at saat verified dan menulis baris audit di admin_logs.
 */
export async function adminSetDonationStatusAction(
  donationId: string,
  nextStatus: Extract<DonationStatus, "verified" | "rejected">,
  reason?: string
): Promise<DonationActionResult> {
  if (!isSupabaseConfigured()) {
    return { ok: false, error: "Supabase belum dikonfigurasi." };
  }

  const { user, profile } = await requireAdmin("/admin");
  const actor = resolveAdminActor(user, profile);
  const supabase = await createClient();

  const updatePayload: Record<string, unknown> = { status: nextStatus };
  if (nextStatus === "verified") {
    updatePayload.verified_by = actor;
    updatePayload.verified_at = new Date().toISOString();
  }

  const { data: updated, error } = await supabase
    .from("donations")
    .update(updatePayload)
    .eq("id", donationId)
    .select("donor_name, amount, source")
    .single();

  if (error) {
    return { ok: false, error: error.message };
  }

  const summary = updated
    ? `${updated.donor_name} (${formatRupiah(Number(updated.amount))}, ${updated.source})`
    : donationId;

  await writeAdminLog(supabase, {
    actor,
    action: nextStatus === "verified" ? "verify_donation" : "reject_donation",
    targetType: "donation",
    targetId: donationId,
    reason:
      reason?.trim() ||
      (nextStatus === "verified"
        ? `Verifikasi donasi ${summary}`
        : `Tolak donasi ${summary}`),
  });

  revalidateTag(CACHE_TAGS.donations);
  revalidatePath("/");
  revalidatePath("/dukung");
  revalidatePath("/admin");
  return { ok: true };
}

/**
 * Tambah donasi manual cepat oleh admin (langsung terverifikasi).
 */
export async function adminQuickAddDonationAction(input: {
  donorName: string;
  amount: string | number;
  message?: string;
  source: string;
  isAnonymous: boolean;
}): Promise<DonationActionResult> {
  if (!isSupabaseConfigured()) {
    return { ok: false, error: "Supabase belum dikonfigurasi." };
  }

  const { user, profile } = await requireAdmin("/admin");
  const actor = resolveAdminActor(user, profile);

  const trimmedName = input.donorName.trim();
  const isAnon =
    Boolean(input.isAnonymous) || trimmedName.toLowerCase() === "anonim";

  if (!isAnon && !trimmedName) {
    return {
      ok: false,
      error: "Nama donatur wajib diisi (atau centang Anonim).",
    };
  }

  const pureDigits = extractPureDigits(String(input.amount));
  const numericAmount = Number(pureDigits);
  if (!pureDigits || !Number.isFinite(numericAmount) || numericAmount <= 0) {
    return { ok: false, error: "Nominal donasi wajib lebih dari 0." };
  }

  const source = normalizeSource(input.source);
  const amount = Math.round(numericAmount);
  const donorName = trimmedName || "Anonim";

  const supabase = await createClient();
  const { data: inserted, error } = await supabase
    .from("donations")
    .insert({
      donor_name: donorName,
      amount,
      message: input.message?.trim() || null,
      source,
      is_anonymous: isAnon,
      status: "verified",
      verified_by: actor,
      verified_at: new Date().toISOString(),
    })
    .select("id")
    .single();

  if (error) {
    return { ok: false, error: error.message };
  }

  await writeAdminLog(supabase, {
    actor,
    action: "quick_add_donation",
    targetType: "donation",
    targetId: inserted?.id ?? null,
    reason: `Tambah manual & verifikasi donasi ${donorName} (${formatRupiah(amount)}, ${source})`,
  });

  revalidateTag(CACHE_TAGS.donations);
  revalidatePath("/");
  revalidatePath("/dukung");
  revalidatePath("/admin");
  return { ok: true };
}

/**
 * Impor massal donasi dari teks (satu baris per donasi):
 * Format: nama; nominal; pesan; sumber
 */
export async function adminBulkImportDonationsAction(
  rawText: string
): Promise<DonationActionResult> {
  if (!isSupabaseConfigured()) {
    return { ok: false, error: "Supabase belum dikonfigurasi." };
  }

  const { user, profile } = await requireAdmin("/admin");
  const actor = resolveAdminActor(user, profile);
  const nowIso = new Date().toISOString();

  const lines = rawText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l.length > 0);

  if (lines.length === 0) {
    return { ok: false, error: "Tempel minimal 1 baris data donasi." };
  }

  const rowsToInsert: Array<{
    donor_name: string;
    amount: number;
    message: string | null;
    source: DonationSource;
    is_anonymous: boolean;
    status: DonationStatus;
    verified_by: string;
    verified_at: string;
  }> = [];

  for (let i = 0; i < lines.length; i++) {
    const parts = lines[i].split(";");
    if (parts.length < 2) {
      return {
        ok: false,
        error: `Baris ${i + 1} tidak sesuai format "nama; nominal; pesan; sumber".`,
      };
    }

    const rawName = (parts[0] ?? "").trim();
    const rawAmountStr = extractPureDigits(parts[1] ?? "");
    const rawMessage = (parts[2] ?? "").trim();
    const rawSource = (parts[3] ?? "lainnya").trim();

    if (!rawName) {
      return { ok: false, error: `Baris ${i + 1}: nama donatur kosong.` };
    }

    const numericAmount = Number(rawAmountStr);
    if (!rawAmountStr || !Number.isFinite(numericAmount) || numericAmount <= 0) {
      return {
        ok: false,
        error: `Baris ${i + 1}: nominal "${parts[1]?.trim() ?? ""}" tidak valid.`,
      };
    }

    const isAnon = rawName.toLowerCase() === "anonim";

    rowsToInsert.push({
      donor_name: rawName,
      amount: Math.round(numericAmount),
      message: rawMessage || null,
      source: normalizeSource(rawSource),
      is_anonymous: isAnon,
      status: "verified",
      verified_by: actor,
      verified_at: nowIso,
    });
  }

  const supabase = await createClient();
  const { error } = await supabase.from("donations").insert(rowsToInsert);

  if (error) {
    return { ok: false, error: error.message };
  }

  await writeAdminLog(supabase, {
    actor,
    action: "bulk_import_donations",
    targetType: "donation",
    targetId: "bulk",
    reason: `Impor massal ${rowsToInsert.length} donasi terverifikasi`,
  });

  revalidateTag(CACHE_TAGS.donations);
  revalidatePath("/");
  revalidatePath("/dukung");
  revalidatePath("/admin");
  return { ok: true, importedCount: rowsToInsert.length };
}

export async function adminDeleteDonationAction(
  donationId: string,
  reason?: string
): Promise<DonationActionResult> {
  if (!isSupabaseConfigured()) {
    return { ok: false, error: "Supabase belum dikonfigurasi." };
  }

  const { user, profile } = await requireAdmin("/admin");
  const actor = resolveAdminActor(user, profile);
  const supabase = await createClient();

  const { data: deleted, error } = await supabase
    .from("donations")
    .delete()
    .eq("id", donationId)
    .select("donor_name, amount")
    .single();

  if (error) {
    return { ok: false, error: error.message };
  }

  await writeAdminLog(supabase, {
    actor,
    action: "delete_donation",
    targetType: "donation",
    targetId: donationId,
    reason:
      reason?.trim() ||
      (deleted
        ? `Menghapus data donasi ${deleted.donor_name} (${formatRupiah(Number(deleted.amount))})`
        : `Menghapus data donasi ${donationId}`),
  });

  revalidateTag(CACHE_TAGS.donations);
  revalidatePath("/");
  revalidatePath("/dukung");
  revalidatePath("/admin");
  return { ok: true };
}
