-- =============================================================================
-- Pasa Prelove — 003: Data Awal Kategori & 11 Kecamatan Kota Padang
-- Sesuai PRD.md Bagian 7
-- =============================================================================

-- Data awal 8 kategori (ikon memakai Bootstrap Icons)
INSERT INTO public.categories (nama, slug, ikon, urutan) VALUES
  ('Elektronik', 'elektronik', 'bi-laptop', 1),
  ('Fashion', 'fashion', 'bi-bag', 2),
  ('Kendaraan', 'kendaraan', 'bi-bicycle', 3),
  ('Furnitur dan Rumah Tangga', 'furnitur-dan-rumah-tangga', 'bi-house-door', 4),
  ('Hobi dan Olahraga', 'hobi-dan-olahraga', 'bi-controller', 5),
  ('Anak dan Bayi', 'anak-dan-bayi', 'bi-balloon', 6),
  ('Kesehatan dan Kecantikan', 'kesehatan-dan-kecantikan', 'bi-heart-pulse', 7),
  ('Lainnya', 'lainnya', 'bi-box-seam', 8)
ON CONFLICT (slug) DO UPDATE
SET nama = EXCLUDED.nama,
    ikon = EXCLUDED.ikon,
    urutan = EXCLUDED.urutan;

-- Data awal 11 kecamatan Kota Padang
INSERT INTO public.kecamatan (nama, slug, urutan) VALUES
  ('Bungus Teluk Kabung', 'bungus-teluk-kabung', 1),
  ('Koto Tangah', 'koto-tangah', 2),
  ('Kuranji', 'kuranji', 3),
  ('Lubuk Begalung', 'lubuk-begalung', 4),
  ('Lubuk Kilangan', 'lubuk-kilangan', 5),
  ('Nanggalo', 'nanggalo', 6),
  ('Padang Barat', 'padang-barat', 7),
  ('Padang Selatan', 'padang-selatan', 8),
  ('Padang Timur', 'padang-timur', 9),
  ('Padang Utara', 'padang-utara', 10),
  ('Pauh', 'pauh', 11)
ON CONFLICT (slug) DO UPDATE
SET nama = EXCLUDED.nama,
    urutan = EXCLUDED.urutan;
