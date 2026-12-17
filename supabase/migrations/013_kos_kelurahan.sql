-- =============================================================================
-- Pasa Prelove, 013: Kolom kelurahan pada kos_listings
-- Kelurahan atau kawasan kos, contoh Dadok Tunggul Hitam, Siteba, Lubuk Buaya.
-- Nullable supaya kos lama tanpa kelurahan tetap tampil dan bisa dilengkapi
-- pemiliknya saat mengubah info kos.
-- =============================================================================

alter table public.kos_listings
  add column if not exists kelurahan text;

create index if not exists kos_listings_kelurahan_idx
  on public.kos_listings(kelurahan);
