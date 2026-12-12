# Implementation Plan — Mayar Native Checkout (QRIS)

> **Tanggal:** 10 Desember 2026
> **Acuan utama:** [`2026-12-10-mayar-native-checkout-guide.md`](./2026-12-10-mayar-native-checkout-guide.md) (panduan native checkout Mayar V2)
> **Menggantikan:** `_archive/features/payment/mayar-integration-plan.md` dan `mayar-implementation-plan.md` (keduanya masih memakai V1 dan menganggap webhook sebagai bukti bayar)
> **Status:** Draft — menunggu keputusan di bagian 9

---

## 1. Tujuan & Ruang Lingkup

Ganti alur bayar manual (QRIS statis + kode unik 3 digit + konfirmasi admin) dengan **QRIS dinamis Mayar** yang dirender langsung di halaman checkout. Akses member terbuka otomatis setelah transaksi terbaca `paid` dari API Mayar.

**Termasuk:**
- Channel **QRIS saja** (`paymentMethod: "qris"`).
- Pendaftaran member lewat `/registration` (`registerMemberAction`).
- Settlement otomatis lewat 3 jalur: webhook, polling browser, cron reconcile.
- Konfirmasi manual admin tetap ada sebagai jalur cadangan, memakai fungsi settlement yang sama.

**Tidak termasuk (fase berikutnya):**
- Virtual Account dan e-wallet. VA butuh masa tenggang dan e-wallet butuh allowlist deeplink.
- Pencairan komisi afiliasi otomatis. `processCashoutAction` tetap manual.
- Refund otomatis.

---

## 2. Kondisi Sekarang (hasil audit kode)

| Bagian | Lokasi | Perilaku |
|---|---|---|
| Registrasi | `front/lib/actions/checkout-actions.ts` → `registerMemberAction` | Buat auth user → upsert `members` (`payment_status: 'pending'`) → insert `transactions` (`status: 'pending'`, `unique_code`, `payment_method: 'Transfer Bank'`) → kirim email instruksi transfer |
| Harga | idem | Dihitung ulang di server dari `packages.price` dan voucher. Sudah aman dari manipulasi client |
| UI bayar | `front/app/(checkout)/registration/CheckoutClient.tsx` | `qrisGenerated` menampilkan QRIS statis + kode unik. State disimpan di `localStorage` (`pangkreas_checkout_state`, 3 jam) |
| Konfirmasi | `front/lib/actions/referral-actions.ts` → `confirmPaymentWithRewardAction` | Hanya admin. Set `transactions.status = 'paid'`, update tier member, catat komisi (`referral_rewards`, `commission_ledger`, `commission_balance`), kirim email kredensial login |
| Admin UI | `front/app/(admin)/admin/confirmation/ConfirmationClient.tsx` | Menampilkan kode unik dan tombol konfirmasi |
| Env | `front/.env` | `MAYAR_API_KEY` dan `MAYAR_WEBHOOK_SECRET` sudah ada (jenis key belum diverifikasi) |
| Belum ada | — | Route webhook, cron, library render QR, kolom Mayar di DB |

**Masalah idempotensi yang ada sekarang:** di `confirmPaymentWithRewardAction`, pengecekan `tx.status === "paid"` dan update-nya terpisah, tidak atomic. Dua pemanggilan bersamaan (misalnya webhook dan polling) bisa mencatat komisi dua kali. Fase 3 menutup celah ini.

---

## 3. Fakta API Mayar V2 (dicek dari docs.mayar.id, 10 Des 2026)

| Endpoint | Detail |
|---|---|
| `POST https://api.mayar.id/hl/v2/invoices/create` | Body wajib: `name`, `email`, `mobile`, `items[]` (`quantity`, `rate`, `description`). Opsional: `description`, `expiredAt` (ISO 8601 UTC), `paymentMethod` (`qris`), `extraData` (object). Response `data`: `id`, `transactionId`, `link`, `expiredAt` (epoch ms), `extraData`. `paymentDetail` **tidak didokumentasikan**, lihat `2026-12-10-mayar-native-checkout-guide.md` |
| `GET https://api.mayar.id/hl/v2/transactions/{id}` | Response `data`: `id`, `status` (`paid` / `unpaid` / `created` / `expired`), `amount`, `extraData`, `paymentMethod` (`QRIS`, huruf besar), `customer.email`, `invoiceCode`, `expirationDate` |
| `POST https://api.mayar.id/hl/v2/webhooks/update` | Mendaftarkan `urlHook` |
| Webhook masuk | Event `payment.received`. Field: `data.id`, `data.status`, `data.customerEmail`, `data.amount`, dan lain-lain. **Tanpa signature**, dan tidak ada field transaction ID yang terdefinisi |
| Rate limit | 50 request/menit per API key. `429` + `Retry-After` |
| Duplikat | `429 "Duplicate request detected..."` untuk customer + nominal yang sama dalam 1 menit |
| Channel nonaktif | `400 Payment method "..." is not available or disabled` |

