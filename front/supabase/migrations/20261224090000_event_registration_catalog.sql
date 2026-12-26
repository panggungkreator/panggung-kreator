-- AC-01.2: Skema katalog workshop & kelas online (settings, private_access, ticket_types)
-- Mengikuti konvensi AGENTS.md §2.3 & supabase-postgres-best-practices:
-- - RLS eksplisit + GRANT terbatasi sejak migrasi pertama
-- - event_private_access khusus admin/service_role (anon dicabut penuh)
-- - RPC publish_ticketed_event atomik dengan SECURITY INVOKER & search_path kosong

CREATE TABLE IF NOT EXISTS public.event_registration_settings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  event_id uuid NOT NULL UNIQUE REFERENCES public.events(id) ON DELETE CASCADE,
  slug text NOT NULL UNIQUE CHECK (slug ~ '^[a-z0-9]+(?:-[a-z0-9]+)*$'),
  delivery_mode text NOT NULL DEFAULT 'offline' CHECK (delivery_mode IN ('offline', 'online')),
  status text NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'published', 'closed', 'completed', 'cancelled')),
  cancel_reason text,
  poster_url text,
  poster_alt text,
  summary text,
  benefits jsonb NOT NULL DEFAULT '[]'::jsonb,
  full_description text,
  speakers jsonb NOT NULL DEFAULT '[]'::jsonb,
  location_instructions text,
  support_contact text,
  refund_policy text,
  custom_questions jsonb NOT NULL DEFAULT '[]'::jsonb,
  registration_opens_at timestamptz,
  registration_closes_at timestamptz,
  includes_membership boolean NOT NULL DEFAULT false,
  terms_version text NOT NULL DEFAULT 'v1',
  allow_public_checkout boolean NOT NULL DEFAULT false,
  options jsonb NOT NULL DEFAULT '{"qr_checkin":false,"online_access":false,"reminders":false,"certificate":false,"voucher":false,"waitlist":false}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT event_registration_settings_window_check CHECK (
    registration_opens_at IS NULL
    OR registration_closes_at IS NULL
    OR registration_closes_at > registration_opens_at
  )
);

CREATE TABLE IF NOT EXISTS public.event_private_access (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  event_id uuid NOT NULL UNIQUE REFERENCES public.events(id) ON DELETE CASCADE,
  meeting_url text,
  access_instructions text,
  valid_from timestamptz,
  valid_until timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT event_private_access_window_check CHECK (
    valid_from IS NULL
    OR valid_until IS NULL
    OR valid_until > valid_from
  )
);

CREATE TABLE IF NOT EXISTS public.event_ticket_types (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  event_id uuid NOT NULL REFERENCES public.events(id) ON DELETE CASCADE,
  name text NOT NULL CHECK (char_length(trim(name)) > 0),
  price integer NOT NULL DEFAULT 0 CHECK (price >= 0),
  quota integer NOT NULL CHECK (quota > 0),
  sales_start_at timestamptz,
  sales_end_at timestamptz,
  audience text NOT NULL DEFAULT 'public' CHECK (audience IN ('public', 'member', 'invite')),
  sort_order integer NOT NULL DEFAULT 0,
  archived_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT event_ticket_types_sales_window_check CHECK (
    sales_start_at IS NULL
    OR sales_end_at IS NULL
    OR sales_end_at > sales_start_at
  )
);

-- Indexes
CREATE INDEX IF NOT EXISTS idx_event_registration_settings_status
  ON public.event_registration_settings (status);

CREATE INDEX IF NOT EXISTS idx_event_ticket_types_event_active
  ON public.event_ticket_types (event_id, sort_order)
  WHERE archived_at IS NULL;

-- Triggers updated_at
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM pg_proc p
    JOIN pg_namespace n ON n.oid = p.pronamespace
    WHERE n.nspname = 'public' AND p.proname = 'update_updated_at_column'
  ) THEN
    DROP TRIGGER IF EXISTS update_event_registration_settings_updated_at ON public.event_registration_settings;
    CREATE TRIGGER update_event_registration_settings_updated_at
      BEFORE UPDATE ON public.event_registration_settings
      FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

    DROP TRIGGER IF EXISTS update_event_private_access_updated_at ON public.event_private_access;
    CREATE TRIGGER update_event_private_access_updated_at
      BEFORE UPDATE ON public.event_private_access
      FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

    DROP TRIGGER IF EXISTS update_event_ticket_types_updated_at ON public.event_ticket_types;
    CREATE TRIGGER update_event_ticket_types_updated_at
      BEFORE UPDATE ON public.event_ticket_types
      FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
  END IF;
END $$;

-- RLS
ALTER TABLE public.event_registration_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.event_private_access ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.event_ticket_types ENABLE ROW LEVEL SECURITY;

-- Explicit GRANTs
REVOKE ALL ON public.event_registration_settings FROM anon, authenticated;
GRANT SELECT ON public.event_registration_settings TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON public.event_registration_settings TO authenticated;

REVOKE ALL ON public.event_ticket_types FROM anon, authenticated;
GRANT SELECT ON public.event_ticket_types TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON public.event_ticket_types TO authenticated;

-- event_private_access TIDAK BOLEH diakses anon
REVOKE ALL ON public.event_private_access FROM anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.event_private_access TO authenticated;

