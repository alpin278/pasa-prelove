-- =============================================================================
-- Pasa Prelove, 014: Kolom kelurahan pada listings (barang preloved)
-- Kelurahan atau kawasan barang, contoh Tunggul Hitam, Siteba, Lubuk Buaya.
-- Nullable supaya barang lama tanpa kelurahan tetap tampil dan bisa
-- dilengkapi pemiliknya saat mengubah barang.
-- View public_listings_enriched dibuat ulang dengan kolom kelurahan supaya
-- kartu barang, halaman detail, dan filter jelajah bisa membacanya.
-- Kolom kelurahan ditaruh di akhir daftar select karena CREATE OR REPLACE
-- VIEW hanya boleh menambah kolom baru di posisi paling akhir.
-- =============================================================================

alter table public.listings
  add column if not exists kelurahan text;

create index if not exists idx_listings_kelurahan
  on public.listings(kelurahan);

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
  ) AS images_json,
  l.kelurahan
FROM public.listings l
INNER JOIN public.public_profiles pp ON pp.id = l.seller_id
LEFT JOIN public.categories c ON c.id = l.category_id
WHERE l.status <> 'diturunkan';

GRANT SELECT ON public.public_listings_enriched TO anon, authenticated;
