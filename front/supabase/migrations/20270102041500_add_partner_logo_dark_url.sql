-- Tambahkan flag opsional untuk override mode logo dark mode (NULL = deteksi otomatis, true = paksa putih CSS, false = warna asli)
ALTER TABLE public.partners
  ADD COLUMN IF NOT EXISTS logo_dark_white BOOLEAN DEFAULT NULL;
