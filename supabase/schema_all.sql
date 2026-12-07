-- =============================================================================
-- Pasa Prelove â€” 001: Skema Database Awal
-- Sesuai PRD.md Bagian 7 (Model Data) & Bagian 6 (Aturan Bisnis)
-- =============================================================================

CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- 1. Tabel Kecamatan (11 kecamatan Kota Padang)
CREATE TABLE IF NOT EXISTS public.kecamatan (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  nama text NOT NULL UNIQUE,
  slug text NOT NULL UNIQUE,
  urutan integer NOT NULL DEFAULT 0
);

-- 2. Tabel Profiles (mengacu ke auth.users)
CREATE TABLE IF NOT EXISTS public.profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  nama text NOT NULL,
  whatsapp text NOT NULL CHECK (whatsapp ~ '^62[0-9]{8,14}$'),
  kecamatan text NOT NULL,
  foto_url text,
  peran text NOT NULL DEFAULT 'seller' CHECK (peran IN ('seller', 'admin')),
  dibuat_pada timestamptz NOT NULL DEFAULT now()
);

-- 3. Tabel Categories
CREATE TABLE IF NOT EXISTS public.categories (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  nama text NOT NULL UNIQUE,
  slug text NOT NULL UNIQUE,
  ikon text NOT NULL DEFAULT 'bi-tag',
  urutan integer NOT NULL DEFAULT 0
);

-- 4. Tabel Listings
CREATE TABLE IF NOT EXISTS public.listings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  seller_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  category_id uuid NOT NULL REFERENCES public.categories(id) ON DELETE RESTRICT,
  slug text NOT NULL UNIQUE,
  judul text NOT NULL CHECK (char_length(trim(judul)) >= 3),
  deskripsi text NOT NULL CHECK (char_length(trim(deskripsi)) >= 5),
  harga bigint NOT NULL CHECK (harga >= 0),
  bisa_nego boolean NOT NULL DEFAULT false,
  kondisi text NOT NULL CHECK (kondisi IN ('Baru', 'Seperti Baru', 'Bekas Baik', 'Bekas Ada Minus')),
  kecamatan text NOT NULL,
  status text NOT NULL DEFAULT 'aktif' CHECK (status IN ('aktif', 'terjual', 'diturunkan', 'kedaluwarsa')),
  tayang_sampai timestamptz NOT NULL DEFAULT (now() + interval '30 days'),
  dibuat_pada timestamptz NOT NULL DEFAULT now(),
  diperbarui_pada timestamptz NOT NULL DEFAULT now()
);

-- 5. Tabel Listing Images (maksimal 8 foto per listing, urutan 0 = sampul)
CREATE TABLE IF NOT EXISTS public.listing_images (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  listing_id uuid NOT NULL REFERENCES public.listings(id) ON DELETE CASCADE,
  url text NOT NULL,
  urutan integer NOT NULL DEFAULT 0 CHECK (urutan >= 0 AND urutan < 8)
);

-- 6. Tabel Reports (laporan listing bermasalah)
CREATE TABLE IF NOT EXISTS public.reports (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  listing_id uuid NOT NULL REFERENCES public.listings(id) ON DELETE CASCADE,
  pelapor_nama text NOT NULL,
  alasan text NOT NULL,
  status text NOT NULL DEFAULT 'baru' CHECK (status IN ('baru', 'ditinjau', 'selesai')),
  dibuat_pada timestamptz NOT NULL DEFAULT now()
);

-- 7. Tabel WA Clicks (pencatatan klik tombol WhatsApp)
CREATE TABLE IF NOT EXISTS public.wa_clicks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  listing_id uuid NOT NULL REFERENCES public.listings(id) ON DELETE CASCADE,
  dibuat_pada timestamptz NOT NULL DEFAULT now()
);

-- Indeks performa untuk pencarian, saringan, dan halaman publik
CREATE INDEX IF NOT EXISTS idx_listings_status_tayang ON public.listings (status, tayang_sampai DESC);
CREATE INDEX IF NOT EXISTS idx_listings_category_id ON public.listings (category_id);
CREATE INDEX IF NOT EXISTS idx_listings_seller_id ON public.listings (seller_id);
CREATE INDEX IF NOT EXISTS idx_listings_kecamatan ON public.listings (kecamatan);
CREATE INDEX IF NOT EXISTS idx_listings_harga ON public.listings (harga);
CREATE INDEX IF NOT EXISTS idx_listings_dibuat_pada ON public.listings (dibuat_pada DESC);
CREATE INDEX IF NOT EXISTS idx_listing_images_listing_urutan ON public.listing_images (listing_id, urutan ASC);
CREATE INDEX IF NOT EXISTS idx_reports_listing_id ON public.reports (listing_id);
CREATE INDEX IF NOT EXISTS idx_wa_clicks_listing_id ON public.wa_clicks (listing_id);

-- Trigger: perbarui kolom diperbarui_pada saat listing diubah
CREATE OR REPLACE FUNCTION public.set_listing_updated_at()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.diperbarui_pada = now();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_listings_updated_at ON public.listings;
CREATE TRIGGER trg_listings_updated_at
  BEFORE UPDATE ON public.listings
  FOR EACH ROW
  EXECUTE FUNCTION public.set_listing_updated_at();