---

## 4. Desain Alur

```text
[Buyer isi form] ──► registerMemberAction
                      ├─ buat auth user + members + transactions (pending)   ← order ditulis DULU
                      └─ createMayarInvoice(orderId)
                           ├─ POST /invoices/create { paymentMethod: "qris", extraData: { orderId } }
                           ├─ simpan mayar_invoice_id, mayar_transaction_id, payment_link,
                           │   payment_detail (ternormalisasi), expired_at
                           └─ return { qrString | null, link, expiredAt }
[CheckoutClient] render QR (atau tombol ke `link` jika qrString null) + countdown
     │
     ├─ poll tiap 5 s / 15 s ──► checkPaymentStatusAction(orderId) ─┐
     │                                                              │
[Mayar webhook] ──► /api/webhooks/mayar/[secret] ───────────────────┤
                                                                    │
[Cron tiap 5 menit] ──► /api/cron/mayar-reconcile (≤10 order) ──────┤
                                                                    ▼
                                    claimRead (CAS last_checked_at)
                                    GET /transactions/{mayar_transaction_id}
                                    status === "paid" && extraData.orderId === order_id
                                    && amount === final_amount ?
                                                                    ▼
                                    settleTransaction(txId, mayarTx)   ← satu fungsi
                                    ├─ claim payment_deliveries (atomic, lease)
                                    ├─ UPDATE transactions SET status='paid' WHERE status='pending'
                                    ├─ update tier member, komisi referral, email kredensial
                                    └─ delivery = completed  (gagal → failed + last_error)
```

**Aturan yang tidak boleh dilanggar** (dari `2026-12-10-mayar-native-checkout-guide.md`):
1. Bukti bayar hanya `GET /transactions/{id}` dengan `status === "paid"`. Webhook, redirect, dan QR yang tampil **bukan** bukti.
2. Harga dan channel hanya diambil dari data server.
3. API key tidak pernah keluar dari server.
4. Parser `paymentDetail` tidak boleh throw. Kalau formatnya tidak dikenali, fallback ke `link`.
5. Setiap pembacaan ke Mayar harus lewat klaim `last_checked_at`.

---

## 5. Perubahan Database (migrasi baru)

File: `front/supabase/migrations/2026121xxxxxxx_mayar_native_checkout.sql`

