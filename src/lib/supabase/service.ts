import { createClient as createSupabaseClient } from "@supabase/supabase-js";
import { getSupabaseConfig } from "@/lib/supabase/config";

/**
 * Helper Supabase khusus kode SERVER.
 * - Memakai SUPABASE_SERVICE_ROLE_KEY bila tersedia (tidak pernah memakai prefix NEXT_PUBLIC_).
 * - Melempar error jika tidak sengaja diimpor/dipanggil dari sisi klien (browser).
 */
export function createServerWebhookSupabaseClient() {
  if (typeof window !== "undefined") {
    throw new Error(
      "createServerWebhookSupabaseClient hanya boleh dipanggil di sisi server."
    );
  }

  const { url, anonKey } = getSupabaseConfig();
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();
  const key = serviceRoleKey || anonKey;

  return createSupabaseClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

export function createServiceRoleAdminClient() {
  if (typeof window !== "undefined") {
    throw new Error(
      "createServiceRoleAdminClient hanya boleh dipanggil di sisi server."
    );
  }

  const { url } = getSupabaseConfig();
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();
  if (!url || !serviceRoleKey) {
    return null;
  }

  return createSupabaseClient(url, serviceRoleKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

export function isServiceRoleConfigured(): boolean {
  if (typeof window !== "undefined") return false;
  return Boolean(process.env.SUPABASE_SERVICE_ROLE_KEY?.trim());
}
