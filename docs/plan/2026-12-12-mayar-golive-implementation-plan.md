# Implementation Plan — Deploy, Migrasi, Webhook & Go-Live Mayar Native Checkout (QRIS)

> **Untuk LLM / Engineer Pelaksana:** Dokumen ini adalah handoff self-contained untuk menyelesaikan tahap akhir **Fase 6 — Mayar Native Checkout (QRIS)** di project `panggung-kreator`. Seluruh kode aplikasi, unit test, dan file migrasi sudah dibuat dan lulus `npm test` (13/13), `eslint` (0 error), serta `npm run build`. Tugas kamu adalah mengeksekusi migrasi database, verifikasi integrasi live, pembersihan akhir, dan go-live sesuai urutan di bawah.

---

## 1. Konteks & Aset yang Sudah Selesai

| Komponen | Lokasi File | Status |
|---|---|---|
| Rencana Fase 6 | `docs/plan/2026-12-10-fase-6-mayar-native-checkout.md` | ✅ Selesai |
| Panduan Mayar V2 | `docs/plan/2026-12-10-mayar-native-checkout-guide.md` | ✅ Selesai |
| Migrasi SQL | `front/supabase/migrations/20261212151500_mayar_native_checkout.sql` | ⏳ Belum diterapkan ke DB |
| Mayar V2 Client (QRIS-only) | `front/lib/mayar/{client,invoice,payment-detail}.ts` | ✅ Selesai (`server-only`) |
| Pricing & Settlement Engine | `front/lib/payments/{pricing,settle}.ts` | ✅ Selesai (fee QRIS 0,7% di backend, idempoten) |
| Server Actions Checkout | `front/lib/actions/checkout-actions.ts` | ✅ Selesai |
| UI Checkout (`/registration`) | `front/app/(checkout)/registration/{page,CheckoutClient}.tsx` | ✅ Selesai (QRIS dinamis, tanpa kode unik & tanpa konfirmasi WA) |
| Admin Payment (`/admin/payment`) | `front/app/(admin)/admin/payment/{page,PaymentClient}.tsx` | ✅ Selesai (monitoring timeline, invoice, delivery, tombol "Cek Status Mayar", tanpa approve manual) |
| Redirect Admin Lama | `front/app/(admin)/admin/confirmation/page.tsx` | ✅ Redirect ke `/admin/payment` |
| Webhook Endpoint | `front/app/api/webhooks/mayar/[secret]/route.ts` | ✅ Selesai (`timingSafeEqual`, max 16 KB, rate limit, verifikasi TR-21) |
| Unit Tests | `front/lib/{mayar,payments}/__tests__/*.test.ts` | ✅ 13/13 passed (`npm test`) |
| Env Vercel | `MAYAR_API_KEY`, `MAYAR_WEBHOOK_SECRET`, `PAYMENT_PROVIDER=mayar` | ✅ Sudah ditambahkan user |

### Target Supabase Project IDs
- **Dev:** `zpcsqidgedvuaqgrklgp` (`https://zpcsqidgedvuaqgrklgp.supabase.co`)
- **Prod:** `wmuzvefmrbgffftkpdnx` (`https://wmuzvefmrbgffftkpdnx.supabase.co`)

> **Guardrail Wajib:** Jangan pernah menerapkan migrasi ke **Prod (`wmuzvefmrbgffftkpdnx`)** sebelum pengujian di **Dev (`zpcsqidgedvuaqgrklgp`)** lulus dan user memberi izin eksplisit. Jangan pernah mencetak nilai secret (`MAYAR_API_KEY`, `MAYAR_WEBHOOK_SECRET`, service role key) ke output chat atau log.

---

## 2. Langkah Eksekusi Berurutan

### Langkah 1 — Jalankan & Verifikasi Migrasi di Supabase Dev (`zpcsqidgedvuaqgrklgp`)

1. Gunakan **Supabase MCP** (tool `apply_migration` / `execute_sql` ke project `zpcsqidgedvuaqgrklgp`) atau **Supabase CLI** (`cd front && npx supabase link --project-ref zpcsqidgedvuaqgrklgp && npx supabase db push`).
2. Jalankan seluruh isi file `front/supabase/migrations/20261212151500_mayar_native_checkout.sql`.
3. **Verifikasi hasil migrasi** dengan query berikut di Dev:
   ```sql
   -- 1. Cek kolom baru di transactions
   SELECT column_name, data_type
   FROM information_schema.columns
   WHERE table_schema = 'public' AND table_name = 'transactions'
     AND column_name IN ('payment_fee','mayar_invoice_id','mayar_transaction_id','payment_link','payment_detail','last_checked_at');

   -- 2. Cek tabel payment_deliveries & RLS aktif
   SELECT relname, relrowsecurity
   FROM pg_class
   WHERE relname = 'payment_deliveries';

   -- 3. Cek UNIQUE index referral_rewards(transaction_id)
   SELECT indexname FROM pg_indexes
   WHERE schemaname = 'public' AND tablename = 'referral_rewards'
     AND indexname = 'referral_rewards_transaction_id_uniq';
   ```
