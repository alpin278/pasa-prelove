-- =============================================================================
-- Pasa Prelove — 008: Tabel Saran & Masukan untuk Admin (feedbacks)
-- =============================================================================

CREATE TABLE IF NOT EXISTS public.feedbacks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  sender_name text NOT NULL DEFAULT 'Anonim',
  contact text,
  category text NOT NULL DEFAULT 'saran' CHECK (category IN ('saran', 'bug', 'pertanyaan', 'lainnya')),
  message text NOT NULL CHECK (char_length(trim(message)) >= 5 AND char_length(message) <= 1000),
  status text NOT NULL DEFAULT 'baru' CHECK (status IN ('baru', 'dibaca', 'selesai')),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_feedbacks_status_created
  ON public.feedbacks (status, created_at DESC);

ALTER TABLE public.feedbacks ENABLE ROW LEVEL SECURITY;

-- Publik hanya bisa mengirim saran baru; tidak bisa membaca saran milik orang lain
DROP POLICY IF EXISTS "feedbacks_insert_public" ON public.feedbacks;
CREATE POLICY "feedbacks_insert_public"
  ON public.feedbacks
  FOR INSERT
  WITH CHECK (status = 'baru');

-- Hanya admin & super_admin yang bisa membaca, mengubah status, atau menghapus saran
DROP POLICY IF EXISTS "feedbacks_select_admin" ON public.feedbacks;
CREATE POLICY "feedbacks_select_admin"
  ON public.feedbacks
  FOR SELECT
  USING (public.is_admin());

DROP POLICY IF EXISTS "feedbacks_update_admin" ON public.feedbacks;
CREATE POLICY "feedbacks_update_admin"
  ON public.feedbacks
  FOR UPDATE
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "feedbacks_delete_admin" ON public.feedbacks;
CREATE POLICY "feedbacks_delete_admin"
  ON public.feedbacks
  FOR DELETE
  USING (public.is_admin());
