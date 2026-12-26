-- AC-03.1 & AC-03.2: Skema pesanan, percobaan pembayaran, hak (entitlements), job pemenuhan, dan token akses
-- + RPC atomik reserve_event_order & confirm_event_order

CREATE TABLE IF NOT EXISTS public.event_orders (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  registration_id uuid NOT NULL REFERENCES public.event_registrations(id) ON DELETE CASCADE,
  event_id uuid NOT NULL REFERENCES public.events(id) ON DELETE CASCADE,
  ticket_type_id uuid NOT NULL REFERENCES public.event_ticket_types(id) ON DELETE RESTRICT,
  order_reference text NOT NULL UNIQUE,
  idempotency_key text NOT NULL UNIQUE,
  base_amount integer NOT NULL DEFAULT 0 CHECK (base_amount >= 0),
  discount_amount integer NOT NULL DEFAULT 0 CHECK (discount_amount >= 0),
  fee_amount integer NOT NULL DEFAULT 0 CHECK (fee_amount >= 0),
  total_amount integer NOT NULL DEFAULT 0 CHECK (total_amount >= 0),
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('free', 'pending', 'paid', 'expired', 'failed', 'cancelled', 'review', 'refunded')),
  expires_at timestamptz,
  paid_at timestamptz,
  review_reason text,
  refund_reference text,
  refund_amount integer CHECK (refund_amount IS NULL OR refund_amount >= 0),
  refunded_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- Satu reservasi aktif per pendaftaran
CREATE UNIQUE INDEX IF NOT EXISTS uq_event_orders_active_hold
  ON public.event_orders (registration_id)
  WHERE status = 'pending';

CREATE INDEX IF NOT EXISTS idx_event_orders_event_status
  ON public.event_orders (event_id, status);

CREATE TABLE IF NOT EXISTS public.event_payment_attempts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id uuid NOT NULL REFERENCES public.event_orders(id) ON DELETE CASCADE,
  provider text NOT NULL DEFAULT 'mayar',
  mayar_invoice_id text UNIQUE,
  mayar_transaction_id text UNIQUE,
  payment_url text,
  qris_payload jsonb,
  amount integer NOT NULL CHECK (amount >= 0),
  status text NOT NULL DEFAULT 'initiated' CHECK (status IN ('initiated', 'pending', 'paid', 'expired', 'failed', 'uncertain')),
  last_checked_at timestamptz,
  error_message text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_event_payment_attempts_order
  ON public.event_payment_attempts (order_id, created_at DESC);

CREATE TABLE IF NOT EXISTS public.event_entitlements (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  registration_id uuid NOT NULL REFERENCES public.event_registrations(id) ON DELETE CASCADE,
  order_id uuid NOT NULL REFERENCES public.event_orders(id) ON DELETE CASCADE,
  entitlement_type text NOT NULL CHECK (entitlement_type IN ('ticket', 'membership')),
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'granted', 'retry', 'revoked')),
  member_id uuid REFERENCES public.members(id) ON DELETE SET NULL,
  ticket_code text UNIQUE,
  granted_at timestamptz,
  revoked_at timestamptz,
  reason text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (registration_id, entitlement_type)
);

CREATE INDEX IF NOT EXISTS idx_event_entitlements_member_membership
  ON public.event_entitlements (member_id, entitlement_type, status)
  WHERE member_id IS NOT NULL;

CREATE TABLE IF NOT EXISTS public.event_jobs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  job_key text NOT NULL UNIQUE,
  order_id uuid REFERENCES public.event_orders(id) ON DELETE CASCADE,
  registration_id uuid REFERENCES public.event_registrations(id) ON DELETE CASCADE,
  job_type text NOT NULL CHECK (job_type IN ('activate_membership', 'send_confirmation', 'reconcile_payment', 'send_reminder')),
  status text NOT NULL DEFAULT 'queued' CHECK (status IN ('queued', 'processing', 'done', 'retry', 'failed')),
  attempts integer NOT NULL DEFAULT 0,
  max_attempts integer NOT NULL DEFAULT 5,
  next_run_at timestamptz NOT NULL DEFAULT now(),
  leased_until timestamptz,
  provider_message_id text,
  last_error text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_event_jobs_due
  ON public.event_jobs (status, next_run_at)
  WHERE status IN ('queued', 'retry');