4. **Uji idempotensi RPC `claim_payment_delivery`** (pakai transaksi dummy lalu bersihkan kembali):
   - Panggilan ke-1 dengan `p_transaction_id = 'test-claim-001'` harus mengembalikan `'claimed'`.
   - Panggilan ke-2 dengan ID yang sama dalam 2 menit harus mengembalikan `'processing'`.
   - Hapus baris `'test-claim-001'` dari `payment_deliveries` setelah selesai uji.

**Kriteria selesai:** 6 kolom `transactions` ada, `payment_deliveries` punya `relrowsecurity = true`, index unik `referral_rewards` ada, dan uji `claim_payment_delivery` mengembalikan `claimed` lalu `processing`.

---

### Langkah 2 — Verifikasi Konfigurasi Env & Deploy ke Vercel

1. Pastikan di Vercel Project Settings → Environment Variables (Preview & Production) sudah terisi dan **sudah di-redeploy** setelah env ditambahkan:
   - `MAYAR_API_KEY` (production key V2, hanya server — tanpa prefix `NEXT_PUBLIC_`)
   - `MAYAR_WEBHOOK_SECRET` (minimal 32 karakter acak, tanpa spasi/slash)
   - `PAYMENT_PROVIDER=mayar`
2. Pastikan commit terbaru sudah di-push dan deployment Vercel berstatus **Ready**.
3. *(Hardening R-1 — sangat disarankan sebelum Go-Live Production)*:
   - Cek seluruh pemakaian `NEXT_PUBLIC_SUPABASE_SERVICE_ROLE_KEY` di `front/`.
   - Jika disetujui user, ubah ke `SUPABASE_SERVICE_ROLE_KEY` (tanpa prefix `NEXT_PUBLIC_`) di kode dan di env Vercel agar service role key tidak pernah terpapar ke client bundle.

---

### Langkah 3 — Daftarkan & Uji Webhook Mayar

1. Susun Webhook URL (ganti `<domain>` dengan URL Preview/Production Vercel dan `<MAYAR_WEBHOOK_SECRET>` dengan nilai env):
   ```text
   https://<domain>/api/webhooks/mayar/<MAYAR_WEBHOOK_SECRET>
   ```
2. Di **Dashboard Mayar** (`https://web.mayar.id`) → **Integration** → **Webhook**:
   - Masukkan URL di atas pada kolom Webhook URL.
   - Aktifkan event `payment.received`.
   - Simpan konfigurasi.
3. **Verifikasi endpoint webhook:**
   - Klik **Test Webhook** di Dashboard Mayar → pastikan status respon **`200 OK`** (`{"received":true}`).
   - Uji proteksi secret salah (via curl/PowerShell):
     ```powershell
     Invoke-WebRequest -Method POST -Uri "https://<domain>/api/webhooks/mayar/invalid-secret-test" -ContentType "application/json" -Body '{"event":"payment.received"}' -SkipHttpErrorCheck
     ```
     Harus mengembalikan **`404 Not Found`**.
   - Uji batas ukuran body (> 16 KB) ke URL valid → harus mengembalikan **`413 Payload Too Large`**.

---

### Langkah 4 — Pembersihan Kode Lama & Audit Keamanan

1. Cek apakah `front/app/(admin)/admin/confirmation/ConfirmationClient.tsx` dan `front/app/(admin)/admin/confirmation/loading.tsx` masih di-import oleh file lain:
   - Jika tidak dipakai lagi (karena `page.tsx` sudah redirect ke `/admin/payment`), hapus kedua file tersebut agar repo tetap bersih.
2. Cek `front/lib/actions/checkout-actions.ts`: pastikan tidak ada `console.log` yang mencetak key/JWT/PII saat produksi.
3. Jalankan ulang validasi lengkap di folder `front/`:
   ```powershell
   cd front
   npm test
   npm run lint
   npm run build
   ```

---

### Langkah 5 — Pengujian End-to-End Live (Paket Uji Nominal Minimum QRIS)

> Sandbox Mayar sedang maintenance, sehingga uji dilakukan live memakai paket uji tersembunyi (`is_published = false`) dengan nominal minimum QRIS.

