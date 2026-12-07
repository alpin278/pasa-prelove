"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { requireAdmin } from "@/lib/auth";
import { resolveAdminActor, writeAdminLog } from "@/lib/adminLogs";
import type { FeedbackCategory, FeedbackStatus } from "@/lib/types";

const VALID_CATEGORIES: FeedbackCategory[] = [
  "saran",
  "bug",
  "pertanyaan",
  "lainnya",
];

const VALID_STATUSES: FeedbackStatus[] = ["baru", "dibaca", "selesai"];

export interface FeedbackActionResult {
  ok: boolean;
  error?: string;
}

export async function submitPublicFeedbackAction(input: {
  senderName?: string;
  contact?: string;
  category: string;
  message: string;
}): Promise<FeedbackActionResult> {
  if (!isSupabaseConfigured()) {
    return { ok: false, error: "Supabase belum dikonfigurasi." };
  }

  const cleanMessage = (input.message ?? "").trim();
  if (cleanMessage.length < 5) {
    return {
      ok: false,
      error: "Tulis saran atau masukan minimal 5 karakter.",
    };
  }
  if (cleanMessage.length > 1000) {
    return {
      ok: false,
      error: "Pesan maksimal 1.000 karakter.",
    };
  }

  const cleanName = (input.senderName ?? "").trim().slice(0, 80) || "Anonim";
  const cleanContact = (input.contact ?? "").trim().slice(0, 100) || null;
  const rawCat = (input.category ?? "saran").trim().toLowerCase();
  const category: FeedbackCategory = VALID_CATEGORIES.includes(
    rawCat as FeedbackCategory
  )
    ? (rawCat as FeedbackCategory)
    : "saran";

  const supabase = await createClient();
  const { error } = await supabase.from("feedbacks").insert({
    sender_name: cleanName,
    contact: cleanContact,
    category,
    message: cleanMessage,
    status: "baru",
  });

  if (error) {
    return {
      ok: false,
      error:
        "Gagal mengirim masukan. Pastikan migrasi tabel feedbacks sudah dijalankan.",
    };
  }

  revalidatePath("/admin");
  return { ok: true };
}

export async function adminSetFeedbackStatusAction(
  feedbackId: string,
  nextStatus: FeedbackStatus
): Promise<FeedbackActionResult> {
  if (!isSupabaseConfigured()) {
    return { ok: false, error: "Supabase belum dikonfigurasi." };
  }

  const { user, profile } = await requireAdmin("/admin");

  if (!VALID_STATUSES.includes(nextStatus)) {
    return { ok: false, error: "Status tidak valid." };
  }

  const supabase = await createClient();
  const { error } = await supabase
    .from("feedbacks")
    .update({ status: nextStatus })
    .eq("id", feedbackId);

  if (error) {
    return { ok: false, error: error.message };
  }

  await writeAdminLog(supabase, {
    actor: resolveAdminActor(user, profile),
    action: "update_feedback_status",
    targetType: "feedback",
    targetId: feedbackId,
    reason: `Mengubah status saran menjadi "${nextStatus}"`,
  });

  revalidatePath("/admin");
  return { ok: true };
}

export async function adminDeleteFeedbackAction(
  feedbackId: string
): Promise<FeedbackActionResult> {
  if (!isSupabaseConfigured()) {
    return { ok: false, error: "Supabase belum dikonfigurasi." };
  }

  const { user, profile } = await requireAdmin("/admin");

  const supabase = await createClient();
  const { error } = await supabase
    .from("feedbacks")
    .delete()
    .eq("id", feedbackId);

  if (error) {
    return { ok: false, error: error.message };
  }

  await writeAdminLog(supabase, {
    actor: resolveAdminActor(user, profile),
    action: "delete_feedback",
    targetType: "feedback",
    targetId: feedbackId,
    reason: "Menghapus saran & masukan pengunjung",
  });

  revalidatePath("/admin");
  return { ok: true };
}
