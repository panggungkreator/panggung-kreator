-- AC-02.2: Tabel event_registrations (pendaftaran acara tanpa mewajibkan akun member)
-- Satu pendaftaran aktif (held/confirmed) per acara dan identitas terverifikasi.

CREATE TABLE IF NOT EXISTS public.event_registrations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  event_id uuid NOT NULL REFERENCES public.events(id) ON DELETE CASCADE,
  ticket_type_id uuid NOT NULL REFERENCES public.event_ticket_types(id) ON DELETE RESTRICT,
  member_id uuid REFERENCES public.members(id) ON DELETE SET NULL,
  registration_mode text NOT NULL CHECK (registration_mode IN ('guest', 'enroll', 'existing', 'verify')),
  full_name text NOT NULL CHECK (char_length(trim(full_name)) > 0),
  email_normalized text NOT NULL CHECK (char_length(trim(email_normalized)) > 0),
  whatsapp_normalized text NOT NULL CHECK (char_length(trim(whatsapp_normalized)) > 0),
  verified_identity_key text NOT NULL CHECK (char_length(trim(verified_identity_key)) > 0),
  profile_snapshot jsonb NOT NULL DEFAULT '{}'::jsonb,
  answers jsonb NOT NULL DEFAULT '{}'::jsonb,
  terms_version text NOT NULL DEFAULT 'v1',
  accepted_event_terms boolean NOT NULL DEFAULT false,
  accepted_membership_terms boolean NOT NULL DEFAULT false,
  accepted_wa_opt_in boolean NOT NULL DEFAULT false,
  initial_member_status text NOT NULL DEFAULT 'nonmember' CHECK (initial_member_status IN ('nonmember', 'active_member', 'pending_member', 'conflict')),
  includes_membership_snapshot boolean NOT NULL DEFAULT false,
  status text NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'held', 'confirmed', 'expired', 'cancelled', 'review')),
  confirmed_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- Satu pendaftaran aktif per acara & identitas terverifikasi
CREATE UNIQUE INDEX IF NOT EXISTS uq_event_registrations_active_identity
  ON public.event_registrations (event_id, verified_identity_key)
  WHERE status IN ('held', 'confirmed');

CREATE INDEX IF NOT EXISTS idx_event_registrations_event_status
  ON public.event_registrations (event_id, status);

CREATE INDEX IF NOT EXISTS idx_event_registrations_member
  ON public.event_registrations (member_id)
  WHERE member_id IS NOT NULL;

DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM pg_proc p
    JOIN pg_namespace n ON n.oid = p.pronamespace
    WHERE n.nspname = 'public' AND p.proname = 'update_updated_at_column'
  ) THEN
    DROP TRIGGER IF EXISTS update_event_registrations_updated_at ON public.event_registrations;
    CREATE TRIGGER update_event_registrations_updated_at
      BEFORE UPDATE ON public.event_registrations
      FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
  END IF;
END $$;

ALTER TABLE public.event_registrations ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON public.event_registrations FROM anon, authenticated;
GRANT SELECT ON public.event_registrations TO authenticated;
GRANT INSERT, UPDATE, DELETE ON public.event_registrations TO authenticated;

CREATE POLICY "Members can read own event registrations"
  ON public.event_registrations
  FOR SELECT
  TO authenticated
  USING ((SELECT auth.uid()) = member_id);

CREATE POLICY "Admins can manage all event registrations"
  ON public.event_registrations
  FOR ALL
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());