| Tahap | Skenario Uji | Ekspektasi Lulus |
|---|---|---|
| **A. Create & Pricing** | Buka `/registration?packageId=<id-paket-uji>`. Cek rincian harga di UI, lalu submit form. | UI tampilkan `packages.price` + fee QRIS 0,7% + total (sama dengan DB). Tidak ada 3 angka unik & tidak ada tombol WA. QRIS dinamis tampil, kolom `transactions` terisi `payment_fee`, `mayar_invoice_id`, `mayar_transaction_id`, `payment_detail`. |
| **A2. Reuse & 429** | Reload halaman checkout saat order masih `pending`. | State order pulih dari server (tanpa buat invoice baru). Jika memicu create ulang < 1 menit, muncul pesan `"Tunggu 1 menit lalu coba lagi."` |
| **B. Polling** | Bayar QRIS saat tab checkout terbuka (webhook boleh dimatikan sementara). | Status berubah ke Tahap 4 ("Pembayaran Berhasil"), `transactions.status = 'paid'`, `members.membership_tier` naik, `payment_deliveries.status = 'completed'`, email kredensial terkirim. |
| **C. Webhook** | Daftar lagi, setelah QR muncul **tutup tab browser**, lalu bayar QRIS. | Webhook masuk → verifikasi ke `GET /transactions/{id}` → settlement otomatis berjalan (`metadata.settled_by = 'webhook'`, `Delivery: OK (webhook)`). |
| **D. Admin Monitoring & Fallback** | Buka `/admin/payment`, klik **Detail Proses** dan coba tombol **Cek Status Mayar** pada transaksi pending. | Modal menampilkan timeline lengkap (`created_at`, `expired_at`, `last_checked_at`, `paid_at`, `completed_at`), data invoice Mayar (bisa disalin), rincian biaya & fee QRIS, status member & delivery. Tidak ada tombol approve manual. |
| **E. Idempotensi** | Kirim ulang payload webhook untuk transaksi yang sudah `paid`. | Respon tetap `200 OK`, tidak ada duplikat di `referral_rewards`, `commission_ledger`, maupun email ganda. |
| **F. Expiry** | Biarkan QR melewati `expired_at` lalu buka/poll halaman checkout. | UI menampilkan status kedaluwarsa + tombol **"Buat QR Baru"**, `transactions.status` berubah ke `expired`. |

*Catatan observasi saat Tahap A & C:* catat bentuk aktual `paymentDetail` (Q-1) dan field `transactionId` di payload webhook Mayar (Q-2). Jika `qrString` ternyata `null` karena struktur `paymentDetail` berbeda dari `qr_code.channel_properties.qr_string`, sesuaikan parser di `front/lib/mayar/payment-detail.ts` + unit test-nya.

---

### Langkah 6 — Migrasi Production & Penutupan Dokumentasi

**Hanya jalankan setelah Langkah 1–5 lulus dan user memberi izin eksplisit:**

1. Selesaikan terlebih dahulu transaksi `pending` lama (jika masih ada yang memakai kode unik manual) sebelum mengaktifkan penuh di production.
2. Terapkan migrasi `front/supabase/migrations/20261212151500_mayar_native_checkout.sql` ke **Supabase Production (`wmuzvefmrbgffftkpdnx`)**, lalu verifikasi skema identik dengan dev.
3. Daftarkan Webhook URL production di Dashboard Mayar dan lakukan 1 smoke test pembayaran nyata (lalu bersihkan data uji).
4. Perbarui status dokumen project sesuai `docs/plan/2026-12-10-fase-6-mayar-native-checkout.md` §9:
   - `docs/product/PRD.md` (status F-16, F-17, F-20, tutup O-5)
   - `docs/product/APPFLOW.md` (J-2 langkah 4–5, S-18)
   - `docs/engineering/TECHNICAL-REQUIREMENTS.md` (TR-09 bersyarat, TR-10 terpenuhi, TR-21–TR-25)
   - `docs/design/design-web.md` (C-22) & `docs/design/design-admin.md` (C-44 `/admin/payment`)
   - `docs/testing/TESTING-GUIDE.md` (test #2 ✅, checklist F-20)
   - `docs/plan/IMPLEMENTATION-PLAN.md` (status Fase 6 ✅, R-3 ditutup)

---

## 3. Rencana Rollback Darurat

Jika terjadi kendala kritis setelah go-live:
1. Ubah environment variable di Vercel: `PAYMENT_PROVIDER=manual`, lalu redeploy.
2. Checkout akan kembali ke alur manual tanpa perlu revert kode atau rollback migrasi database.
