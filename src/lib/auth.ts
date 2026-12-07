import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { isAdminRole } from "@/lib/constants";
import type { Profile } from "@/lib/types";

export async function getCurrentUserAndProfile(): Promise<{
  user: { id: string; email?: string } | null;
  profile: Profile | null;
}> {
  if (!isSupabaseConfigured()) {
    return { user: null, profile: null };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { user: null, profile: null };
  }

  const { data: rawProfile } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", user.id)
    .single();

  if (!rawProfile) {
    return { user: { id: user.id, email: user.email }, profile: null };
  }

  const resolvedRole = (rawProfile.role ?? rawProfile.peran ?? "seller") as Profile["role"];
  const profile: Profile = {
    ...(rawProfile as Profile),
    role: resolvedRole,
    peran: resolvedRole,
    is_active: rawProfile.is_active ?? true,
  };

  return {
    user: { id: user.id, email: user.email },
    profile,
  };
}

export async function requireSeller(nextPath = "/dashboard") {
  const { user, profile } = await getCurrentUserAndProfile();
  if (!user) {
    redirect(`/masuk?next=${encodeURIComponent(nextPath)}`);
  }
  // Pisahkan murni: admin/super_admin tidak memakai dashboard penjual
  if (isAdminRole(profile?.role ?? profile?.peran)) {
    redirect("/admin");
  }
  return { user, profile };
}

export async function requireAdmin(nextPath = "/admin") {
  const { user, profile } = await getCurrentUserAndProfile();
  if (!user) {
    redirect(`/masuk?next=${encodeURIComponent(nextPath)}`);
  }
  const effectiveRole = profile?.role ?? profile?.peran;
  if (!isAdminRole(effectiveRole) || profile?.is_active === false) {
    redirect("/dashboard?galat=khusus-admin");
  }
  return { user, profile: profile! };
}