```sql
-- 1. Kolom Mayar di transactions (expired_at, payment_method, metadata sudah ada)
ALTER TABLE public.transactions
  ADD COLUMN mayar_invoice_id     text UNIQUE,
  ADD COLUMN mayar_transaction_id text UNIQUE,
  ADD COLUMN payment_link         text,
  ADD COLUMN payment_detail       jsonb,          -- objek TERNORMALISASI, bukan payload provider
  ADD COLUMN last_checked_at      timestamptz;

CREATE INDEX transactions_pending_mayar_idx
  ON public.transactions (created_at)
  WHERE status = 'pending' AND mayar_transaction_id IS NOT NULL;

-- 2. Tabel delivery (kontrak persistence dari 2026-12-10-mayar-native-checkout-guide.md)
CREATE TABLE public.payment_deliveries (
  transaction_id  text PRIMARY KEY,              -- mayar_transaction_id
  order_id        text NOT NULL REFERENCES public.transactions(order_id),
  status          text NOT NULL CHECK (status IN ('processing','completed','failed')),
  source          text NOT NULL CHECK (source IN ('webhook','poll','cron','manual')),
  attempt_count   int  NOT NULL DEFAULT 1,
  last_error      text,
  locked_until    timestamptz,
  updated_at      timestamptz NOT NULL DEFAULT now(),
  completed_at    timestamptz
);
ALTER TABLE public.payment_deliveries ENABLE ROW LEVEL SECURITY;  -- hanya service role

-- 3. Gerbang kedua di domain: satu reward per transaksi
--    (cek dulu tidak ada duplikat lama sebelum menjalankan ini)
ALTER TABLE public.referral_rewards
  ADD CONSTRAINT referral_rewards_transaction_id_key UNIQUE (transaction_id);

-- 4. Klaim delivery atomic
CREATE OR REPLACE FUNCTION public.claim_payment_delivery(
  p_transaction_id text, p_order_id text, p_source text, p_lease interval DEFAULT '2 minutes'
) RETURNS text LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE v_status text;
BEGIN
  INSERT INTO payment_deliveries (transaction_id, order_id, status, source, locked_until)
  VALUES (p_transaction_id, p_order_id, 'processing', p_source, now() + p_lease)
  ON CONFLICT (transaction_id) DO UPDATE
     SET status = 'processing', source = p_source,
         attempt_count = payment_deliveries.attempt_count + 1,
         locked_until = now() + p_lease, updated_at = now()
   WHERE payment_deliveries.status = 'failed'
      OR (payment_deliveries.status = 'processing' AND payment_deliveries.locked_until < now())
  RETURNING status INTO v_status;

  IF v_status IS NOT NULL THEN RETURN 'claimed'; END IF;
  SELECT status INTO v_status FROM payment_deliveries WHERE transaction_id = p_transaction_id;
  RETURN v_status;  -- 'completed' → sudah selesai, 'processing' → worker lain aktif
END $$;
REVOKE ALL ON FUNCTION public.claim_payment_delivery FROM public, anon, authenticated;
```

**Klaim baca** (CAS `last_checked_at`) dijalankan dari kode dengan service role:

```ts
const { data } = await admin.from("transactions")
  .update({ last_checked_at: now.toISOString() })
  .eq("id", txId).eq("status", "pending")
  .or(`last_checked_at.is.null,last_checked_at.lt.${new Date(now.getTime() - gapMs).toISOString()}`)
  .select("id").maybeSingle();
if (!data) return { claimed: false }; // pemanggil lain sedang membaca, ini jawaban normal
```

Setelah migrasi: perbarui `docs/engineering/database/schema.sql` dan `migration-reference-prod.md`.

---

## 6. Perubahan Kode

### Fase 1 — Fondasi Mayar (`front/lib/mayar/`)

| File | Isi |
|---|---|
| `client.ts` | `mayarFetch<T>()` + `MayarError` (salin dari `2026-12-10-mayar-native-checkout-guide.md`). Cek HTTP status **dan** `statusCode` di body. Bedakan `429` duplikat dan `429` rate limit dari isi `messages` dan header `Retry-After`. Baca `process.env.MAYAR_API_KEY`, throw kalau kosong. Tambahkan `import "server-only"` |
| `invoice.ts` | `createQrisInvoice({ orderId, name, email, mobile, amount, description, expiresInMinutes = 60 })` dan `getTransaction(id)` |
| `payment-detail.ts` | `parsePaymentDetail(value): { type: "QR_CODE"; qrString: string; expiresAt: string \| null } \| null`. Hanya QRIS di fase ini; tipe lain → `null`. Tidak pernah throw |
| `payment-detail.test.ts` | Test kecil: payload QRIS valid, payload kosong, tipe tidak dikenal, `qr_string` bukan string. Semua yang tidak valid harus menghasilkan `null` tanpa throw |

Catatan:
- `mobile` wajib. Pakai `members.whatsapp_number` yang sudah dibersihkan. Format (`08…` atau `62…`) dikonfirmasi ke tim Mayar.
- `items`: satu baris `{ quantity: 1, rate: final_amount, description: package.name }`.
- `extraData`: `{ orderId }`. Data pribadi tidak dimasukkan.

### Fase 2 — Create invoice di registrasi

