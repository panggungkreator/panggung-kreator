# Fase 6 — Mayar Native Checkout (QRIS)

| | |
|---|---|
| **Tanggal** | 10 Desember 2026 (revisi 11 Desember 2026) |
| **Status** | 🟡 Draft, menunggu persetujuan keputusan di [§8](#8-keputusan--pertanyaan-terbuka) |
| **Fitur** | [F-20](../../product/PRD.md#54-registrasi-pembayaran--akademi) (baru), mengubah F-16 dan F-17 |
| **Menutup** | Risiko R-3 di [IMPLEMENTATION-PLAN §3](../IMPLEMENTATION-PLAN.md#3-risiko-utama) · TR-10 di [TECHNICAL-REQUIREMENTS](../../engineering/TECHNICAL-REQUIREMENTS.md) · test otomatis #2 di [TESTING-GUIDE §2](../../testing/TESTING-GUIDE.md#2-test-otomatis-yang-perlu-dibuat-dulu) |
| **Bergantung pada** | Fase 8 (hardening), minimal R-1, sebelum go-live |
| **Acuan** | [Panduan Mayar native checkout](mayar-native-checkout-guide.md) · `https://dev.mayar.id/` · Mayar API V2 `https://api.mayar.id/hl/v2` (`https://docs.mayar.id/llms.txt`) |
| **Draft lama** | [`_archive/plan/2026-12-10-fase-6-mayar-native-checkout-draft.md`](../../_archive/plan/2026-12-10-fase-6-mayar-native-checkout-draft.md) |

---

## 1. Ringkasan

**Sekarang (J-2 di [APPFLOW](../../product/APPFLOW.md)):** buyer transfer ke QRIS statis dengan kode unik 3 digit, lalu mengirim konfirmasi pembayaran ke WhatsApp agar admin memverifikasi manual di `/admin/confirmation` (A-07).

**Target:** layar bayar S-18 menampilkan **QRIS dinamis dari Mayar** (satu-satunya metode pembayaran saat ini) dengan rincian harga dari `packages.price` + biaya layanan QRIS 0,7% yang dihitung sepenuhnya di backend. Bagian kode unik 3 digit dan instruksi kirim konfirmasi pembayaran dihapus dari checkout. Halaman admin A-07 diganti path-nya dari `/admin/confirmation` menjadi `/admin/payment`. Setelah buyer membayar, sistem memverifikasi status transaksi lewat API Mayar, lalu otomatis menjalankan pelunasan: transaksi `paid`, tier naik, komisi referral, dan email kredensial.

Karena aplikasi di-host di **Vercel** dengan database **Supabase** (tanpa background worker/cron), pelunasan berjalan sepenuhnya otomatis lewat **polling browser + webhook Mayar**, dengan tombol **"Cek Status Mayar"** di A-07 hanya untuk memicu sinkronisasi ke API Mayar jika webhook terlewat (tidak ada konfirmasi/approve manual oleh admin).

| Dalam lingkup | Di luar lingkup |
|---|---|
| Native checkout **QRIS saja** di `/registration` | Virtual Account, e-wallet, over-the-counter, atau pemilih channel |
| Settlement otomatis lewat polling browser & webhook | Cron job reconcile terjadwal (diganti tombol cek status di admin) |
| Halaman A-07 sebagai monitoring + tombol "Cek Status Mayar" (verifikasi ke API Mayar) | Konfirmasi pembayaran manual oleh admin (F-17 dihapus untuk alur Mayar) |
| Lazy check status `expired` saat checkout dibuka/di-poll atau dilihat admin | Pencairan komisi otomatis (payout tetap manual, F-28) · refund otomatis |
| Flag `PAYMENT_PROVIDER` untuk rollback darurat | Transaksi Akademi lain selain registrasi |

---

## 2. Keterlacakan

| Jenis | ID | Perubahan |
|---|---|---|
| Fitur | F-20 | Baru, status ⏳ → ✅ saat fase selesai |
| | F-16 | QRIS statis + kode unik diganti QRIS dinamis |
| | F-17 | Digantikan oleh F-20 (tanpa konfirmasi manual admin; A-07 jadi monitoring + tombol "Cek Status Mayar") |
| Screen | S-18 `/registration` | Tahap 3–4 checkout berubah: tampilkan rincian `packages.price` + fee QRIS 0,7% (dari backend), hapus 3 angka unik & bagian kirim konfirmasi bayar |
| | A-07 `/payment` *(sebelumnya `/confirmation`)* | Ganti route `/admin/confirmation` → `/admin/payment`; monitoring proses pendaftaran & pembayaran (timeline waktu, data invoice Mayar, status delivery, tombol "Cek Status Mayar") |
| Tabel | T-07 `transactions` | Kolom baru (Langkah 1), termasuk `payment_fee` |
| | T-25 `referral_rewards` | `UNIQUE (transaction_id)` |
| | **T-34 `payment_deliveries`** | Tabel baru |
| Komponen | C-22 Checkout | Panel QR + rincian biaya (dari backend) + countdown + status menggantikan QRIS statis, 3 angka unik, & tombol konfirmasi bayar |
| | C-44 Baris pembayaran admin | Pindah ke `/admin/payment`; tanpa approve manual Mayar; tambah badge metode/status, tombol "Cek Status Mayar", dan panel/modal detail proses pendaftaran & invoice |
| Requirement | TR-09 | Hanya berlaku saat `PAYMENT_PROVIDER=manual` |
| | TR-10 | Terpenuhi |
| | TR-21 – TR-25 | Baru (lihat §3) |

---

## 3. Requirement Fase Ini

Aturan pembayaran dari [panduan Mayar](mayar-native-checkout-guide.md), ditulis sebagai TR baru supaya bisa dirujuk di dokumen lain. Semuanya juga memenuhi G-3 (logika uang hanya di server dan idempoten).

| ID | Requirement | Alasan |
|---|---|---|
| TR-21 | Transaksi baru dianggap lunas **hanya** jika `GET /transactions/{id}` mengembalikan `status: "paid"`, `extraData.orderId` cocok, dan `amount` sama dengan `final_amount`. Webhook, redirect, dan QR yang tampil bukan bukti | Webhook Mayar tidak punya signature |
| TR-22 | Semua jalur pelunasan (polling, webhook, cek status admin) memanggil satu fungsi `settleTransaction` yang idempoten | Jalur-jalur ini bisa berjalan bersamaan |
| TR-23 | Order ditulis ke T-07 **sebelum** memanggil Mayar. `extraData.orderId` selalu diisi | Create yang gagal tetap meninggalkan jejak |
| TR-24 | Setiap pembacaan ke Mayar harus klaim `last_checked_at` dulu | Batas 50 request/menit untuk seluruh aplikasi |
| TR-25 | Kegagalan Mayar tidak menghapus akun atau order. Buyer bisa membuat ulang QR dari order yang sama | Sejalan dengan NFR-07 |

**Aturan khusus API V2 & QRIS-only** (dari [panduan Mayar](mayar-native-checkout-guide.md)):
- **Baca schema live dulu:** sebelum menulis request/response body, cek `https://docs.mayar.id/llms.txt` → `/api-reference-v2/invoice/create.md` dan `/api-reference-v2/transaction/detail.md`. Jangan memakai dokumentasi V1.
- **Wajib `POST /invoices/create` dengan `paymentMethod: "qris"`** (di-hardcode di server, tidak menerima pilihan metode dari client). **Jangan** pakai `POST /qr-codes/create` karena tidak membawa `transactionId` maupun `extraData`.
- **Normalisasi `paymentDetail`:** `paymentDetail` hanya muncul di response create (tidak ada di `GET /invoices/{id}`) dan bentuknya tidak didokumentasikan. Simpan objek hasil normalisasi milik kita sendiri (bukan raw object dari provider), parse ulang saat dibaca, dan selalu fallback ke hosted `link` bila `null`.
- **Kalkulasi harga & fee 100% di backend:** ambil `packages.price` dari DB, kurangi diskon voucher (jika ada) untuk mendapatkan `subtotal`, lalu tambahkan biaya layanan QRIS `0,7%` (`payment_fee = subtotal > 0 ? Math.ceil(subtotal * 0.007) : 0`) sehingga `final_amount = subtotal + payment_fee`. Jangan pernah mengambil harga, fee, atau total dari request client (mencegah manipulasi Inspect Element / DevTools).
- **Expiry QRIS:** bila `paymentDetail` menyertakan `channel_properties.expires_at` yang lebih awal dari `expiredAt` invoice, waktu yang lebih awal itulah yang dipakai sebagai batas berlaku QR.

NFR yang wajib dicek di fase ini: **NFR-01** (key hanya di server), **NFR-02** (RLS di T-34), **NFR-03** (validasi input), **NFR-04** (`.env` tidak di-commit), **NFR-07** (kegagalan email/Mayar tidak menggagalkan registrasi), **NFR-08** (layar bayar berfungsi di lebar 360px), **NFR-09** (aksesibilitas QR & live status).

---

## 4. Alur Baru (pengganti J-2 langkah 4–5)

```text
1. Buyer isi form       → registerMemberAction: auth user, members (pending), transactions (pending)   [TR-23]
2. Buat invoice QRIS    → POST /invoices/create { paymentMethod: "qris", extraData: { orderId } }
3. Tampilkan QR         → simpan invoice & normalized paymentDetail di T-07; C-22 render QR + countdown
4. Buyer bayar          → scan QRIS dari aplikasi bank / e-wallet
5. Cek status           → polling browser | webhook | cek status admin → GET /transactions/{transactionId}   [TR-21, TR-24]
6. Lunas                → settleTransaction(): T-07 paid → tier → T-25/T-26 → email kredensial         [TR-22]
```

Status `expired` ditandai secara *lazy* saat halaman checkout dibuka/di-poll melewati `expired_at` (setelah memastikan status di Mayar bukan `paid`), atau saat admin menekan **"Cek Status Mayar"** di A-07.

---

## 5. Langkah Pengerjaan

Kerjakan berurutan. Pola kode mengikuti [AGENTS.md §2](../../engineering/AGENTS.md#2-konvensi-kode): action `<verb><Noun>Action` dengan return `{ success, data?, error? }`, pesan error Bahasa Indonesia, log dengan tag `[namaAction]`, dan service role hanya di file server.

### Langkah 1 — Migrasi database · 0,5 hari

File: `front/supabase/migrations/<YYYYMMDDHHMMSS>_mayar_native_checkout.sql` (satu perubahan logis, tanpa mengubah migrasi lama).

- [ ] T-07 `transactions`: tambah `payment_fee integer NOT NULL DEFAULT 0`, `mayar_invoice_id text UNIQUE`, `mayar_transaction_id text UNIQUE`, `payment_link text`, `payment_detail jsonb`, `last_checked_at timestamptz`. Kolom `expired_at`, `payment_method`, dan `metadata` sudah ada.
- [ ] **T-34 `payment_deliveries`** dengan kolom:
  - `transaction_id` (PK, berisi `mayar_transaction_id`)
  - `order_id` → T-07
  - `status` (`processing` | `completed` | `failed`)
  - `source` (`webhook` | `poll` | `admin_check`)
  - `attempt_count`, `last_error`, `locked_until`, `updated_at`, `completed_at`
  - Trigger `update_updated_at_column`.
  - `ENABLE ROW LEVEL SECURITY`. Policy: anon dan member tidak punya akses; admin baca via `is_admin()`; tulis hanya lewat service role.
- [ ] Fungsi `claim_payment_delivery(p_transaction_id, p_order_id, p_source)`:
  - Return `claimed`, `completed`, atau `processing`.
  - Lease 2 menit; delivery berstatus `failed` atau lease kedaluwarsa boleh diklaim ulang.
  - `SECURITY DEFINER`, `EXECUTE` dicabut dari `anon` dan `authenticated`.
- [ ] T-25 `referral_rewards`: cek duplikat `transaction_id` yang sudah ada, bersihkan, lalu tambah `UNIQUE (transaction_id)`.
- [ ] Terapkan ke **dev**. Penerapan ke **prod** menunggu izin eksplisit ([AGENTS §3](../../engineering/AGENTS.md#3-guardrails), G-2).
- [ ] Di commit yang sama, perbarui [ARCHITECTURE](../../engineering/ARCHITECTURE.md):
  - kolom T-07 di §3.2
  - T-34 baru di §3.2
  - `claim_payment_delivery` di §3.7
  - baris RLS T-34 di §4

**Selesai jika:** migrasi lulus di dev, dan `claim_payment_delivery` yang dipanggil dua kali dengan ID sama mengembalikan `claimed`, lalu `processing`.

### Langkah 2 — Klien Mayar (QRIS-only) · 0,5 hari

Install dependency `server-only` (dan `vitest` bila D-5 disetujui). Folder baru: `front/lib/mayar/`. Semua file diberi `import "server-only"` (NFR-01).

- [ ] Verifikasi schema live `POST /invoices/create` dan `GET /transactions/{id}` dari `https://docs.mayar.id/llms.txt`.
- [ ] `client.ts`: `mayarFetch()` + `MayarError` (mengikuti [panduan Mayar](mayar-native-checkout-guide.md)).
  - Base URL: `https://api.mayar.id/hl/v2`.
  - Cek HTTP status **dan** `statusCode` di body (`messages` / `message`).
  - Bedakan `429` duplikat create dari `429` rate limit (`Retry-After`).
  - Baca `MAYAR_API_KEY` dari server env; throw kalau kosong.
- [ ] `invoice.ts`:
  - `createQrisInvoice()` dengan body `name`, `email`, `mobile` (dari `whatsapp_number`), `items: [{ quantity: 1, rate: final_amount, description: nama paket }]`, `paymentMethod: "qris"` (di-hardcode di server), `expiredAt` (+60 menit, ISO UTC), `extraData: { orderId }`.
  - `getTransaction(id)` → `GET /transactions/{id}`.
- [ ] `payment-detail.ts`:
  - `parsePaymentDetail()` khusus `QR_CODE`: membaca `qr_code.channel_properties.qr_string` (dan `qr_code.channel_properties.expires_at` bila ada).
  - Mengembalikan objek ternormalisasi `{ type: "QR_CODE", qrString, expiresAt? }` atau `null`. Tidak pernah throw.
  - Dipakai saat menyimpan response create **dan** saat membaca ulang dari kolom `payment_detail` di DB.
- [ ] Test parser (kasus: valid, kosong, tipe selain `QR_CODE`, `qr_string` bukan string, dengan/tanpa `expires_at`).

**Selesai jika:** test parser lulus, dan tidak ada import `@/lib/mayar` dari file `"use client"`.

### Langkah 3 — Buat invoice QRIS saat registrasi · 1 hari

File: [front/lib/actions/checkout-actions.ts](file:///D:/Community/Pangkreas/Project/panggung-kreator/front/lib/actions/checkout-actions.ts).

- [ ] Flag `PAYMENT_PROVIDER` (`manual` | `mayar`, default `manual`). Alur manual tidak berubah sama sekali saat flag `manual`.
- [ ] Helper server `calculateCheckoutPricing(packageId, voucherCode?)`:
  - Ambil `packages.price` langsung dari DB (abaikan nominal apa pun dari client).
  - Terapkan diskon voucher (TR-07) → `subtotal = Math.max(0, price - discount)`.
  - Hitung biaya layanan QRIS 0,7% di backend: `payment_fee = subtotal > 0 ? Math.ceil(subtotal * 0.007) : 0`.
  - `final_amount = subtotal + payment_fee`.
  - Sediakan juga Server Action `getCheckoutPricingAction(packageId, voucherCode?)` agar halaman checkout menampilkan rincian harga & fee yang bersumber langsung dari backend (anti-tamper Inspect Element).
- [ ] Di `registerMemberAction`, saat `mayar` dan `subtotal > 0`:
  - Panggil `calculateCheckoutPricing()` di backend (tidak pernah memakai angka dari form client).
  - `unique_code = 0` (TR-09 tidak berlaku; 3 angka unik dihapus).
  - Simpan `payment_fee`, `final_amount`, dan `payment_method = 'QRIS (Mayar)'` ke T-07.
- [ ] Action baru `createMayarInvoiceAction(orderId)`:
  - Validasi `orderId` (NFR-03). Dipanggil oleh buyer anonim, jadi **tidak boleh** mengembalikan data pribadi.
  - Transaksi harus `pending`.
  - Kalau invoice lama masih berlaku (`expired_at > now` dan `payment_link` ada), kembalikan data tersimpan (parse ulang `payment_detail`).
  - Kalau belum ada atau sudah kedaluwarsa, panggil `createQrisInvoice()` dengan nominal `final_amount` (termasuk fee QRIS 0,7%), simpan `mayar_invoice_id`, `mayar_transaction_id`, `payment_link`, `payment_detail` (hasil normalisasi), dan `expired_at` (pakai yang lebih awal antara expiry invoice dan expiry channel QRIS).
  - Return `{ success: true, data: { qrString, link, expiredAt, amount: final_amount, paymentFee: payment_fee } }`.
- [ ] Panggil setelah insert T-07. Kalau gagal: **tanpa rollback** (TR-25); UI menampilkan tombol "Coba lagi".
- [ ] `429` duplikat → pesan "Tunggu 1 menit lalu coba lagi"; payload tidak diubah.
- [ ] Email registrasi: hapus instruksi transfer, 3 angka unik, dan instruksi kirim konfirmasi pembayaran; ganti dengan link kembali ke checkout. Kegagalan email tetap tidak menggagalkan registrasi (NFR-07).
- [ ] Harga 0 (voucher 100%, `subtotal === 0`) → `payment_fee = 0`, tidak lewat Mayar.
- [ ] `checkout_enabled` di T-32 tetap dihormati.

**Selesai jika:** uji **Tahap A** (§6) lulus, dan semua checklist F-15–F-17 di TESTING-GUIDE masih lulus dengan `PAYMENT_PROVIDER=manual`.

### Langkah 4 — Settlement tunggal · 1 hari

File baru: `front/lib/payments/settle.ts`. Fungsi ini internal server (bukan server action yang bisa dipanggil client), jadi **jangan** diberi `"use server"`.

- [ ] Pindahkan logika pelunasan dari `confirmPaymentWithRewardAction` ([referral-actions.ts](file:///D:/Community/Pangkreas/Project/panggung-kreator/front/lib/actions/referral-actions.ts)) ke `settleTransaction({ txId, source })`: resolve referrer, hitung reward, update T-07 dan member, T-25/T-26, email kredensial.
- [ ] Langkah pertama di dalamnya adalah gerbang atomic:
  `UPDATE transactions SET status='paid', paid_at=now() WHERE id=$1 AND status='pending' RETURNING id`.
  Kalau tidak ada baris yang kembali, berhenti.
- [ ] `settleFromMayar(mayarTx, source)`:
  - Validasi TR-21 (`status === "paid"`, `extraData.orderId === tx.id`, `amount === tx.final_amount`).
  - Panggil `claim_payment_delivery`, jalankan `settleTransaction`, lalu set delivery `completed` (atau `failed` + `last_error` kalau gagal).
- [ ] Helper `checkAndSettleMayarOrder(orderId, source, minGapSeconds)`:
  - Klaim `last_checked_at` secara atomic (TR-24) sebelum memanggil `getTransaction(mayar_transaction_id)`.
  - Jika `paid` → panggil `settleFromMayar(mayarTx, source)`.
  - Jika Mayar mengembalikan `expired` (atau `expired_at < now` dan bukan `paid`) → tandai T-07 `expired`.
- [ ] Action admin baru `checkMayarStatusAdminAction(orderId)`:
  - Cek izin admin ([check-permission.ts](file:///D:/Community/Pangkreas/Project/panggung-kreator/front/lib/check-permission.ts)), lalu panggil `checkAndSettleMayarOrder(orderId, "admin_check", 15)` dan `revalidatePath`.
  - Tidak ada tombol/aksi konfirmasi manual oleh admin untuk transaksi Mayar; semua pelunasan wajib terverifikasi dari Mayar (TR-21).
- [ ] `tier_changed_by = null`, sumber pelunasan dicatat di `transactions.metadata.settled_by`.
- [ ] Test otomatis #2 di TESTING-GUIDE: dua panggilan bersamaan → 1 reward, 1 ledger.

**Selesai jika:** test #2 lulus, dan `settleFromMayar` menolak transaksi yang belum `paid` di Mayar.

### Langkah 5 — Polling + UI Checkout & Admin · 1 hari

Install `qrcode.react` (keputusan D-6).

- [ ] Action `checkPaymentStatusAction(orderId)`:
  - Kalau T-07 sudah `paid` atau `expired`, langsung return `{ status }` tanpa memanggil Mayar.
  - Kalau masih `pending`: panggil `checkAndSettleMayarOrder(orderId, "poll", minGap)` (jeda 15 detik di 2 menit pertama, 60 detik setelahnya).
  - Return `{ status }` saja (tanpa data pribadi).
- [ ] C-22 `CheckoutClient.tsx`, mengikuti [design-web §5.3](../../design/design-web.md#53-checkout-registration) (situs publik, `rounded-none`):
  - Tampilkan rincian biaya yang dihitung dari backend (`getCheckoutPricingAction`): Harga Paket (`packages.price`), Diskon Voucher (jika ada), Biaya Layanan QRIS (0,7%), dan Total Bayar (`final_amount`).
  - Render QRIS dari `qrString` via `qrcode.react`. Kalau `qrString` null, tampilkan tombol "Bayar di halaman Mayar" ke `link`.
  - Countdown menuju `expiredAt`. Saat habis, tampilkan tombol "Buat QR baru" (memanggil `createMayarInvoiceAction`).
  - Polling tiap 5 detik di 2 menit pertama, lalu tiap 15 detik. Berhenti saat `paid`, `expired`, atau tab disembunyikan (`document.hidden`).
  - Tahap 4: dari "menunggu verifikasi admin" menjadi "Pembayaran berhasil, kredensial login dikirim ke email".
  - `localStorage` hanya menyimpan `orderId`; saat reload, state diambil dari server.
  - **Hapus seluruh bagian 3 angka unik (`unique_code`) dan bagian/tombol yang mengharuskan calon member mengirim bukti atau konfirmasi pembayaran (WhatsApp).**
  - Aksesibilitas: QR punya `aria-label`, dan status bayar diumumkan dengan `aria-live="polite"` (NFR-09).
- [ ] Rename route admin `/admin/confirmation` → `/admin/payment`:
  - Pindahkan halaman ke `front/app/(admin)/admin/payment/` (serta update `admin-page-registry.ts`, sidebar navigasi admin, dan pengecekan permission bila merujuk ke `confirmation`).
  - Tambahkan redirect dari `/admin/confirmation` → `/admin/payment` agar bookmark/link lama tidak 404.
- [ ] C-44 `PaymentClient.tsx` *(sebelumnya `ConfirmationClient.tsx`)*:
  - Hapus tombol konfirmasi manual admin untuk transaksi Mayar.
  - Tampilkan badge metode bayar, link invoice Mayar, status delivery T-34, dan tombol **"Cek Status Mayar"** untuk transaksi `pending` (memverifikasi status ke API Mayar tanpa approve manual).
  - Tambah panel/modal **Detail Pendaftaran & Pembayaran** per transaksi agar admin bisa melacak proses secara lengkap:
    - **Timeline waktu:** waktu daftar/order dibuat (`created_at`), batas kedaluwarsa QRIS (`expired_at`), terakhir dicek ke Mayar (`last_checked_at`), waktu lunas (`paid_at`), dan waktu delivery selesai (`payment_deliveries.completed_at`).
    - **Data invoice Mayar:** `mayar_invoice_id`, `mayar_transaction_id` (dengan tombol salin), link invoice (`payment_link`), metode bayar, rincian nominal (harga paket, voucher/diskon, biaya layanan QRIS `payment_fee`, `final_amount`), serta sumber pelunasan (`metadata.settled_by`: `poll` / `webhook` / `admin_check`).
    - **Status proses & delivery:** status member (`pending`/`active` & paket), status `payment_deliveries` (`processing`/`completed`/`failed`), `attempt_count`, dan `last_error` bila settlement sempat gagal.
  - Kode unik hanya ditampilkan untuk riwayat transaksi lama (`unique_code > 0`).

**Selesai jika:** uji **Tahap B** (§6) lulus, dan layar bayar rapi di lebar 360px (NFR-08).

### Langkah 6 — Webhook Mayar · 0,5 hari

Endpoint HTTP di `app/api/` karena dipanggil dari luar React ([AGENTS §2.1](../../engineering/AGENTS.md#21-struktur)).

- [ ] `front/app/api/webhooks/mayar/[secret]/route.ts`:
  - Bandingkan `secret` terhadap `MAYAR_WEBHOOK_SECRET` menggunakan `crypto.timingSafeEqual` (cek panjang byte dulu). Salah → balas `404`.
  - Tolak body > 16 KB (ukur **encoded byte length**, bukan `string.length`).
  - Rate-limit ingress route.
  - Perlakukan payload webhook **hanya sebagai petunjuk**: cari ≤5 transaksi `pending` yang punya `mayar_transaction_id` berdasarkan `data.customerEmail` dan `data.amount` (atau langsung cocokkan `transactionId` bila Q-2 sudah terverifikasi).
  - Untuk tiap kandidat: panggil `checkAndSettleMayarOrder(tx.id, "webhook", 10)`. Berhenti jika menemukan yang `paid` atau kena `429`.
  - Balas `200` agar Mayar tidak retry terus-menerus. Log tanpa secret dan tanpa data pribadi.

**Selesai jika:** uji **Tahap C** dan **Tahap D** (§6) lulus.

### Langkah 7 — Go-live · 0,5 hari

- [ ] Fase 8 minimal R-1 selesai: service role key tidak lagi bernama `NEXT_PUBLIC_*`.
- [ ] Env production di Vercel: `MAYAR_API_KEY` (V2 production), `MAYAR_WEBHOOK_SECRET` (≥32 karakter acak), `PAYMENT_PROVIDER=mayar`.
- [ ] Migrasi Langkah 1 diterapkan ke prod, dengan izin eksplisit, lalu cek `supabase db diff` (NFR-10).
- [ ] Daftarkan URL webhook `https://<domain>/api/webhooks/mayar/<MAYAR_WEBHOOK_SECRET>` di dashboard Mayar (`Integration → Webhook`).
- [ ] Transaksi `pending` lama (yang memakai kode unik) diselesaikan manual oleh admin di A-07.
- [ ] Uji **Tahap E–G** (§6) dan checklist §7.
- [ ] Perbarui dokumen terdampak (§9).

**Rollback:** set `PAYMENT_PROVIDER=manual` di Vercel. Checkout kembali ke F-16 lama tanpa revert kode.

---

## 6. Pengujian (live, tanpa sandbox)

> **Info dari tim backend Mayar:** sandbox sedang maintenance, jadi testing dilakukan langsung di production. Kalau QR sudah tampil, berarti create invoice berhasil. Setelah itu, status pembayaran dibaca lewat API transaksi.

Penyesuaian terhadap [TESTING-GUIDE §1.1](../../testing/TESTING-GUIDE.md#11-lingkungan):

| Env | Pakai untuk | Catatan |
|---|---|---|
| Lokal | Langkah 1–4, **Tahap A** | `MAYAR_API_KEY` live + DB dev. Membuat invoice nyata, tapi tidak ada uang bergerak sampai QR dibayar. Jangan isi key prod Supabase (R-5) |
| Preview Vercel (DB dev) | **Tahap B–F** | URL publik untuk webhook. Pembayaran nyata, nominal terkecil |
| Produksi | **Tahap G** + smoke test go-live | Akun uji khusus, hapus data uji sesudahnya |

Yang perlu diingat:
- **QR tampil = Langkah 2–3 berhasil.** Settlement belum terbukti. Tahap B–E tetap wajib dengan pembayaran nyata.
- Pakai paket uji **tersembunyi** (`is_published = false`) dengan nominal terkecil yang diizinkan QRIS, plus akun uji dari [TESTING-GUIDE §1.2](../../testing/TESTING-GUIDE.md#12-akun-uji).
- Jangan commit `.env` (NFR-04).

| Tahap | Cara uji | Lulus jika |
|---|---|---|
| **A. Create** | Daftar dengan paket uji | QR tampil · T-07 terisi `mayar_invoice_id`, `mayar_transaction_id`, `payment_detail` (ternormalisasi) · invoice terlihat di dashboard Mayar · `GET /transactions/{id}` mengembalikan status selain `paid` |
| **A2. Reuse** | Reload halaman; klik "Coba lagi" dalam 1 menit | Invoice lama dipakai ulang · `429` duplikat menampilkan pesan tunggu |
| **B. Polling** | Bayar QR, webhook **belum** didaftarkan | Member `paid` + tier naik · email kredensial terkirim · T-34 `completed` |
| **C. Webhook** | Webhook didaftarkan, tab ditutup sebelum bayar | Webhook memicu settlement · secret salah → `404` · webhook yang sama dikirim ulang → tetap 1 fulfillment |
| **D. Fallback Admin** | Tab ditutup, webhook dimatikan sementara, lalu admin klik "Cek Status Mayar" di A-07 | Status terbaca `paid` dari Mayar → settlement berjalan otomatis (1 reward, 1 email) |
| **E. Idempoten** | Polling + webhook + "Cek Status Mayar" dijalankan bersamaan | Tepat 1 T-25, 1 T-26, 1 email |
| **F. Expiry** | QR dibiarkan lewat 60 menit lalu halaman dibuka/di-poll | UI menampilkan "kedaluwarsa" + tombol "Buat QR baru" · T-07 ditandai `expired` |
| **G. Log & bundle** | Periksa log server dan bundle client | Tidak ada API key, webhook secret, atau payload mentah PII |

Checklist baru **F-20** ditambahkan ke TESTING-GUIDE §3 dari tabel ini saat fase selesai.

---

## 7. Checklist Go-Live

- [ ] R-1 selesai; API key Mayar hanya ada di env Vercel (NFR-01).
- [x] `MAYAR_API_KEY` dan `MAYAR_WEBHOOK_SECRET` terpasang di lokal (`front/.env`) dan diverifikasi terhadap API V2 production (11 Des 2026).
- [x] Channel QRIS aktif di akun Mayar; channel lain dinonaktifkan (11 Des 2026).
- [ ] TR-21 – TR-25 terpenuhi dan sudah di-review.
- [ ] T-34 punya RLS + policy (NFR-02). Migrasi identik di dev dan prod (NFR-10).
- [ ] Webhook memakai secret di path (`timingSafeEqual`), batas byte body (16 KB), dan rate limit.
- [ ] Tombol "Cek Status Mayar" di A-07 berfungsi sebagai fallback jika webhook terlewat.
- [ ] Test otomatis #2 lulus; `npm run lint` dan `npm run build` bersih (G-6).
- [ ] Satu pembayaran nyata terverifikasi di dashboard Mayar dan di T-07/T-34.
- [ ] Rollback `PAYMENT_PROVIDER=manual` sudah dicoba.

---

## 8. Keputusan & Pertanyaan Terbuka

Satu baris di PRD (O-5) merujuk ke bagian ini.

**Tanya ke tim Mayar**

| # | Pertanyaan | Dampak jika belum dijawab |
|---|---|---|
| Q-1 | Path `paymentDetail` untuk QRIS di response create. Apakah `qr_code.channel_properties.qr_string`? | QR tidak bisa dirender; buyer diarahkan ke halaman Mayar (`link`) |
| Q-2 | Field di payload webhook `payment.received` yang sama dengan `transactionId` | Webhook tetap jalan lewat pencocokan email + nominal |
| Q-3 | Nominal minimum QRIS, dan apakah uang uji live bisa di-refund | Harga paket uji belum bisa ditentukan |
| Q-4 | Format `mobile` yang diterima: `08…` atau `62…` | Create invoice bisa gagal validasi |
| ~~Q-5~~ | ✅ Terjawab 11 Des 2026: key di `front/.env` diterima API V2 production (`GET /transactions/{id}` → 404 "Transaction not found", bukan 401) | — |
| Q-6 | Kapan sandbox aktif kembali | Regresi berikutnya tetap memakai uang nyata |

**Keputusan tim internal** (perubahan pembayaran dan dependency baru wajib disetujui, [AGENTS §3](../../engineering/AGENTS.md#wajib-tanya-dulu))

| # | Keputusan | Status / Usulan |
|---|---|---|
| ~~D-1~~ | ✅ Diputuskan: **Tanpa cron** | Hosting Vercel + DB Supabase memakai polling browser + webhook Mayar + tombol "Cek Status Mayar" di admin (A-07) |
| D-2 | Masa berlaku QR | 60 menit (atau mengikuti `channel_properties.expires_at` jika lebih awal) |
| ~~D-3~~ | ✅ Diputuskan: **Fee QRIS 0,7% ditanggung buyer** | Dihitung 100% di backend dari `packages.price` setelah voucher (`Math.ceil(subtotal * 0.007)`), ditampilkan di checkout, dan tidak bisa dimanipulasi dari client |
| ~~D-4~~ | ✅ Diputuskan: **Tanpa konfirmasi manual admin** | Pelunasan sepenuhnya otomatis lewat verifikasi API Mayar (polling, webhook, atau tombol "Cek Status Mayar" di A-07) |
| D-5 | Test runner (belum ada di project) | `vitest` (dev dependency). Sekaligus memulai test otomatis TESTING-GUIDE §2 |
| D-6 | Library render QR | `qrcode.react` (kecil, tanpa dependensi tambahan) |
| D-7 | Lokasi flag provider | Env `PAYMENT_PROVIDER` (rollback cepat). Toggle di T-32 / panel settings bisa ditambahkan nanti |

---

## 9. Dokumen yang Diperbarui Saat Fase Selesai

Sesuai [AGENTS §3 Definisi selesai](../../engineering/AGENTS.md#definisi-selesai) butir 4.

| Dokumen | Bagian |
|---|---|
| [PRD](../../product/PRD.md) | Status F-16, F-17, F-20 · O-5 ditutup · matriks §8 baris F-20 (S-18, A-07, T-07, T-34, C-22, C-44) |
| [APPFLOW](../../product/APPFLOW.md) | J-2 langkah 4–5 · S-18 |
| [TECHNICAL-REQUIREMENTS](../../engineering/TECHNICAL-REQUIREMENTS.md) | Tabel pembayaran §1 · TR-09 (bersyarat) · TR-10 (terpenuhi) · TR-21 – TR-25 · integrasi Mayar |
| [ARCHITECTURE](../../engineering/ARCHITECTURE.md) | §3.2 T-07 + T-34 · §3.7 fungsi · §4 RLS · §5.3 alur registrasi · §7 env (`MAYAR_API_KEY`, `MAYAR_WEBHOOK_SECRET`, `PAYMENT_PROVIDER`) |
| [design-web](../../design/design-web.md) | C-22 dan §5.3 tahap 3–4 |
| [design-admin](../../design/design-admin.md) | C-44 |
| [TESTING-GUIDE](../../testing/TESTING-GUIDE.md) | §2 test #2 ✅ · §3 checklist F-20 |
| [IMPLEMENTATION-PLAN](../IMPLEMENTATION-PLAN.md) | Status Fase 6 · R-3 ditutup |

---

## 10. Estimasi

| Langkah | Durasi | Butuh pembayaran nyata? |
|---|---|---|
| 1. Migrasi DB | 0,5 hari | Tidak |
| 2. Klien Mayar (QRIS-only) | 0,5 hari | Tidak |
| 3. Create invoice QRIS | 1 hari | Tidak (Tahap A hanya create) |
| 4. Settlement tunggal | 1 hari | Tidak (diuji lewat test #2) |
| 5. Polling + UI Checkout & Admin | 1 hari | Ya (Tahap B) |
| 6. Webhook Mayar | 0,5 hari | Ya (Tahap C–D) |
| 7. Go-live | 0,5 hari | Ya (Tahap E–G) |
| **Total** | **±5 hari** | Ditambah Fase 8 (R-1) bila belum selesai |
