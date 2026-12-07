-- =============================================================================
-- Pasa Prelove — 009: Integrasi Admin Operator (admin_logs & metadata donasi)
-- =============================================================================

-- 1. Tabel admin_logs (jejak audit aksi moderasi & verifikasi donasi)
CREATE TABLE IF NOT EXISTS public.admin_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  actor text NOT NULL CHECK (char_length(trim(actor)) >= 1),
  action text NOT NULL CHECK (char_length(trim(action)) >= 1),
  target_type text NOT NULL CHECK (char_length(trim(target_type)) >= 1),
  target_id text,
  reason text,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_admin_logs_created_at
  ON public.admin_logs (created_at DESC);

CREATE INDEX IF NOT EXISTS idx_admin_logs_target
  ON public.admin_logs (target_type, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_admin_logs_actor
  ON public.admin_logs (actor, created_at DESC);

-- 2. RLS admin_logs: hanya admin & super_admin yang bisa membaca & menulis
--    (Operator memakai service role otomatis bisa menulis lewat bypass RLS)
ALTER TABLE public.admin_logs ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "admin_logs_select_admin" ON public.admin_logs;
CREATE POLICY "admin_logs_select_admin"
  ON public.admin_logs
  FOR SELECT
  USING (public.is_admin());

DROP POLICY IF EXISTS "admin_logs_insert_admin" ON public.admin_logs;
CREATE POLICY "admin_logs_insert_admin"
  ON public.admin_logs
  FOR INSERT
  WITH CHECK (public.is_admin());

-- 3. Perluasan kolom tabel donations: raw_payload, verified_by, verified_at
ALTER TABLE public.donations
  ADD COLUMN IF NOT EXISTS raw_payload jsonb,
  ADD COLUMN IF NOT EXISTS verified_by text,
  ADD COLUMN IF NOT EXISTS verified_at timestamptz;

-- 4. Trigger otomatis: pastikan verified_at & verified_by selalu terisi
--    saat status donasi berubah menjadi 'verified', baik dari panel admin maupun operator
CREATE OR REPLACE FUNCTION public.set_donation_verified_metadata()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  IF NEW.status = 'verified' THEN
    IF TG_OP = 'INSERT' OR OLD.status IS DISTINCT FROM 'verified' THEN
      NEW.verified_at := COALESCE(NEW.verified_at, now());
      NEW.verified_by := COALESCE(NULLIF(trim(NEW.verified_by), ''), 'operator');
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_donations_set_verified_meta ON public.donations;
CREATE TRIGGER trg_donations_set_verified_meta
  BEFORE INSERT OR UPDATE ON public.donations
  FOR EACH ROW
  EXECUTE FUNCTION public.set_donation_verified_metadata();
