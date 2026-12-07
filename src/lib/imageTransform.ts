/**
 * Helper URL gambar ringan untuk Supabase Storage.
 * - Jika transformasi Supabase Image Render diaktifkan (NEXT_PUBLIC_SUPABASE_IMAGE_TRANSFORM=1),
 *   URL diubah ke /storage/v1/render/image/public/... dengan width & quality sesuai kebutuhan.
 * - Jika memakai paket standar, URL tetap memakai /storage/v1/object/public/... dan dioptimalkan
 *   oleh Next.js Image Optimizer (AVIF/WebP + sizes + quality).
 */
export function getOptimizedStorageUrl(
  url: string,
  options: { width: number; quality?: number }
): string {
  if (!url) return url;
  if (process.env.NEXT_PUBLIC_SUPABASE_IMAGE_TRANSFORM !== "1") {
    return url;
  }

  const marker = "/storage/v1/object/public/";
  if (!url.includes(".supabase.co") || !url.includes(marker)) {
    return url;
  }

  const transformed = url.replace(marker, "/storage/v1/render/image/public/");
  const separator = transformed.includes("?") ? "&" : "?";
  const quality = options.quality ?? 70;
  return `${transformed}${separator}width=${options.width}&quality=${quality}&resize=contain`;
}