CREATE TABLE IF NOT EXISTS public.event_access_tokens (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  registration_id uuid NOT NULL REFERENCES public.event_registrations(id) ON DELETE CASCADE,
  order_id uuid NOT NULL REFERENCES public.event_orders(id) ON DELETE CASCADE,
  token_hash text NOT NULL UNIQUE,
  purpose text NOT NULL CHECK (purpose IN ('magic_link', 'session')),
  expires_at timestamptz NOT NULL,
  used_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_event_access_tokens_order
  ON public.event_access_tokens (order_id, purpose);

-- Updated-at triggers
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM pg_proc p
    JOIN pg_namespace n ON n.oid = p.pronamespace
    WHERE n.nspname = 'public' AND p.proname = 'update_updated_at_column'
  ) THEN
    DROP TRIGGER IF EXISTS update_event_orders_updated_at ON public.event_orders;
    CREATE TRIGGER update_event_orders_updated_at
      BEFORE UPDATE ON public.event_orders
      FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

    DROP TRIGGER IF EXISTS update_event_payment_attempts_updated_at ON public.event_payment_attempts;
    CREATE TRIGGER update_event_payment_attempts_updated_at
      BEFORE UPDATE ON public.event_payment_attempts
      FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

    DROP TRIGGER IF EXISTS update_event_entitlements_updated_at ON public.event_entitlements;
    CREATE TRIGGER update_event_entitlements_updated_at
      BEFORE UPDATE ON public.event_entitlements
      FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

    DROP TRIGGER IF EXISTS update_event_jobs_updated_at ON public.event_jobs;
    CREATE TRIGGER update_event_jobs_updated_at
      BEFORE UPDATE ON public.event_jobs
      FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
  END IF;
END $$;

-- RLS + Explicit GRANTs (tidak ada akses anon)
ALTER TABLE public.event_orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.event_payment_attempts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.event_entitlements ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.event_jobs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.event_access_tokens ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON public.event_orders FROM anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.event_orders TO authenticated;

REVOKE ALL ON public.event_payment_attempts FROM anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.event_payment_attempts TO authenticated;

REVOKE ALL ON public.event_entitlements FROM anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.event_entitlements TO authenticated;

REVOKE ALL ON public.event_jobs FROM anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.event_jobs TO authenticated;

REVOKE ALL ON public.event_access_tokens FROM anon, authenticated;

-- Policies
CREATE POLICY "Members can read own event orders"
  ON public.event_orders
  FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.event_registrations r
      WHERE r.id = event_orders.registration_id
        AND r.member_id = (SELECT auth.uid())
    )
  );

CREATE POLICY "Admins can manage all event orders"
  ON public.event_orders
  FOR ALL
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

CREATE POLICY "Admins can manage event payment attempts"
  ON public.event_payment_attempts
  FOR ALL
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

CREATE POLICY "Members can read own event entitlements"
  ON public.event_entitlements
  FOR SELECT
  TO authenticated
  USING (
    member_id = (SELECT auth.uid())
    OR EXISTS (
      SELECT 1 FROM public.event_registrations r
      WHERE r.id = event_entitlements.registration_id
        AND r.member_id = (SELECT auth.uid())
    )
  );

CREATE POLICY "Admins can manage all event entitlements"
  ON public.event_entitlements
  FOR ALL
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

CREATE POLICY "Admins can manage event jobs"
  ON public.event_jobs
  FOR ALL
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- RPC: reserve_event_order (mengunci event → ticket_type secara konsisten)
CREATE OR REPLACE FUNCTION public.reserve_event_order(
  p_registration_id uuid,
  p_request_key text,
  p_hold_minutes integer DEFAULT 15,
  p_fee_amount integer DEFAULT 0
)
RETURNS TABLE (
  order_id uuid,
  order_reference text,
  order_status text,
  total_amount integer,
  expires_at timestamptz,
  reused boolean
)
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = ''
AS $$
DECLARE
  v_now timestamptz := now();
  v_existing public.event_orders%ROWTYPE;
  v_reg public.event_registrations%ROWTYPE;
  v_event_capacity integer;
  v_event_published boolean;
  v_settings public.event_registration_settings%ROWTYPE;
  v_ticket public.event_ticket_types%ROWTYPE;
  v_used_event integer;
  v_used_ticket integer;
  v_fee integer;
  v_total integer;
  v_ref text;
  v_order_id uuid;
  v_expires timestamptz;
  v_ticket_code text;
