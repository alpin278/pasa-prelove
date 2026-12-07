-- =============================================================================
-- Pasa Prelove — 004: Rating Penjual Berbasis Kode Transaksi & Super Admin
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
