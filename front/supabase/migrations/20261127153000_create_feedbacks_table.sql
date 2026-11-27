-- ============================================================
-- Migration: Create Feedbacks Table
-- File: supabase/migrations/20261127153000_create_feedbacks_table.sql
-- ============================================================

CREATE TABLE IF NOT EXISTS public.feedbacks (
  id            uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  is_anonymous  boolean NOT NULL DEFAULT true,
  sender_name   text NOT NULL DEFAULT 'Anonymous',
  kritik        text,
  saran         text,
  ide           text,
  created_at    timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT feedbacks_has_content CHECK (
    coalesce(nullif(btrim(kritik), ''), nullif(btrim(saran), ''), nullif(btrim(ide), '')) IS NOT NULL
  )
);

-- Index untuk sorting terbaru di admin
CREATE INDEX IF NOT EXISTS feedbacks_created_at_idx
  ON public.feedbacks (created_at DESC);

-- RLS
ALTER TABLE public.feedbacks ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Public insert feedbacks" ON public.feedbacks;
CREATE POLICY "Public insert feedbacks"
  ON public.feedbacks FOR INSERT
  TO anon, authenticated
  WITH CHECK (true);

DROP POLICY IF EXISTS "Admin read all feedbacks" ON public.feedbacks;
CREATE POLICY "Admin read all feedbacks"
  ON public.feedbacks FOR SELECT
  TO authenticated
  USING (public.is_admin());

DROP POLICY IF EXISTS "Admin delete feedbacks" ON public.feedbacks;
CREATE POLICY "Admin delete feedbacks"
  ON public.feedbacks FOR DELETE
  TO authenticated
  USING (public.is_admin());
