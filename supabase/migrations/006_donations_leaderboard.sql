-- =============================================================================
-- Pasa Prelove — 006: Tabel Donasi, RLS, & Fungsi Papan Dukungan (Leaderboard)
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
