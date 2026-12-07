-- =============================================================================
-- Pasa Prelove — 010: View Gabungan Listing Publik (Penjual + Rating + Foto)
-- Mengambil listing aktif beserta kategori, profil publik penjual, rata-rata
-- rating, dan daftar fotonya dalam SATU query tanpa N+1 / query terpisah.
-- =============================================================================

CREATE OR REPLACE VIEW public.public_listings_enriched
WITH (security_invoker = false)
AS
SELECT
  l.id,
  l.seller_id,
  l.category_id,
  l.slug,
  l.judul,
  l.deskripsi,
  l.harga,
  l.bisa_nego,
  l.kondisi,
  l.kecamatan,
  l.status,
  l.tayang_sampai,
  l.dibuat_pada,
  l.diperbarui_pada,
  c.nama AS category_nama,
  c.slug AS category_slug,
  c.ikon AS category_ikon,
  c.urutan AS category_urutan,
  pp.nama AS seller_nama,
  pp.kecamatan AS seller_kecamatan,
  pp.foto_url AS seller_foto_url,
  pp.dibuat_pada AS seller_dibuat_pada,
  COALESCE(pp.avg_rating, 0)::numeric(3, 2) AS seller_avg_rating,
  COALESCE(pp.rating_count, 0)::integer AS seller_rating_count,
  COALESCE(
    (
      SELECT jsonb_agg(
        jsonb_build_object(
          'id', li.id,
          'listing_id', li.listing_id,
          'url', li.url,
          'urutan', li.urutan
        )
        ORDER BY li.urutan ASC
      )
      FROM public.listing_images li
      WHERE li.listing_id = l.id
    ),
    '[]'::jsonb
  ) AS images_json
FROM public.listings l
INNER JOIN public.public_profiles pp ON pp.id = l.seller_id
LEFT JOIN public.categories c ON c.id = l.category_id
WHERE l.status <> 'diturunkan';

GRANT SELECT ON public.public_listings_enriched TO anon, authenticated;