-- Trigger: batasi maksimal 8 foto per listing (PRD Bagian 6.2)
CREATE OR REPLACE FUNCTION public.enforce_max_listing_images()
RETURNS trigger
LANGUAGE plpgsql
AS $$
DECLARE
  img_count integer;
BEGIN
  SELECT count(*) INTO img_count
  FROM public.listing_images
  WHERE listing_id = NEW.listing_id;

  IF img_count >= 8 THEN
    RAISE EXCEPTION 'Maksimal 8 foto per listing';
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_max_listing_images ON public.listing_images;
CREATE TRIGGER trg_max_listing_images
  BEFORE INSERT ON public.listing_images
  FOR EACH ROW
  EXECUTE FUNCTION public.enforce_max_listing_images();

-- Trigger: otomatis buat baris profiles saat user daftar di Supabase Auth
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_nama text;
  v_whatsapp text;
  v_kecamatan text;
BEGIN
  v_nama := COALESCE(NULLIF(trim(NEW.raw_user_meta_data ->> 'nama'), ''), split_part(NEW.email, '@', 1));
  v_whatsapp := COALESCE(NULLIF(regexp_replace(COALESCE(NEW.raw_user_meta_data ->> 'whatsapp', ''), '[^0-9]', '', 'g'), ''), '628000000000');
  IF v_whatsapp !~ '^62[0-9]{8,14}$' THEN
    v_whatsapp := '628000000000';
  END IF;
  v_kecamatan := COALESCE(NULLIF(trim(NEW.raw_user_meta_data ->> 'kecamatan'), ''), 'Padang Barat');

  INSERT INTO public.profiles (id, nama, whatsapp, kecamatan, peran)
  VALUES (NEW.id, v_nama, v_whatsapp, v_kecamatan, 'seller')
  ON CONFLICT (id) DO NOTHING;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_new_user();

-- Trigger: sembunyikan sementara listing yang dilaporkan 3 kali atau lebih (PRD Bagian 6.8)
CREATE OR REPLACE FUNCTION public.handle_report_threshold()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  report_count integer;
BEGIN
  SELECT count(*) INTO report_count
  FROM public.reports
  WHERE listing_id = NEW.listing_id;

  IF report_count >= 3 THEN
    UPDATE public.listings
    SET status = 'diturunkan'
    WHERE id = NEW.listing_id AND status = 'aktif';
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_report_threshold ON public.reports;
CREATE TRIGGER trg_report_threshold
  AFTER INSERT ON public.reports
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_report_threshold();

-- Fungsi bantu untuk menyinkronkan status kedaluwarsa (bisa dijadwalkan via pg_cron)
CREATE OR REPLACE FUNCTION public.expire_old_listings()
RETURNS integer
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  affected integer;
BEGIN
  UPDATE public.listings
  SET status = 'kedaluwarsa'
  WHERE status = 'aktif' AND tayang_sampai <= now();

  GET DIAGNOSTICS affected = ROW_COUNT;
  RETURN affected;
END;
$$;

-- =============================================================================
-- Pasa Prelove â€” 002: Row Level Security (RLS), Public Profiles View, RPC WA, & Storage
-- Sesuai PRD.md Bagian 7 (Keamanan Baris) & DESIGN.md Bagian 10
-- =============================================================================

-- Helper: cek apakah user saat ini adalah admin
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.profiles
    WHERE id = auth.uid() AND peran = 'admin'
  );
$$;

-- =============================================================================
-- Aktifkan RLS di semua tabel
-- =============================================================================
ALTER TABLE public.kecamatan ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.listings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.listing_images ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.reports ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.wa_clicks ENABLE ROW LEVEL SECURITY;

-- =============================================================================
-- 1. Kebijakan RLS: profiles & public_profiles view
-- PRD: "Profil publik hanya menampilkan nama, kecamatan, dan foto. Nomor WhatsApp
--       hanya dipakai untuk tautan wa.me, tidak ditampilkan sebagai teks mentah."
-- =============================================================================
DROP POLICY IF EXISTS "profiles_select_own_or_admin" ON public.profiles;
CREATE POLICY "profiles_select_own_or_admin"
  ON public.profiles
  FOR SELECT
  USING (auth.uid() = id OR public.is_admin());

DROP POLICY IF EXISTS "profiles_insert_own" ON public.profiles;
CREATE POLICY "profiles_insert_own"
  ON public.profiles
  FOR INSERT
  WITH CHECK (auth.uid() = id AND peran = 'seller');

DROP POLICY IF EXISTS "profiles_update_own" ON public.profiles;
CREATE POLICY "profiles_update_own"
  ON public.profiles
  FOR UPDATE
  USING (auth.uid() = id OR public.is_admin())
  WITH CHECK (
    (auth.uid() = id AND peran = (SELECT p.peran FROM public.profiles p WHERE p.id = auth.uid()))
    OR public.is_admin()
  );

-- View profil publik yang aman (TIDAK mengekspos kolom whatsapp maupun peran)
CREATE OR REPLACE VIEW public.public_profiles AS
SELECT id, nama, kecamatan, foto_url, dibuat_pada
FROM public.profiles;

ALTER VIEW public.public_profiles SET (security_invoker = false);
GRANT SELECT ON public.public_profiles TO anon, authenticated;

