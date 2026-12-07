-- =============================================================================
-- Pasa Prelove — 005: Pisahkan Murni Admin & Perbaiki Akses Baca Publik (Anon) Listing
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
