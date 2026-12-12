-- ============================================================
-- Migration: Fase 6 — Mayar Native Checkout (QRIS)
-- File: supabase/migrations/20261212151500_mayar_native_checkout.sql
-- ============================================================

-- 1. T-07 transactions: kolom untuk Mayar Native Checkout & fee QRIS
ALTER TABLE public.transactions
  ADD COLUMN IF NOT EXISTS payment_fee integer NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS mayar_invoice_id text,
  ADD COLUMN IF NOT EXISTS mayar_transaction_id text,
  ADD COLUMN IF NOT EXISTS payment_link text,
  ADD COLUMN IF NOT EXISTS payment_detail jsonb,
  ADD COLUMN IF NOT EXISTS last_checked_at timestamptz;

CREATE UNIQUE INDEX IF NOT EXISTS transactions_mayar_invoice_id_uniq
  ON public.transactions (mayar_invoice_id)
  WHERE mayar_invoice_id IS NOT NULL;

CREATE UNIQUE INDEX IF NOT EXISTS transactions_mayar_transaction_id_uniq
  ON public.transactions (mayar_transaction_id)
  WHERE mayar_transaction_id IS NOT NULL;

CREATE INDEX IF NOT EXISTS transactions_pending_mayar_idx
  ON public.transactions (status, last_checked_at)
  WHERE status = 'pending' AND mayar_transaction_id IS NOT NULL;

-- 2. T-34 payment_deliveries: tabel idempotensi settlement
CREATE TABLE IF NOT EXISTS public.payment_deliveries (
  transaction_id text PRIMARY KEY,
  order_id       uuid NOT NULL REFERENCES public.transactions(id) ON DELETE CASCADE,
  status         text NOT NULL CHECK (status IN ('processing', 'completed', 'failed')),
  source         text NOT NULL CHECK (source IN ('webhook', 'poll', 'admin_check')),
  attempt_count  integer NOT NULL DEFAULT 1,
  last_error     text,
  locked_until   timestamptz,
  created_at     timestamptz NOT NULL DEFAULT now(),
  updated_at     timestamptz NOT NULL DEFAULT now(),
  completed_at   timestamptz
);

CREATE INDEX IF NOT EXISTS payment_deliveries_order_id_idx
  ON public.payment_deliveries (order_id);

DROP TRIGGER IF EXISTS update_payment_deliveries_updated_at ON public.payment_deliveries;
CREATE TRIGGER update_payment_deliveries_updated_at
  BEFORE UPDATE ON public.payment_deliveries
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

-- RLS untuk payment_deliveries (NFR-02): hanya admin baca; tulis lewat service role
ALTER TABLE public.payment_deliveries ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Admin read all payment_deliveries" ON public.payment_deliveries;
CREATE POLICY "Admin read all payment_deliveries"
  ON public.payment_deliveries FOR SELECT
  TO authenticated
  USING (public.is_admin());

-- 3. RPC claim_payment_delivery: klaim atomic dengan lease 2 menit
CREATE OR REPLACE FUNCTION public.claim_payment_delivery(
  p_transaction_id text,
  p_order_id uuid,
  p_source text
)
RETURNS text
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_inserted text;
  v_status text;
  v_locked_until timestamptz;
BEGIN
  IF p_source NOT IN ('webhook', 'poll', 'admin_check') THEN
    RAISE EXCEPTION 'Invalid payment delivery source: %', p_source;
  END IF;

  INSERT INTO public.payment_deliveries (
    transaction_id,
    order_id,
    status,
    source,
    attempt_count,
    locked_until
  )
  VALUES (
    p_transaction_id,
    p_order_id,
    'processing',
    p_source,
    1,
    now() + interval '2 minutes'
  )
  ON CONFLICT (transaction_id) DO NOTHING
  RETURNING transaction_id INTO v_inserted;

  IF v_inserted IS NOT NULL THEN
    RETURN 'claimed';
  END IF;

  SELECT status, locked_until
    INTO v_status, v_locked_until
    FROM public.payment_deliveries
   WHERE transaction_id = p_transaction_id
   FOR UPDATE;

  IF v_status = 'completed' THEN
    RETURN 'completed';
  END IF;

  IF v_status = 'processing' AND v_locked_until IS NOT NULL AND v_locked_until > now() THEN
    RETURN 'processing';
  END IF;

  -- Status failed atau lease processing sudah kedaluwarsa -> klaim ulang
  UPDATE public.payment_deliveries
     SET status = 'processing',
         order_id = p_order_id,
         source = p_source,
         attempt_count = attempt_count + 1,
         last_error = NULL,
         locked_until = now() + interval '2 minutes'
   WHERE transaction_id = p_transaction_id;

  RETURN 'claimed';
END;
$$;

REVOKE ALL ON FUNCTION public.claim_payment_delivery(text, uuid, text) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.claim_payment_delivery(text, uuid, text) FROM anon;
REVOKE ALL ON FUNCTION public.claim_payment_delivery(text, uuid, text) FROM authenticated;
GRANT EXECUTE ON FUNCTION public.claim_payment_delivery(text, uuid, text) TO service_role;

-- 4. T-25 referral_rewards: bersihkan duplikat (jika ada) lalu tambah UNIQUE (transaction_id)
DELETE FROM public.referral_rewards a
USING public.referral_rewards b
WHERE a.transaction_id IS NOT NULL
  AND a.transaction_id = b.transaction_id
  AND (
    a.created_at > b.created_at
    OR (a.created_at = b.created_at AND a.id > b.id)
  );

CREATE UNIQUE INDEX IF NOT EXISTS referral_rewards_transaction_id_uniq
  ON public.referral_rewards (transaction_id)
  WHERE transaction_id IS NOT NULL;