`front/lib/actions/checkout-actions.ts`:
1. Di `registerMemberAction`, kalau `validFinalPrice > 0`: `unique_code = 0`, `final_amount = validFinalPrice`, `payment_method = 'QRIS (Mayar)'`.
2. Setelah insert `transactions` berhasil, panggil `createMayarInvoiceAction(orderId)`.
3. **Kalau create gagal**: auth user, member, dan transaksi **tidak** di-rollback (order sudah tertulis sebagai bukti). UI menampilkan pesan dan tombol "Coba lagi", yang memanggil `createMayarInvoiceAction(orderId)` lagi.
4. `createMayarInvoiceAction(orderId)`, server action baru:
   - Ambil transaksi berdasarkan `order_id` dengan service role. Pastikan masih `pending`.
   - Kalau sudah ada `payment_link` dan `expired_at > now()`, kembalikan data tersimpan (**reuse**, tanpa create ulang).
   - Kalau belum: create invoice dan simpan `mayar_invoice_id`, `mayar_transaction_id`, `payment_link`, `payment_detail` (hasil parse), `expired_at`.
   - Kalau dapat `429` duplikat: kembalikan "Tunggu 1 menit lalu coba lagi". Payload tidak diubah.
   - Return ke client hanya `{ qrString, link, expiredAt }`.
5. Email registrasi: hapus instruksi transfer dan kode unik. Ganti dengan link kembali ke halaman checkout.
6. Harga 0 (voucher 100%): tidak lewat Mayar, perilaku tetap seperti sekarang.

### Fase 3 — Settlement tunggal (`front/lib/payments/settle.ts`)

1. Pindahkan isi `confirmPaymentWithRewardAction` (langkah 2–6: resolve referrer, hitung reward, update transaksi, update member, komisi, email) ke `settleTransaction({ txId, source, actorId, rewardAmount?, notes? })`, tanpa cek admin.
2. Langkah pertama di dalamnya adalah gerbang domain yang atomic:
   ```ts
   const { data: won } = await admin.from("transactions")
     .update({ status: "paid", paid_at: now })
     .eq("id", txId).eq("status", "pending")
     .select("id").maybeSingle();
   if (!won) return { alreadySettled: true };
   ```
   Insert `referral_rewards` dilindungi constraint `UNIQUE (transaction_id)`.
3. `confirmPaymentWithRewardAction` tetap ada: cek admin → `settleTransaction({ source: "manual" })`. UI admin tidak berubah.
4. `settleFromMayar(mayarTx, source)`:
   - Validasi `mayarTx.status === "paid"`.
   - Validasi `mayarTx.extraData?.orderId` cocok dengan transaksi lokal.
   - Validasi `mayarTx.amount === final_amount`.
   - `claim_payment_delivery` → kalau `'claimed'`, jalankan `settleTransaction` → set delivery `completed`, atau `failed` + `last_error` kalau gagal.
   - `tier_changed_by` diisi `null` untuk jalur otomatis, dan sumbernya dicatat di `transactions.metadata.settled_by`.

### Fase 4 — Tiga jalur konfirmasi

| Jalur | File | Detail |
|---|---|---|
| Polling | `checkPaymentStatusAction(orderId)` di `checkout-actions.ts` | Kalau sudah `paid`, langsung return. Kalau belum: klaim baca (gap 15 s di 2 menit pertama, 60 s setelahnya) → `getTransaction` → `settleFromMayar(tx, "poll")`. Return `{ status }` saja |
| Webhook | `front/app/api/webhooks/mayar/[secret]/route.ts` | Bandingkan `secret` dengan `MAYAR_WEBHOOK_SECRET` pakai `crypto.timingSafeEqual`; tidak cocok → `404`. Tolak body > 16 KB (hitung byte). Payload hanya dipakai sebagai **petunjuk**: cari ≤5 transaksi `pending` milik `data.customerEmail` dengan `final_amount = data.amount` → untuk tiap kandidat: klaim baca → `getTransaction` → `settleFromMayar(tx, "webhook")`. Selalu balas `200` setelah diproses supaya Mayar tidak retry tanpa henti. Log tanpa PII |
| Cron | `front/app/api/cron/mayar-reconcile/route.ts` | Header `Authorization: Bearer ${CRON_SECRET}`. Ambil ≤10 transaksi `pending` yang punya `mayar_transaction_id` dan `last_checked_at` > 1 menit lalu. Ambil juga yang sudah lewat `expired_at` (sekali baca terakhir, lalu set `status = 'expired'` kalau Mayar bilang `expired`). Berhenti kalau kena `429` |

Rate limit webhook: cukup secret di path + batas body di fase ini. Rate limit per IP ditambahkan kalau ada abuse (catat sebagai `shortcut:` di kode).

### Fase 5 — UI checkout