BEGIN
  -- 1. Idempotensi berdasarkan request_key
  SELECT * INTO v_existing
  FROM public.event_orders
  WHERE idempotency_key = p_request_key;

  IF FOUND THEN
    RETURN QUERY SELECT
      v_existing.id,
      v_existing.order_reference,
      v_existing.status,
      v_existing.total_amount,
      v_existing.expires_at,
      true;
    RETURN;
  END IF;

  -- 2. Ambil pendaftaran
  SELECT * INTO v_reg
  FROM public.event_registrations
  WHERE id = p_registration_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Pendaftaran tidak ditemukan';
  END IF;

  IF v_reg.registration_mode = 'verify' THEN
    RAISE EXCEPTION 'Identitas perlu diverifikasi sebelum melanjutkan reservasi';
  END IF;

  -- 3. Kunci acara dulu, lalu kategori tiket (urutan konsisten)
  SELECT e.capacity, e.is_published
  INTO v_event_capacity, v_event_published
  FROM public.events e
  WHERE e.id = v_reg.event_id
  FOR UPDATE;

  IF NOT FOUND OR v_event_published IS NOT TRUE THEN
    RAISE EXCEPTION 'Acara belum diterbitkan atau tidak ditemukan';
  END IF;

  SELECT * INTO v_settings
  FROM public.event_registration_settings s
  WHERE s.event_id = v_reg.event_id;

  IF NOT FOUND OR v_settings.status <> 'published' OR v_settings.allow_public_checkout IS NOT TRUE THEN
    RAISE EXCEPTION 'Pendaftaran untuk acara ini sedang tidak dibuka';
  END IF;

  IF v_settings.registration_opens_at IS NOT NULL AND v_now < v_settings.registration_opens_at THEN
    RAISE EXCEPTION 'Periode pendaftaran belum dibuka';
  END IF;

  IF v_settings.registration_closes_at IS NOT NULL AND v_now > v_settings.registration_closes_at THEN
    RAISE EXCEPTION 'Periode pendaftaran sudah berakhir';
  END IF;

  SELECT * INTO v_ticket
  FROM public.event_ticket_types t
  WHERE t.id = v_reg.ticket_type_id
    AND t.event_id = v_reg.event_id
    AND t.archived_at IS NULL
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Kategori tiket tidak tersedia';
  END IF;

  IF v_ticket.sales_start_at IS NOT NULL AND v_now < v_ticket.sales_start_at THEN
    RAISE EXCEPTION 'Penjualan kategori tiket ini belum dibuka';
  END IF;

  IF v_ticket.sales_end_at IS NOT NULL AND v_now > v_ticket.sales_end_at THEN
    RAISE EXCEPTION 'Penjualan kategori tiket ini telah berakhir';
  END IF;

  -- 4. Lepaskan hold kedaluwarsa secara deterministik
  UPDATE public.event_orders
  SET status = 'expired', updated_at = v_now
  WHERE event_id = v_reg.event_id
    AND status = 'pending'
    AND expires_at IS NOT NULL
    AND expires_at <= v_now;

  UPDATE public.event_registrations r
  SET status = 'expired', updated_at = v_now
  WHERE r.event_id = v_reg.event_id
    AND r.status = 'held'
    AND NOT EXISTS (
      SELECT 1 FROM public.event_orders o
      WHERE o.registration_id = r.id
        AND o.status = 'pending'
        AND (o.expires_at IS NULL OR o.expires_at > v_now)
    );

  -- 5. Hitung ketersediaan acara & kategori dalam transaksi yang sama
  SELECT count(*) INTO v_used_event
  FROM public.event_registrations r
  WHERE r.event_id = v_reg.event_id
    AND (
      r.status = 'confirmed'
      OR (
        r.status = 'held'
        AND EXISTS (
          SELECT 1 FROM public.event_orders o
          WHERE o.registration_id = r.id
            AND o.status = 'pending'
            AND (o.expires_at IS NULL OR o.expires_at > v_now)
        )
      )
    );

  IF v_used_event >= v_event_capacity THEN
    RAISE EXCEPTION 'Kuota acara sudah habis';
  END IF;

  SELECT count(*) INTO v_used_ticket
  FROM public.event_registrations r
  WHERE r.event_id = v_reg.event_id
    AND r.ticket_type_id = v_ticket.id
    AND (
      r.status = 'confirmed'
      OR (
        r.status = 'held'
        AND EXISTS (
          SELECT 1 FROM public.event_orders o
          WHERE o.registration_id = r.id
            AND o.status = 'pending'
            AND (o.expires_at IS NULL OR o.expires_at > v_now)
        )
      )
    );

  IF v_used_ticket >= v_ticket.quota THEN
    RAISE EXCEPTION 'Kuota kategori tiket ini sudah habis';
  END IF;

  -- 6. Hitung total murni dari database
  v_fee := CASE WHEN v_ticket.price > 0 THEN greatest(0, coalesce(p_fee_amount, 0)) ELSE 0 END;
  v_total := v_ticket.price + v_fee;
  v_ref := 'EVT-' || to_char(v_now AT TIME ZONE 'Asia/Jakarta', 'YYYYMMDD') || '-' || upper(substring(replace(gen_random_uuid()::text, '-', '') from 1 for 6));

  IF v_total = 0 THEN
    -- Jalur gratis: konfirmasi langsung dalam transaksi reservasi
    INSERT INTO public.event_orders (
      registration_id, event_id, ticket_type_id, order_reference, idempotency_key,
      base_amount, discount_amount, fee_amount, total_amount, status, paid_at
    ) VALUES (
      v_reg.id, v_reg.event_id, v_ticket.id, v_ref, p_request_key,
      0, 0, 0, 0, 'free', v_now
    ) RETURNING id INTO v_order_id;

    UPDATE public.event_registrations
    SET status = 'confirmed', confirmed_at = v_now, updated_at = v_now
    WHERE id = v_reg.id;

    v_ticket_code := 'TKT-' || upper(substring(replace(gen_random_uuid()::text, '-', '') from 1 for 8));
    INSERT INTO public.event_entitlements (
      registration_id, order_id, entitlement_type, status, member_id, ticket_code, granted_at
    ) VALUES (
      v_reg.id, v_order_id, 'ticket', 'granted', v_reg.member_id, v_ticket_code, v_now
    ) ON CONFLICT (registration_id, entitlement_type) DO NOTHING;

    INSERT INTO public.event_jobs (job_key, order_id, registration_id, job_type, status)
    VALUES ('confirm:' || v_order_id::text || ':v1', v_order_id, v_reg.id, 'send_confirmation', 'queued')
    ON CONFLICT (job_key) DO NOTHING;

    IF v_reg.registration_mode = 'enroll' AND v_reg.includes_membership_snapshot IS TRUE THEN
      INSERT INTO public.event_entitlements (
        registration_id, order_id, entitlement_type, status, member_id
      ) VALUES (
        v_reg.id, v_order_id, 'membership', 'pending', v_reg.member_id
      ) ON CONFLICT (registration_id, entitlement_type) DO NOTHING;

      INSERT INTO public.event_jobs (job_key, order_id, registration_id, job_type, status)
      VALUES ('activate:' || v_order_id::text || ':v1', v_order_id, v_reg.id, 'activate_membership', 'queued')
      ON CONFLICT (job_key) DO NOTHING;
    END IF;

    RETURN QUERY SELECT v_order_id, v_ref, 'free'::text, 0, NULL::timestamptz, false;
    RETURN;
  END IF;

  -- Jalur berbayar: hold kursi sesuai durasi
  v_expires := v_now + make_interval(mins => greatest(5, coalesce(p_hold_minutes, 15)));

  INSERT INTO public.event_orders (
    registration_id, event_id, ticket_type_id, order_reference, idempotency_key,
    base_amount, discount_amount, fee_amount, total_amount, status, expires_at
  ) VALUES (
    v_reg.id, v_reg.event_id, v_ticket.id, v_ref, p_request_key,
    v_ticket.price, 0, v_fee, v_total, 'pending', v_expires
  ) RETURNING id INTO v_order_id;

  UPDATE public.event_registrations
  SET status = 'held', updated_at = v_now
  WHERE id = v_reg.id;

  RETURN QUERY SELECT v_order_id, v_ref, 'pending'::text, v_total, v_expires, false;
