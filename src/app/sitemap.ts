import type { MetadataRoute } from "next";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { getCategories } from "@/lib/queries";
import { SITE_URL } from "@/lib/constants";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const baseUrl = SITE_URL;
  const now = new Date();

  const staticRoutes: MetadataRoute.Sitemap = [
    {
      url: `${baseUrl}/`,
      lastModified: now,
      changeFrequency: "daily",
      priority: 1,
    },
    {
      url: `${baseUrl}/jelajah`,
      lastModified: now,
      changeFrequency: "hourly",
      priority: 0.9,
    },
    {
      url: `${baseUrl}/kos`,
      lastModified: now,
      changeFrequency: "hourly",
      priority: 0.9,
    },
    {
      url: `${baseUrl}/privasi`,
      lastModified: now,
      changeFrequency: "monthly",
      priority: 0.4,
    },
    {
      url: `${baseUrl}/syarat`,
      lastModified: now,
      changeFrequency: "monthly",
      priority: 0.4,
    },
    {
      url: `${baseUrl}/dukung`,
      lastModified: now,
      changeFrequency: "weekly",
      priority: 0.6,
    },
  ];

  const categories = await getCategories();
  const categoryRoutes: MetadataRoute.Sitemap = categories.map((cat) => ({
    url: `${baseUrl}/jelajah?kategori=${encodeURIComponent(cat.slug)}`,
    lastModified: now,
    changeFrequency: "daily",
    priority: 0.85,
  }));

  if (!isSupabaseConfigured()) {
    return [...staticRoutes, ...categoryRoutes];
  }

  const supabase = await createClient();
  const [{ data: listings }, { data: kosList }] = await Promise.all([
    supabase
      .from("listings")
      .select("slug, diperbarui_pada")
      .eq("status", "aktif")
      .gt("tayang_sampai", now.toISOString())
      .order("dibuat_pada", { ascending: false })
      .limit(1000),
    supabase
      .from("kos_listings")
      .select("slug, updated_at")
      .in("status", ["tersedia", "penuh"])
      .order("created_at", { ascending: false })
      .limit(1000),
  ]);

  const listingRoutes: MetadataRoute.Sitemap = (listings ?? []).map((item) => ({
    url: `${baseUrl}/barang/${item.slug}`,
    lastModified: new Date(item.diperbarui_pada),
    changeFrequency: "daily",
    priority: 0.8,
  }));

  const kosRoutes: MetadataRoute.Sitemap = (kosList ?? []).map((item) => ({
    url: `${baseUrl}/kos/${item.slug}`,
    lastModified: new Date(item.updated_at),
    changeFrequency: "daily",
    priority: 0.8,
  }));

  return [...staticRoutes, ...categoryRoutes, ...listingRoutes, ...kosRoutes];
}