`front/app/(checkout)/registration/CheckoutClient.tsx`:
1. Ganti gambar QRIS statis dengan QR dari `qrString`. Butuh dependency render QR (usulan: `qrcode.react`, tanpa dependensi tambahan). Kalau `qrString` null, tampilkan tombol "Bayar di halaman Mayar" ke `link`.
2. Countdown dari `expiredAt`. Saat habis: tampilkan "QR kedaluwarsa" dan tombol "Buat QR baru", yang memanggil `createMayarInvoiceAction`. Server membuat invoice baru kalau yang lama sudah lewat.
3. Polling `checkPaymentStatusAction` tiap 5 s di 2 menit pertama, tiap 15 s setelahnya, dan berhenti saat `paid`, `expired`, atau tab disembunyikan (`document.visibilityState`).
4. `paid` → tampilkan sukses: "Kredensial login dikirim ke email".
5. `localStorage`: simpan `orderId` saja, bukan harga atau kode unik. Saat reload, ambil ulang state dari server.
6. Hapus tampilan kode unik dan instruksi transfer.

`ConfirmationClient.tsx`: tampilkan `payment_method`, link invoice Mayar, dan status delivery. Kode unik hanya ditampilkan untuk transaksi lama (`unique_code > 0`).

### Fase 6 — Config & ops

| Item | Nilai |
|---|---|
| `MAYAR_API_KEY` | Key **V2 production**, server only. Jangan memakai prefix `NEXT_PUBLIC_` |
| `MAYAR_WEBHOOK_SECRET` | Acak ≥32 karakter (`openssl rand -hex 32`) |
| `CRON_SECRET` | Baru, acak ≥32 karakter |
| URL webhook | `https://<domain>/api/webhooks/mayar/<MAYAR_WEBHOOK_SECRET>`, didaftarkan di dashboard Mayar atau lewat `POST /webhooks/update` |
| Penjadwal | Tergantung hosting (bagian 9). Vercel Cron (`vercel.json`), Supabase `pg_cron` + `pg_net`, atau cron-job.org |

---

## 7. Strategi Testing (tanpa sandbox)

Menurut tim Mayar, **sandbox sedang maintenance**, jadi testing langsung dilakukan di production (live). Konsekuensinya:

- Setiap invoice yang dibayar memakai **uang nyata**.
- Kriteria dari tim Mayar: **QR berhasil tampil = create invoice berhasil**. Status bayar dicek lewat `GET /transactions/{id}`.

> ⚠️ **QR tampil hanya membuktikan create invoice berhasil, bukan bahwa alur bayar berjalan.** Settlement (update member, komisi, email) baru terbukti setelah ada pembayaran nyata yang terbaca `paid` dari `GET /transactions/{id}`. Tahap B dan C di bawah tetap wajib.

**Persiapan:**
- Buat paket uji **tersembunyi** (tidak tampil di landing) dengan harga terkecil yang diizinkan QRIS (tanyakan minimumnya ke tim Mayar), atau voucher khusus uji.
- Pakai email dan nomor WA milik tim untuk akun uji, lalu hapus atau tandai setelah selesai.
- Webhook butuh URL publik. Untuk uji dari lokal pakai tunnel (`cloudflared tunnel` atau `ngrok`). Lebih aman lagi pakai preview deploy.
- API key live di `.env` lokal berarti mesin lokal bisa membuat tagihan nyata. Jangan commit `.env`.

| Tahap | Langkah | Lulus jika |
|---|---|---|
| **A. Create** | Daftar dengan paket uji | QR tampil (sesuai kriteria tim Mayar). Baris `transactions` berisi `mayar_invoice_id`, `mayar_transaction_id`, `payment_detail`. Invoice terlihat di dashboard Mayar. `GET /transactions/{id}` mengembalikan status selain `paid` |
| **A2. Fallback** | Simulasikan `paymentDetail` kosong (unit test parser) | Tombol ke `link` tampil, tidak ada error |
| **A3. Reuse & duplikat** | Reload halaman; klik "Coba lagi" dalam 1 menit | Invoice lama dipakai ulang; `429` duplikat menampilkan pesan "tunggu 1 menit" |
| **B. Bayar (polling)** | Scan dan bayar QR nominal terkecil, webhook belum didaftarkan | Polling membaca `paid` → member `paid` + tier naik → email kredensial terkirim → `payment_deliveries.status = completed` |
| **C. Webhook** | Daftarkan URL webhook, ulangi pembayaran baru, tutup tab sebelum bayar | Webhook memicu settlement. Secret salah → `404`. Kirim ulang webhook yang sama → tetap 1 fulfillment |
| **D. Cron** | Bayar dengan tab tertutup dan webhook dimatikan sementara | Cron melunasi dalam ≤1 siklus |
| **E. Idempotensi** | Panggil polling + webhook + konfirmasi admin bersamaan untuk transaksi yang sama | Tepat 1 `referral_rewards`, 1 entri `commission_ledger`, 1 email |
| **F. Expiry** | Biarkan QR uji lewat 1 jam tanpa dibayar | UI menampilkan "kedaluwarsa"; cron menandai `expired` |
| **G. Log** | Periksa log server | Tidak ada API key, tidak ada payload mentah |

