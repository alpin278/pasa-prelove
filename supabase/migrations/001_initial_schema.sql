-- =============================================================================
-- Pasa Prelove — 001: Skema Database Awal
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