-- =============================================================================
-- 2. Kebijakan RLS: categories & kecamatan
-- =============================================================================
DROP POLICY IF EXISTS "categories_select_public" ON public.categories;
CREATE POLICY "categories_select_public"
  ON public.categories
  FOR SELECT
  USING (true);

DROP POLICY IF EXISTS "categories_admin_write" ON public.categories;
CREATE POLICY "categories_admin_write"
  ON public.categories
  FOR ALL
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "kecamatan_select_public" ON public.kecamatan;
CREATE POLICY "kecamatan_select_public"
  ON public.kecamatan
  FOR SELECT
  USING (true);

DROP POLICY IF EXISTS "kecamatan_admin_write" ON public.kecamatan;
CREATE POLICY "kecamatan_admin_write"
  ON public.kecamatan
  FOR ALL
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- =============================================================================
-- 3. Kebijakan RLS: listings
-- PRD: "Listing aktif dan terjual bisa dibaca publik, listing diturunkan hanya
--       bisa dibaca pemilik dan admin. Penjual hanya bisa menulis listing miliknya."
-- =============================================================================
DROP POLICY IF EXISTS "listings_select_policy" ON public.listings;
CREATE POLICY "listings_select_policy"
  ON public.listings
  FOR SELECT
  USING (
    (status = 'aktif' AND tayang_sampai > now())
    OR status = 'terjual'
    OR auth.uid() = seller_id
    OR public.is_admin()
  );

DROP POLICY IF EXISTS "listings_insert_seller" ON public.listings;
CREATE POLICY "listings_insert_seller"
  ON public.listings
  FOR INSERT
  WITH CHECK (
    auth.uid() = seller_id
    AND status = 'aktif'
  );

DROP POLICY IF EXISTS "listings_update_seller" ON public.listings;
CREATE POLICY "listings_update_seller"
  ON public.listings
  FOR UPDATE
  USING (
    auth.uid() = seller_id
    AND status <> 'diturunkan'
  )
  WITH CHECK (
    auth.uid() = seller_id
    AND status IN ('aktif', 'terjual', 'kedaluwarsa')
  );

DROP POLICY IF EXISTS "listings_update_admin" ON public.listings;
CREATE POLICY "listings_update_admin"
  ON public.listings
  FOR UPDATE
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "listings_delete_owner_or_admin" ON public.listings;
CREATE POLICY "listings_delete_owner_or_admin"
  ON public.listings
  FOR DELETE
  USING (auth.uid() = seller_id OR public.is_admin());

-- =============================================================================
-- 4. Kebijakan RLS: listing_images
-- =============================================================================
DROP POLICY IF EXISTS "listing_images_select_policy" ON public.listing_images;
CREATE POLICY "listing_images_select_policy"
  ON public.listing_images
  FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.listings l
      WHERE l.id = listing_id
        AND (
          (l.status = 'aktif' AND l.tayang_sampai > now())
          OR l.status = 'terjual'
          OR l.seller_id = auth.uid()
          OR public.is_admin()
        )
    )
  );

DROP POLICY IF EXISTS "listing_images_insert_owner_or_admin" ON public.listing_images;
CREATE POLICY "listing_images_insert_owner_or_admin"
  ON public.listing_images
  FOR INSERT
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.listings l
      WHERE l.id = listing_id
        AND (l.seller_id = auth.uid() OR public.is_admin())
    )
  );

DROP POLICY IF EXISTS "listing_images_update_owner_or_admin" ON public.listing_images;
CREATE POLICY "listing_images_update_owner_or_admin"
  ON public.listing_images
  FOR UPDATE
  USING (
    EXISTS (
      SELECT 1 FROM public.listings l
      WHERE l.id = listing_id
        AND (l.seller_id = auth.uid() OR public.is_admin())
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.listings l
      WHERE l.id = listing_id
        AND (l.seller_id = auth.uid() OR public.is_admin())
    )
  );

DROP POLICY IF EXISTS "listing_images_delete_owner_or_admin" ON public.listing_images;
CREATE POLICY "listing_images_delete_owner_or_admin"
  ON public.listing_images
  FOR DELETE
  USING (
    EXISTS (
      SELECT 1 FROM public.listings l
      WHERE l.id = listing_id
        AND (l.seller_id = auth.uid() OR public.is_admin())
    )
  );

-- =============================================================================
-- 5. Kebijakan RLS: reports
-- PRD: "Laporan bisa dibuat publik tanpa akun, hanya admin yang bisa membaca daftar laporan."
-- =============================================================================
DROP POLICY IF EXISTS "reports_insert_public" ON public.reports;
CREATE POLICY "reports_insert_public"
  ON public.reports
  FOR INSERT
  WITH CHECK (true);

DROP POLICY IF EXISTS "reports_select_admin" ON public.reports;
CREATE POLICY "reports_select_admin"
  ON public.reports
  FOR SELECT
  USING (public.is_admin());

DROP POLICY IF EXISTS "reports_update_admin" ON public.reports;
CREATE POLICY "reports_update_admin"
  ON public.reports
  FOR UPDATE
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "reports_delete_admin" ON public.reports;
CREATE POLICY "reports_delete_admin"
  ON public.reports
  FOR DELETE
  USING (public.is_admin());

