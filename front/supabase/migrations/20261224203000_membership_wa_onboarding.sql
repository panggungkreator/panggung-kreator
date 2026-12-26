-- Fase 2 (WA-01 & WA-02): Antrean undangan WA & notifikasi internal aktivasi membership
-- Memisahkan status pengiriman pesan, klik tautan, dan keanggotaan grup WA.
-- Idempoten per (activation_key, channel) agar webhook/polling berulang tidak mengirim pesan ganda.

CREATE TABLE IF NOT EXISTS public.membership_wa_deliveries (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  activation_key text NOT NULL CHECK (char_length(trim(activation_key)) > 0),
  source_type text NOT NULL CHECK (source_type IN ('membership_checkout', 'event_bundle')),
  source_reference text NOT NULL,
  member_id uuid NOT NULL REFERENCES public.members(id) ON DELETE CASCADE,
  channel text NOT NULL CHECK (channel IN ('member_whatsapp', 'member_email', 'admin_email', 'admin_group_wa')),
  recipient text,
  wa_opt_in boolean NOT NULL DEFAULT false,
  amount integer NOT NULL DEFAULT 0 CHECK (amount >= 0),
  status text NOT NULL DEFAULT 'queued' CHECK (status IN ('queued', 'sent', 'failed', 'needs_followup', 'not_configured', 'skipped_no_opt_in')),
  attempts integer NOT NULL DEFAULT 0 CHECK (attempts >= 0),
  max_attempts integer NOT NULL DEFAULT 3 CHECK (max_attempts > 0),
  provider_message_id text,
  last_error text,
  invite_clicked_at timestamptz,
  group_joined_status text NOT NULL DEFAULT 'unverified' CHECK (group_joined_status IN ('unverified', 'confirmed_by_admin', 'revoked')),
  group_joined_confirmed_by uuid REFERENCES public.members(id) ON DELETE SET NULL,
  group_joined_confirmed_at timestamptz,
  group_joined_note text,
  next_retry_at timestamptz,
  sent_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (activation_key, channel)
);

CREATE INDEX IF NOT EXISTS idx_membership_wa_deliveries_member
  ON public.membership_wa_deliveries (member_id, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_membership_wa_deliveries_status
  ON public.membership_wa_deliveries (status, next_retry_at);

DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM pg_proc p
    JOIN pg_namespace n ON n.oid = p.pronamespace
    WHERE n.nspname = 'public' AND p.proname = 'update_updated_at_column'
  ) THEN
    DROP TRIGGER IF EXISTS update_membership_wa_deliveries_updated_at ON public.membership_wa_deliveries;
    CREATE TRIGGER update_membership_wa_deliveries_updated_at
      BEFORE UPDATE ON public.membership_wa_deliveries
      FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
  END IF;
END $$;

ALTER TABLE public.membership_wa_deliveries ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON public.membership_wa_deliveries FROM anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.membership_wa_deliveries TO authenticated;

CREATE POLICY "Members can read own membership WA deliveries"
  ON public.membership_wa_deliveries
  FOR SELECT
  TO authenticated
  USING ((SELECT auth.uid()) = member_id);

CREATE POLICY "Admins can manage all membership WA deliveries"
  ON public.membership_wa_deliveries
  FOR ALL
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());
