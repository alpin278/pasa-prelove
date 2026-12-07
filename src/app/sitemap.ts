import type { MetadataRoute } from "next";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/config";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const baseUrl =
    process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/$/, "") ||
    "http://localhost:3000";

  const staticRoutes: MetadataRoute.Sitemap = [
    { url: `${baseUrl}/`, changeFrequency: "daily", priority: 1 },
    { url: `${baseUrl}/jelajah`, changeFrequency: "hourly", priority: 0.9 },
  ];

  if (!isSupabaseConfigured()) {
    return staticRoutes;
  }

  const supabase = await createClient();
  const { data: listings } = await supabase
    .from("listings")
    .select("slug, diperbarui_pada")
    .eq("status", "aktif")
    .gt("tayang_sampai", new Date().toISOString())
    .order("dibuat_pada", { ascending: false })
    .limit(500);

  const listingRoutes: MetadataRoute.Sitemap = (listings ?? []).map((item) => ({
    url: `${baseUrl}/barang/${item.slug}`,
    lastModified: new Date(item.diperbarui_pada),
    changeFrequency: "daily",
    priority: 0.8,
  }));

  return [...staticRoutes, ...listingRoutes];
}