-- =============================================================================
-- 6. Kebijakan RLS: wa_clicks
-- =============================================================================
DROP POLICY IF EXISTS "wa_clicks_insert_public" ON public.wa_clicks;
CREATE POLICY "wa_clicks_insert_public"
  ON public.wa_clicks
  FOR INSERT
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.listings l
      WHERE l.id = listing_id
        AND l.status = 'aktif'
        AND l.tayang_sampai > now()
    )
  );

DROP POLICY IF EXISTS "wa_clicks_select_owner_or_admin" ON public.wa_clicks;
CREATE POLICY "wa_clicks_select_owner_or_admin"
  ON public.wa_clicks
  FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.listings l
      WHERE l.id = listing_id
        AND (l.seller_id = auth.uid() OR public.is_admin())
    )
  );

-- =============================================================================
-- 7. RPC aman untuk mencatat klik WhatsApp & membangun tautan wa.me
--    Menjaga agar kolom profiles.whatsapp tidak terbuka di query publik.
-- =============================================================================
CREATE OR REPLACE FUNCTION public.record_wa_click(p_listing_id uuid)
RETURNS TABLE (
  wa_base_url text,
  judul text,
  harga bigint,
  slug text
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_whatsapp text;
  v_judul text;
  v_harga bigint;
  v_slug text;
BEGIN
  SELECT p.whatsapp, l.judul, l.harga, l.slug
  INTO v_whatsapp, v_judul, v_harga, v_slug
  FROM public.listings l
  JOIN public.profiles p ON p.id = l.seller_id
  WHERE l.id = p_listing_id
    AND l.status = 'aktif'
    AND l.tayang_sampai > now();

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Listing tidak ditemukan atau tidak aktif';
  END IF;

  INSERT INTO public.wa_clicks (listing_id)
  VALUES (p_listing_id);

  RETURN QUERY SELECT
    ('https://wa.me/' || v_whatsapp)::text AS wa_base_url,
    v_judul AS judul,
    v_harga AS harga,
    v_slug AS slug;
END;
$$;

GRANT EXECUTE ON FUNCTION public.record_wa_click(uuid) TO anon, authenticated;

-- =============================================================================
-- 8. Supabase Storage: Bucket listing-images & Kebijakan RLS
-- =============================================================================
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'listing-images',
  'listing-images',
  true,
  524288, -- batas keamanan server 512 KB (klien mengompresi < 300 KB)
  ARRAY['image/webp', 'image/jpeg', 'image/png']
)
ON CONFLICT (id) DO UPDATE
SET public = true,
    file_size_limit = 524288,
    allowed_mime_types = ARRAY['image/webp', 'image/jpeg', 'image/png'];

DROP POLICY IF EXISTS "listing_images_storage_public_read" ON storage.objects;
CREATE POLICY "listing_images_storage_public_read"
  ON storage.objects
  FOR SELECT
  USING (bucket_id = 'listing-images');

DROP POLICY IF EXISTS "listing_images_storage_auth_insert" ON storage.objects;
CREATE POLICY "listing_images_storage_auth_insert"
  ON storage.objects
  FOR INSERT
  TO authenticated
  WITH CHECK (
    bucket_id = 'listing-images'
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

DROP POLICY IF EXISTS "listing_images_storage_auth_update" ON storage.objects;
CREATE POLICY "listing_images_storage_auth_update"
  ON storage.objects
  FOR UPDATE
  TO authenticated
  USING (
    bucket_id = 'listing-images'
    AND ((storage.foldername(name))[1] = auth.uid()::text OR public.is_admin())
  );

DROP POLICY IF EXISTS "listing_images_storage_auth_delete" ON storage.objects;
CREATE POLICY "listing_images_storage_auth_delete"
  ON storage.objects
  FOR DELETE
  TO authenticated
  USING (
    bucket_id = 'listing-images'
    AND ((storage.foldername(name))[1] = auth.uid()::text OR public.is_admin())
  );

-- =============================================================================
-- Pasa Prelove â€” 003: Data Awal Kategori & 11 Kecamatan Kota Padang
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

-- =============================================================================
-- Pasa Prelove â€” 004: Rating Penjual Berbasis Kode Transaksi & Super Admin
-- Jalankan sesudah 001, 002, dan 003 di Supabase SQL Editor.
-- =============================================================================

-- 1. Kolom role (seller, admin, super_admin) dan status aktif akun pada profiles
ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS role text NOT NULL DEFAULT 'seller',
  ADD COLUMN IF NOT EXISTS is_active boolean NOT NULL DEFAULT true;

-- Perluas constraint peran lama agar selaras dengan kolom role baru
ALTER TABLE public.profiles DROP CONSTRAINT IF EXISTS profiles_peran_check;
ALTER TABLE public.profiles DROP CONSTRAINT IF EXISTS profiles_role_check;

UPDATE public.profiles
SET role = peran
WHERE peran IN ('seller', 'admin', 'super_admin')
  AND role <> peran;

ALTER TABLE public.profiles
  ADD CONSTRAINT profiles_role_check CHECK (role IN ('seller', 'admin', 'super_admin')),
  ADD CONSTRAINT profiles_peran_check CHECK (peran IN ('seller', 'admin', 'super_admin'));

-- Jaga kolom role dan peran selalu sinkron
CREATE OR REPLACE FUNCTION public.sync_profile_role_peran()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    IF NEW.role IS NOT NULL AND NEW.role <> 'seller' THEN
      NEW.peran := NEW.role;
    ELSIF NEW.peran IS NOT NULL THEN
      NEW.role := NEW.peran;
    END IF;
  ELSE
    IF NEW.role IS DISTINCT FROM OLD.role THEN
      NEW.peran := NEW.role;
    ELSIF NEW.peran IS DISTINCT FROM OLD.peran THEN
      NEW.role := NEW.peran;
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_sync_profile_role ON public.profiles;
CREATE TRIGGER trg_sync_profile_role
  BEFORE INSERT OR UPDATE ON public.profiles
  FOR EACH ROW
  EXECUTE FUNCTION public.sync_profile_role_peran();

-- Perbarui trigger pendaftaran pengguna baru agar menyertakan kolom role & is_active
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_nama text;
  v_whatsapp text;
  v_kecamatan text;
BEGIN
  v_nama := COALESCE(NULLIF(trim(NEW.raw_user_meta_data ->> 'nama'), ''), split_part(NEW.email, '@', 1));
  v_whatsapp := COALESCE(NULLIF(regexp_replace(COALESCE(NEW.raw_user_meta_data ->> 'whatsapp', ''), '[^0-9]', '', 'g'), ''), '628000000000');
  IF v_whatsapp !~ '^62[0-9]{8,14}$' THEN
    v_whatsapp := '628000000000';
  END IF;
  v_kecamatan := COALESCE(NULLIF(trim(NEW.raw_user_meta_data ->> 'kecamatan'), ''), 'Padang Barat');

  INSERT INTO public.profiles (id, nama, whatsapp, kecamatan, peran, role, is_active)
  VALUES (NEW.id, v_nama, v_whatsapp, v_kecamatan, 'seller', 'seller', true)
  ON CONFLICT (id) DO NOTHING;

  RETURN NEW;
END;
$$;

-- 2. Helper fungsi peran admin & super_admin
CREATE OR REPLACE FUNCTION public.is_super_admin()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.profiles
    WHERE id = auth.uid()
      AND role = 'super_admin'
      AND is_active = true
  );