-- Policies: event_registration_settings
CREATE POLICY "Public can read published event registration settings"
  ON public.event_registration_settings
  FOR SELECT
  TO anon, authenticated
  USING (
    status IN ('published', 'closed', 'completed', 'cancelled')
    AND EXISTS (
      SELECT 1 FROM public.events e
      WHERE e.id = event_registration_settings.event_id
        AND e.is_published = true
    )
  );

CREATE POLICY "Admins can read all event registration settings"
  ON public.event_registration_settings
  FOR SELECT
  TO authenticated
  USING (public.is_admin());

CREATE POLICY "Admins can insert event registration settings"
  ON public.event_registration_settings
  FOR INSERT
  TO authenticated
  WITH CHECK (public.is_admin());

CREATE POLICY "Admins can update event registration settings"
  ON public.event_registration_settings
  FOR UPDATE
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

CREATE POLICY "Admins can delete event registration settings"
  ON public.event_registration_settings
  FOR DELETE
  TO authenticated
  USING (public.is_admin());

-- Policies: event_ticket_types
CREATE POLICY "Public can read active tickets for published events"
  ON public.event_ticket_types
  FOR SELECT
  TO anon, authenticated
  USING (
    archived_at IS NULL
    AND EXISTS (
      SELECT 1
      FROM public.event_registration_settings s
      JOIN public.events e ON e.id = s.event_id
      WHERE s.event_id = event_ticket_types.event_id
        AND s.status IN ('published', 'closed', 'completed', 'cancelled')
        AND e.is_published = true
    )
  );

CREATE POLICY "Admins can read all event ticket types"
  ON public.event_ticket_types
  FOR SELECT
  TO authenticated
  USING (public.is_admin());

CREATE POLICY "Admins can insert event ticket types"
  ON public.event_ticket_types
  FOR INSERT
  TO authenticated
  WITH CHECK (public.is_admin());

CREATE POLICY "Admins can update event ticket types"
  ON public.event_ticket_types
  FOR UPDATE
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

CREATE POLICY "Admins can delete event ticket types"
  ON public.event_ticket_types
  FOR DELETE
  TO authenticated
  USING (public.is_admin());

-- Policies: event_private_access (admin only)
CREATE POLICY "Admins can read event private access"
  ON public.event_private_access
  FOR SELECT
  TO authenticated
  USING (public.is_admin());

CREATE POLICY "Admins can insert event private access"
  ON public.event_private_access
  FOR INSERT
  TO authenticated
  WITH CHECK (public.is_admin());

CREATE POLICY "Admins can update event private access"
  ON public.event_private_access
  FOR UPDATE
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

CREATE POLICY "Admins can delete event private access"
  ON public.event_private_access
  FOR DELETE
  TO authenticated
  USING (public.is_admin());

-- Atomic publish RPC: pastikan syarat kapasitas, kategori tiket, dan settings terpenuhi dalam satu transaksi
CREATE OR REPLACE FUNCTION public.publish_ticketed_event(p_event_id uuid)
RETURNS text
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = ''
AS $$
DECLARE
  v_capacity integer;
  v_ticket_count integer;
  v_total_quota integer;
  v_delivery_mode text;
  v_has_private_access boolean;
BEGIN
  SELECT e.capacity
  INTO v_capacity
  FROM public.events e
  WHERE e.id = p_event_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Acara tidak ditemukan';
  END IF;

  IF v_capacity IS NULL OR v_capacity <= 0 THEN
    RAISE EXCEPTION 'Kapasitas acara harus positif sebelum diterbitkan';
  END IF;

  SELECT s.delivery_mode
  INTO v_delivery_mode
  FROM public.event_registration_settings s
  WHERE s.event_id = p_event_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Pengaturan pendaftaran acara belum ditemukan';
  END IF;

  IF v_delivery_mode = 'online' THEN
    SELECT EXISTS (
      SELECT 1
      FROM public.event_private_access pa
      WHERE pa.event_id = p_event_id
        AND (
          nullif(trim(coalesce(pa.meeting_url, '')), '') IS NOT NULL
          OR nullif(trim(coalesce(pa.access_instructions, '')), '') IS NOT NULL
        )
    )
    INTO v_has_private_access;

    IF NOT v_has_private_access THEN
      RAISE EXCEPTION 'Kelas online wajib memiliki tautan rapat atau instruksi akses privat';
    END IF;
  END IF;

  SELECT count(*), coalesce(sum(t.quota), 0)
  INTO v_ticket_count, v_total_quota
  FROM public.event_ticket_types t
  WHERE t.event_id = p_event_id
    AND t.archived_at IS NULL;

  IF v_ticket_count = 0 THEN
    RAISE EXCEPTION 'Minimal satu kategori tiket aktif diperlukan sebelum terbit';
  END IF;

  IF v_total_quota > v_capacity THEN
    RAISE EXCEPTION 'Total kuota tiket (%) melebihi kapasitas acara (%)', v_total_quota, v_capacity;
  END IF;

  UPDATE public.events
  SET is_published = true,
      updated_at = now()
  WHERE id = p_event_id;

  UPDATE public.event_registration_settings
  SET status = 'published',
      updated_at = now()
  WHERE event_id = p_event_id;

  RETURN 'published';
END;
$$;

REVOKE EXECUTE ON FUNCTION public.publish_ticketed_event(uuid) FROM public, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.publish_ticketed_event(uuid) TO service_role;
