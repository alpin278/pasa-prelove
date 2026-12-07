-- =============================================================================
-- Pasa Prelove — 002: Row Level Security (RLS), Public Profiles View, RPC WA, & Storage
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