$$;

CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.profiles
    WHERE id = auth.uid()
      AND role IN ('admin', 'super_admin')
      AND is_active = true
  );
$$;

-- Helper SECURITY DEFINER agar pengunjung publik (anon) bisa mengecek apakah penjual aktif
-- tanpa terhalang RLS privat pada tabel profiles
CREATE OR REPLACE FUNCTION public.is_active_seller(p_seller_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.profiles
    WHERE id = p_seller_id
      AND is_active = true
      AND role = 'seller'
  );
$$;

GRANT EXECUTE ON FUNCTION public.is_active_seller(uuid) TO anon, authenticated;

-- 3. Tabel transaction_codes & ratings
CREATE TABLE IF NOT EXISTS public.transaction_codes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  listing_id uuid NOT NULL UNIQUE REFERENCES public.listings(id) ON DELETE CASCADE,
  seller_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  code text NOT NULL UNIQUE,
  used_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  used_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.ratings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  listing_id uuid NOT NULL REFERENCES public.listings(id) ON DELETE CASCADE,
  seller_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  rater_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  score integer NOT NULL CHECK (score >= 1 AND score <= 5),
  komentar text,
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT ratings_listing_rater_unique UNIQUE (listing_id, rater_id),
  CONSTRAINT ratings_no_self_rating CHECK (rater_id <> seller_id)
);