Uang uji: tanyakan ke tim Mayar apakah bisa di-refund. Kalau tidak, catat sebagai biaya uji.

---

## 8. Urutan Kerja & Estimasi

| # | Fase | Estimasi | Bisa diuji tanpa bayar? |
|---|---|---|---|
| 1 | Migrasi DB (bagian 5) di dev | 0,5 hari | Ya |
| 2 | `lib/mayar/*` + test parser | 0,5 hari | Ya |
| 3 | Create invoice di registrasi + `createMayarInvoiceAction` | 1 hari | Ya → **Tahap A** |
| 4 | Ekstraksi `settleTransaction` + gerbang atomic | 1 hari | Ya, lewat konfirmasi admin manual |
| 5 | Polling + UI QR + countdown | 1 hari | Sebagian → **Tahap B** butuh bayar |
| 6 | Webhook + cron + env production | 1 hari | **Tahap C–D** butuh bayar |
| 7 | Uji E–G, migrasi ke prod, go-live | 0,5 hari | — |

**Rollout:** gunakan flag env `PAYMENT_PROVIDER=mayar|manual` (default `manual`). Kalau ada masalah setelah go-live, kembalikan ke `manual` tanpa revert kode. Transaksi `pending` lama (dengan kode unik) tetap dikonfirmasi manual oleh admin.

---

## 9. Keputusan & Pertanyaan Terbuka

**Ditanyakan ke tim Mayar:**
1. Path field `paymentDetail` untuk QRIS di response create. Apakah `qr_code.channel_properties.qr_string` sesuai `2026-12-10-mayar-native-checkout-guide.md`?
2. Field di payload webhook `payment.received` yang sama dengan `transactionId` dari create (dokumen tidak mendefinisikannya).
3. Nominal minimum QRIS dan apakah uang uji live bisa di-refund.
4. Format `mobile` yang diterima (`08…` atau `62…`).
5. Apakah `MAYAR_API_KEY` di `.env` sekarang adalah key V2 production.
6. Kapan sandbox kembali aktif, untuk regresi berikutnya.

**Diputuskan tim internal:**
1. Hosting production (menentukan penjadwal cron).
2. Masa hidup QR: usulan 60 menit.
3. Fee QRIS 0,7% ditanggung siapa. Usulan: komunitas, harga tetap.
4. Konfirmasi manual admin dipertahankan sebagai cadangan. Usulan: ya, lewat `settleTransaction`.

---

## 10. Checklist Go-Live (dari `2026-12-10-mayar-native-checkout-guide.md`)

- [ ] API key production disimpan di secret store hosting, tidak ada di bundle client.
- [ ] Channel QRIS aktif di akun Mayar.
- [ ] `paymentMethod` diambil dari halaman docs terbaru (`qris`).
- [ ] Order ditulis sebelum create; `extraData.orderId` terisi.
- [ ] Parser `paymentDetail` tidak throw dan fallback ke `link`.
- [ ] Webhook memakai secret di path dan batas ukuran body.
- [ ] Fulfillment hanya dari `GET /transactions/{id}` dengan status `paid`.
- [ ] Fulfillment idempotent (`payment_deliveries` + `UPDATE … WHERE status='pending'` + unique `referral_rewards`).
- [ ] Cron reconcile berjalan.
- [ ] Setiap pembacaan ke provider lewat klaim `last_checked_at`.
- [ ] Satu pembayaran nyata terverifikasi di dashboard Mayar dan di DB.