END;
$$;

-- RPC: confirm_event_order (dipanggil setelah verifikasi server atas bukti lunas Mayar)
CREATE OR REPLACE FUNCTION public.confirm_event_order(
  p_order_id uuid,
  p_source text,
  p_verified_amount integer
)
RETURNS text
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = ''
AS $$
DECLARE
  v_now timestamptz := now();
  v_order public.event_orders%ROWTYPE;
  v_reg public.event_registrations%ROWTYPE;
  v_ticket_code text;
BEGIN
  SELECT * INTO v_order
  FROM public.event_orders
  WHERE id = p_order_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RETURN 'not_found';
  END IF;

  IF v_order.status IN ('paid', 'free') THEN
    RETURN 'already_confirmed';
  END IF;

  SELECT * INTO v_reg
  FROM public.event_registrations
  WHERE id = v_order.registration_id
  FOR UPDATE;

  -- Verifikasi nominal final
  IF p_verified_amount IS NULL OR p_verified_amount <> v_order.total_amount THEN
    UPDATE public.event_orders
    SET status = 'review',
        review_reason = 'Nominal pembayaran (' || coalesce(p_verified_amount::text, 'null') || ') tidak cocok dengan tagihan (' || v_order.total_amount::text || ') [' || coalesce(p_source, 'unknown') || ']',
        updated_at = v_now
    WHERE id = v_order.id;

    UPDATE public.event_registrations
    SET status = 'review', updated_at = v_now
    WHERE id = v_reg.id;

    RETURN 'amount_mismatch';
  END IF;

  -- Pembayaran setelah hold berakhir masuk antrean review (tidak otomatis menambah kursi)
  IF v_order.status = 'expired' OR (v_order.expires_at IS NOT NULL AND v_order.expires_at < v_now) THEN
    UPDATE public.event_orders
    SET status = 'review',
        review_reason = 'Pembayaran diterima setelah masa hold berakhir [' || coalesce(p_source, 'unknown') || ']',
        updated_at = v_now
    WHERE id = v_order.id;

    UPDATE public.event_registrations
    SET status = 'review', updated_at = v_now
    WHERE id = v_reg.id;

    RETURN 'late_payment_review';
  END IF;

  IF v_order.status <> 'pending' THEN
    RETURN v_order.status;
  END IF;

  UPDATE public.event_orders
  SET status = 'paid',
      paid_at = v_now,
      updated_at = v_now
  WHERE id = v_order.id;

  UPDATE public.event_registrations
  SET status = 'confirmed',
      confirmed_at = v_now,
      updated_at = v_now
  WHERE id = v_reg.id;

  v_ticket_code := 'TKT-' || upper(substring(replace(gen_random_uuid()::text, '-', '') from 1 for 8));
  INSERT INTO public.event_entitlements (
    registration_id, order_id, entitlement_type, status, member_id, ticket_code, granted_at
  ) VALUES (
    v_reg.id, v_order.id, 'ticket', 'granted', v_reg.member_id, v_ticket_code, v_now
  ) ON CONFLICT (registration_id, entitlement_type) DO NOTHING;

  INSERT INTO public.event_jobs (job_key, order_id, registration_id, job_type, status)
  VALUES ('confirm:' || v_order.id::text || ':v1', v_order.id, v_reg.id, 'send_confirmation', 'queued')
  ON CONFLICT (job_key) DO NOTHING;

  IF v_reg.registration_mode = 'enroll' AND v_reg.includes_membership_snapshot IS TRUE THEN
    INSERT INTO public.event_entitlements (
      registration_id, order_id, entitlement_type, status, member_id
    ) VALUES (
      v_reg.id, v_order.id, 'membership', 'pending', v_reg.member_id
    ) ON CONFLICT (registration_id, entitlement_type) DO NOTHING;

    INSERT INTO public.event_jobs (job_key, order_id, registration_id, job_type, status)
    VALUES ('activate:' || v_order.id::text || ':v1', v_order.id, v_reg.id, 'activate_membership', 'queued')
    ON CONFLICT (job_key) DO NOTHING;
  END IF;

  RETURN 'confirmed';
END;
$$;

REVOKE EXECUTE ON FUNCTION public.reserve_event_order(uuid, text, integer, integer) FROM public, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.reserve_event_order(uuid, text, integer, integer) TO service_role;

REVOKE EXECUTE ON FUNCTION public.confirm_event_order(uuid, text, integer) FROM public, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.confirm_event_order(uuid, text, integer) TO service_role;
