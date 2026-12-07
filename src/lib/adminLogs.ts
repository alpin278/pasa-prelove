import type { SupabaseClient } from "@supabase/supabase-js";

export interface AdminLogInput {
  actor: string;
  action: string;
  targetType: string;
  targetId?: string | null;
  reason?: string | null;
}

export function resolveAdminActor(
  user?: { email?: string | null; id?: string } | null,
  profile?: { nama?: string | null } | null
): string {
  const email = user?.email?.trim();
  if (email) return email;
  const nama = profile?.nama?.trim();
  if (nama) return nama;
  return "admin";
}

/**
 * Menulis satu baris jejak audit ke tabel admin_logs.
 * Dibungkus aman agar tidak menggagalkan aksi utama bila migrasi 009 belum dijalankan.
 */
export async function writeAdminLog(
  supabase: SupabaseClient,
  entry: AdminLogInput
): Promise<void> {
  if (typeof window !== "undefined") {
    throw new Error("writeAdminLog hanya boleh dipanggil di sisi server.");
  }

  try {
    const { error } = await supabase.from("admin_logs").insert({
      actor: entry.actor.trim() || "admin",
      action: entry.action.trim(),
      target_type: entry.targetType.trim(),
      target_id: entry.targetId ? String(entry.targetId).trim() : null,
      reason: entry.reason ? entry.reason.trim().slice(0, 500) : null,
    });

    if (error) {
      console.warn("[admin_logs] gagal mencatat log:", error.message);
    }
  } catch (err) {
    console.warn("[admin_logs] pengecualian saat mencatat log:", err);
  }
}
