-- Dynamic Payment / Admin Fee Setup
-- 1. Global defaults in system_settings (payment_fee_mode, payment_fee_flat_amount, payment_fee_percentage)
-- 2. Per-item fee override columns on packages (membership) and event_ticket_types (acara & workshop)

INSERT INTO public.system_settings (key, value, updated_at)
VALUES
  ('payment_fee_mode', 'flat', now()),
  ('payment_fee_flat_amount', '1000', now()),
  ('payment_fee_percentage', '0.7', now())
ON CONFLICT (key) DO NOTHING;

-- Packages (Membership)
ALTER TABLE public.packages
  ADD COLUMN IF NOT EXISTS fee_mode text NOT NULL DEFAULT 'global',
  ADD COLUMN IF NOT EXISTS fee_type text,
  ADD COLUMN IF NOT EXISTS fee_value numeric(10, 2);

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'packages_fee_mode_check'
  ) THEN
    ALTER TABLE public.packages
      ADD CONSTRAINT packages_fee_mode_check CHECK (fee_mode IN ('global', 'custom'));
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'packages_fee_type_check'
  ) THEN
    ALTER TABLE public.packages
      ADD CONSTRAINT packages_fee_type_check CHECK (fee_type IS NULL OR fee_type IN ('flat', 'percentage'));
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'packages_fee_value_check'
  ) THEN
    ALTER TABLE public.packages
      ADD CONSTRAINT packages_fee_value_check CHECK (fee_value IS NULL OR fee_value >= 0);
  END IF;
END $$;

-- Event Ticket Types (Acara & Workshop)
ALTER TABLE public.event_ticket_types
  ADD COLUMN IF NOT EXISTS fee_mode text NOT NULL DEFAULT 'global',
  ADD COLUMN IF NOT EXISTS fee_type text,
  ADD COLUMN IF NOT EXISTS fee_value numeric(10, 2);

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'event_ticket_types_fee_mode_check'
  ) THEN
    ALTER TABLE public.event_ticket_types
      ADD CONSTRAINT event_ticket_types_fee_mode_check CHECK (fee_mode IN ('global', 'custom'));
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'event_ticket_types_fee_type_check'
  ) THEN
    ALTER TABLE public.event_ticket_types
      ADD CONSTRAINT event_ticket_types_fee_type_check CHECK (fee_type IS NULL OR fee_type IN ('flat', 'percentage'));
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'event_ticket_types_fee_value_check'
  ) THEN
    ALTER TABLE public.event_ticket_types
      ADD CONSTRAINT event_ticket_types_fee_value_check CHECK (fee_value IS NULL OR fee_value >= 0);
  END IF;
END $$;
