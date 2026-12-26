-- AC-04.2: Tabel event_checkins terpisah dari attendances lama
-- Tamu tidak masuk tabel attendances Open Mic; satu check-in per pendaftaran terkonfirmasi.

CREATE TABLE IF NOT EXISTS public.event_checkins (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  registration_id uuid NOT NULL UNIQUE REFERENCES public.event_registrations(id) ON DELETE CASCADE,
  event_id uuid NOT NULL REFERENCES public.events(id) ON DELETE CASCADE,
  checked_in_by uuid REFERENCES public.members(id) ON DELETE SET NULL,
  method text NOT NULL DEFAULT 'manual' CHECK (method IN ('manual', 'qr')),
  checked_in_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_event_checkins_event
  ON public.event_checkins (event_id, checked_in_at DESC);

ALTER TABLE public.event_checkins ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON public.event_checkins FROM anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.event_checkins TO authenticated;

CREATE POLICY "Admins can manage event checkins"
  ON public.event_checkins
  FOR ALL
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());