CREATE INDEX IF NOT EXISTS idx_transaction_codes_seller_id ON public.transaction_codes (seller_id);
CREATE INDEX IF NOT EXISTS idx_transaction_codes_code ON public.transaction_codes (code);
CREATE INDEX IF NOT EXISTS idx_ratings_seller_id ON public.ratings (seller_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_ratings_listing_id ON public.ratings (listing_id);

-- 4. Perbarui view public_profiles agar menyertakan rata-rata bintang & jumlah ulasan
DROP VIEW IF EXISTS public.public_profiles;
CREATE VIEW public.public_profiles AS
SELECT
  p.id,
  p.nama,
  p.kecamatan,
  p.foto_url,
  p.dibuat_pada,
  COALESCE(ROUND(AVG(r.score)::numeric, 1), 0)::float8 AS avg_rating,
  COUNT(r.id)::integer AS rating_count
FROM public.profiles p
LEFT JOIN public.ratings r ON r.seller_id = p.id
WHERE p.is_active = true
GROUP BY p.id, p.nama, p.kecamatan, p.foto_url, p.dibuat_pada;

ALTER VIEW public.public_profiles SET (security_invoker = false);
GRANT SELECT ON public.public_profiles TO anon, authenticated;

-- 5. Kebijakan RLS terbaru untuk profiles, listings, transaction_codes, dan ratings
ALTER TABLE public.transaction_codes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ratings ENABLE ROW LEVEL SECURITY;

-- Profiles: pemilik bisa baca/ubah miliknya (tanpa menaikkan role sendiri), admin & super_admin bisa kelola
DROP POLICY IF EXISTS "profiles_insert_own" ON public.profiles;
CREATE POLICY "profiles_insert_own"
  ON public.profiles
  FOR INSERT
  WITH CHECK (auth.uid() = id AND role = 'seller' AND is_active = true);

DROP POLICY IF EXISTS "profiles_update_own" ON public.profiles;
CREATE POLICY "profiles_update_own"
  ON public.profiles
  FOR UPDATE
  USING (auth.uid() = id OR public.is_admin())
  WITH CHECK (
    (
      auth.uid() = id
      AND role = (SELECT p.role FROM public.profiles p WHERE p.id = auth.uid())
      AND is_active = (SELECT p.is_active FROM public.profiles p WHERE p.id = auth.uid())
    )
    OR public.is_super_admin()
    OR (public.is_admin() AND role <> 'super_admin')
  );

-- Listings: listing diturunkan tidak bisa dibaca publik; penjual nonaktif tidak tampil ke publik
DROP POLICY IF EXISTS "listings_select_policy" ON public.listings;
CREATE POLICY "listings_select_policy"
  ON public.listings
  FOR SELECT
  USING (
    (
      ((status = 'aktif' AND tayang_sampai > now()) OR status = 'terjual')
      AND public.is_active_seller(seller_id)
    )
    OR auth.uid() = seller_id
    OR public.is_admin()
  );

DROP POLICY IF EXISTS "listings_insert_seller" ON public.listings;
CREATE POLICY "listings_insert_seller"
  ON public.listings
  FOR INSERT
  WITH CHECK (
    auth.uid() = seller_id
    AND status = 'aktif'
    AND EXISTS (
      SELECT 1 FROM public.profiles p
      WHERE p.id = auth.uid() AND p.is_active = true
    )
  );

DROP POLICY IF EXISTS "listings_update_seller" ON public.listings;
CREATE POLICY "listings_update_seller"
  ON public.listings
  FOR UPDATE
  USING (
    auth.uid() = seller_id
    AND status <> 'diturunkan'
    AND EXISTS (
      SELECT 1 FROM public.profiles p
      WHERE p.id = auth.uid() AND p.is_active = true
    )
  )
  WITH CHECK (
    auth.uid() = seller_id
    AND status IN ('aktif', 'terjual', 'kedaluwarsa')
  );

DROP POLICY IF EXISTS "listings_update_admin" ON public.listings;
CREATE POLICY "listings_update_admin"
  ON public.listings
  FOR UPDATE
  USING (public.is_admin() OR public.is_super_admin())
  WITH CHECK (public.is_admin() OR public.is_super_admin());

DROP POLICY IF EXISTS "listings_delete_owner_or_admin" ON public.listings;
CREATE POLICY "listings_delete_owner_or_admin"
  ON public.listings
  FOR DELETE
  USING (auth.uid() = seller_id OR public.is_admin() OR public.is_super_admin());

-- Transaction codes: hanya pemilik listing (penjual) dan admin/super_admin yang bisa membaca kode
DROP POLICY IF EXISTS "transaction_codes_select_seller_or_admin" ON public.transaction_codes;
CREATE POLICY "transaction_codes_select_seller_or_admin"
  ON public.transaction_codes
  FOR SELECT
  USING (auth.uid() = seller_id OR public.is_admin());

-- Ratings: semua orang bisa membaca; insert hanya lewat fungsi kode transaksi valid;
-- update/delete oleh rater sendiri atau super_admin (serta delete oleh admin di panel /admin)
DROP POLICY IF EXISTS "ratings_select_public" ON public.ratings;
CREATE POLICY "ratings_select_public"
  ON public.ratings
  FOR SELECT
  USING (true);

DROP POLICY IF EXISTS "ratings_update_rater_or_super_admin" ON public.ratings;
CREATE POLICY "ratings_update_rater_or_super_admin"
  ON public.ratings
  FOR UPDATE
  USING (auth.uid() = rater_id OR public.is_super_admin())
  WITH CHECK (auth.uid() = rater_id OR public.is_super_admin());

DROP POLICY IF EXISTS "ratings_delete_rater_or_admin" ON public.ratings;
CREATE POLICY "ratings_delete_rater_or_admin"
  ON public.ratings
  FOR DELETE
  USING (auth.uid() = rater_id OR public.is_admin() OR public.is_super_admin());

-- 6. RPC: Tandai listing terjual & buat satu kode transaksi unik untuk pembeli
CREATE OR REPLACE FUNCTION public.mark_listing_sold_with_code(p_listing_id uuid)
RETURNS TABLE (
  listing_id uuid,
  slug text,
  code text
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_user_id uuid := auth.uid();
  v_seller_id uuid;
  v_slug text;
  v_status text;
  v_existing_code text;
  v_new_code text;
  v_chars constant text := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  i integer;
BEGIN
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'Anda harus masuk terlebih dahulu.';
  END IF;

  SELECT l.seller_id, l.slug, l.status
  INTO v_seller_id, v_slug, v_status
  FROM public.listings l
  WHERE l.id = p_listing_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Listing tidak ditemukan.';
  END IF;

  IF v_seller_id <> v_user_id AND NOT public.is_super_admin() THEN
    RAISE EXCEPTION 'Anda tidak berhak mengubah listing milik penjual lain.';
  END IF;

  IF v_status = 'diturunkan' AND NOT public.is_admin() THEN
    RAISE EXCEPTION 'Listing yang diturunkan admin tidak dapat diubah.';
  END IF;

  UPDATE public.listings
  SET status = 'terjual'
  WHERE id = p_listing_id;

  SELECT tc.code INTO v_existing_code
  FROM public.transaction_codes tc
  WHERE tc.listing_id = p_listing_id;

  IF v_existing_code IS NOT NULL THEN
    RETURN QUERY SELECT p_listing_id, v_slug, v_existing_code;
    RETURN;
  END IF;

  LOOP
    v_new_code := 'PP-';
    FOR i IN 1..6 LOOP
      v_new_code := v_new_code || substr(v_chars, floor(random() * length(v_chars) + 1)::int, 1);
    END LOOP;

    EXIT WHEN NOT EXISTS (
      SELECT 1 FROM public.transaction_codes tc WHERE tc.code = v_new_code
    );
  END LOOP;

  INSERT INTO public.transaction_codes (listing_id, seller_id, code)
  VALUES (p_listing_id, v_seller_id, v_new_code);

  RETURN QUERY SELECT p_listing_id, v_slug, v_new_code;
END;
$$;

GRANT EXECUTE ON FUNCTION public.mark_listing_sold_with_code(uuid) TO authenticated;

-- 7. RPC: Pembeli menukarkan kode transaksi untuk memberi rating penjual
CREATE OR REPLACE FUNCTION public.submit_rating_with_code(
  p_code text,
  p_score integer,
  p_komentar text DEFAULT NULL
)
RETURNS TABLE (
  rating_id uuid,
  seller_id uuid,
  listing_id uuid
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_rater_id uuid := auth.uid();
  v_clean_code text;
  v_tc public.transaction_codes%ROWTYPE;
  v_new_rating_id uuid;
BEGIN
  IF v_rater_id IS NULL THEN
    RAISE EXCEPTION 'Silakan masuk terlebih dahulu untuk memberi rating.';
  END IF;

  IF NOT EXISTS (SELECT 1 FROM public.profiles p WHERE p.id = v_rater_id AND p.is_active = true) THEN
    RAISE EXCEPTION 'Akun Anda tidak aktif atau profil belum lengkap.';
  END IF;

  IF p_score IS NULL OR p_score < 1 OR p_score > 5 THEN
    RAISE EXCEPTION 'Skor bintang wajib bernilai antara 1 sampai 5.';
  END IF;

  v_clean_code := upper(trim(COALESCE(p_code, '')));
  IF v_clean_code = '' THEN
    RAISE EXCEPTION 'Kode transaksi wajib diisi.';
  END IF;

  SELECT *
  INTO v_tc
  FROM public.transaction_codes tc
  WHERE upper(tc.code) = v_clean_code
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Kode transaksi tidak valid.';
  END IF;

  IF v_tc.used_by IS NOT NULL OR v_tc.used_at IS NOT NULL THEN
    RAISE EXCEPTION 'Kode transaksi ini sudah pernah digunakan.';
  END IF;

  IF v_tc.seller_id = v_rater_id THEN
    RAISE EXCEPTION 'Penjual tidak dapat memberi rating untuk dirinya sendiri.';
  END IF;

  IF EXISTS (
    SELECT 1
    FROM public.ratings r
    WHERE r.listing_id = v_tc.listing_id
      AND r.rater_id = v_rater_id
  ) THEN
    RAISE EXCEPTION 'Anda sudah memberi ulasan untuk barang ini.';
  END IF;

  UPDATE public.transaction_codes
  SET used_by = v_rater_id,
      used_at = now()
  WHERE id = v_tc.id;

  INSERT INTO public.ratings (listing_id, seller_id, rater_id, score, komentar)
  VALUES (
    v_tc.listing_id,
    v_tc.seller_id,
    v_rater_id,
    p_score,
    NULLIF(trim(COALESCE(p_komentar, '')), '')
  )
  RETURNING id INTO v_new_rating_id;

  RETURN QUERY SELECT v_new_rating_id, v_tc.seller_id, v_tc.listing_id;
END;
$$;

GRANT EXECUTE ON FUNCTION public.submit_rating_with_code(text, integer, text) TO authenticated;

-- =============================================================================
-- Pasa Prelove â€” 005: Pisahkan Murni Admin & Perbaiki Akses Baca Publik (Anon) Listing
-- =============================================================================

-- 1. Helper SECURITY DEFINER agar pengunjung tanpa login (browser lain / anon)
--    dapat mengecek status aktif penjual tanpa terblokir RLS privat tabel profiles
CREATE OR REPLACE FUNCTION public.is_active_seller(p_seller_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.profiles
    WHERE id = p_seller_id
      AND is_active = true
      AND role = 'seller'
  );
$$;

GRANT EXECUTE ON FUNCTION public.is_active_seller(uuid) TO anon, authenticated;

-- 2. Pastikan hanya akun ber-role 'seller' yang tampil sebagai profil publik penjual
DROP VIEW IF EXISTS public.public_profiles;
CREATE VIEW public.public_profiles AS
SELECT
  p.id,
  p.nama,
  p.kecamatan,
  p.foto_url,
  p.dibuat_pada,
  COALESCE(ROUND(AVG(r.score)::numeric, 1), 0)::float8 AS avg_rating,
  COUNT(r.id)::integer AS rating_count
FROM public.profiles p
LEFT JOIN public.ratings r ON r.seller_id = p.id
WHERE p.is_active = true
  AND p.role = 'seller'
GROUP BY p.id, p.nama, p.kecamatan, p.foto_url, p.dibuat_pada;

ALTER VIEW public.public_profiles SET (security_invoker = false);
GRANT SELECT ON public.public_profiles TO anon, authenticated;

-- 3. Perbaiki policy SELECT listings agar browser publik (anon) bisa membaca listing aktif
DROP POLICY IF EXISTS "listings_select_policy" ON public.listings;
CREATE POLICY "listings_select_policy"
  ON public.listings
  FOR SELECT
  USING (
    (
      ((status = 'aktif' AND tayang_sampai > now()) OR status = 'terjual')
      AND public.is_active_seller(seller_id)
    )
    OR auth.uid() = seller_id
    OR public.is_admin()
  );

-- 4. Pastikan hanya akun ber-role 'seller' aktif yang boleh membuat listing baru
DROP POLICY IF EXISTS "listings_insert_seller" ON public.listings;
CREATE POLICY "listings_insert_seller"
  ON public.listings
  FOR INSERT
  WITH CHECK (
    auth.uid() = seller_id
    AND status = 'aktif'
    AND public.is_active_seller(auth.uid())
  );

-- =============================================================================
-- Pasa Prelove â€” 006: Tabel Donasi, RLS, & Fungsi Papan Dukungan (Leaderboard)
-- =============================================================================

-- 1. Tabel donations
CREATE TABLE IF NOT EXISTS public.donations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  donor_name text NOT NULL CHECK (char_length(trim(donor_name)) >= 1),
  amount bigint NOT NULL CHECK (amount > 0),
  message text,
  source text NOT NULL DEFAULT 'qris' CHECK (source IN ('saweria', 'sociabuzz', 'qris', 'lainnya')),
  is_anonymous boolean NOT NULL DEFAULT false,
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'verified', 'rejected')),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_donations_status_created
  ON public.donations (status, created_at DESC);

-- 2. Row Level Security (RLS)
ALTER TABLE public.donations ENABLE ROW LEVEL SECURITY;

-- Publik hanya bisa membaca donasi berstatus verified; admin & super_admin bisa membaca semua
DROP POLICY IF EXISTS "donations_select_verified_or_admin" ON public.donations;
CREATE POLICY "donations_select_verified_or_admin"
  ON public.donations
  FOR SELECT
  USING (status = 'verified' OR public.is_admin());

-- Publik hanya bisa mengirim konfirmasi berstatus pending; admin & super_admin bisa menambah langsung verified
DROP POLICY IF EXISTS "donations_insert_pending_or_admin" ON public.donations;
CREATE POLICY "donations_insert_pending_or_admin"
  ON public.donations
  FOR INSERT
  WITH CHECK (
    status = 'pending'
    OR public.is_admin()
  );

-- Perubahan status (verifikasi / tolak) dan hapus hanya oleh admin & super_admin
DROP POLICY IF EXISTS "donations_update_admin" ON public.donations;
CREATE POLICY "donations_update_admin"
  ON public.donations
  FOR UPDATE
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "donations_delete_admin" ON public.donations;
CREATE POLICY "donations_delete_admin"
  ON public.donations
  FOR DELETE
  USING (public.is_admin());

-- 3. Fungsi RPC Papan Dukungan (Top 10 Donatur Terverifikasi)
--    Mengelompokkan total donasi per donatur, menyamarkan nama menjadi 'Anonim'
--    bila is_anonymous = true agar nama asli pengirim anonim tetap terjaga.
CREATE OR REPLACE FUNCTION public.get_donation_leaderboard(p_limit integer DEFAULT 10)
RETURNS TABLE (
  rank integer,
  display_name text,
  total_amount bigint,
  latest_message text,
  donation_count integer
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  WITH verified_rows AS (
    SELECT
      id,
      CASE
        WHEN is_anonymous OR lower(trim(donor_name)) = 'anonim' THEN 'Anonim'
        ELSE trim(donor_name)
      END AS shown_name,
      CASE
        WHEN is_anonymous AND lower(trim(donor_name)) NOT IN ('', 'anonim')
          THEN 'anon:' || lower(trim(donor_name))
        WHEN is_anonymous OR lower(trim(donor_name)) = 'anonim'
          THEN 'anon-row:' || id::text
        ELSE 'named:' || lower(trim(donor_name))
      END AS group_key,
      amount,
      NULLIF(trim(COALESCE(message, '')), '') AS clean_message,
      created_at
    FROM public.donations
    WHERE status = 'verified'
  ),
  grouped AS (
    SELECT
      group_key,
      (ARRAY_AGG(shown_name ORDER BY created_at DESC))[1] AS display_name,
      SUM(amount)::bigint AS total_amount,
      (ARRAY_AGG(clean_message ORDER BY created_at DESC) FILTER (WHERE clean_message IS NOT NULL))[1] AS latest_message,
      COUNT(*)::integer AS donation_count,
      MAX(created_at) AS last_donated_at
    FROM verified_rows
    GROUP BY group_key
  )
  SELECT
    ROW_NUMBER() OVER (ORDER BY g.total_amount DESC, g.last_donated_at DESC)::integer AS rank,
    g.display_name,
    g.total_amount,
    g.latest_message,
    g.donation_count
  FROM grouped g
  ORDER BY g.total_amount DESC, g.last_donated_at DESC
  LIMIT GREATEST(1, LEAST(COALESCE(p_limit, 10), 50));
$$;

GRANT EXECUTE ON FUNCTION public.get_donation_leaderboard(integer) TO anon, authenticated;

