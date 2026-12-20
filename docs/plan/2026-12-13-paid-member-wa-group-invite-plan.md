# Paid Member to WhatsApp Group Invite — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Menyelesaikan seluruh proses lanjutan yang belum selesai setelah QRIS tampil hingga member yang sudah `paid` terverifikasi live, notifikasi otomatis masuk ke Grup WhatsApp Admin (Fonnte), status invite Grup WA terlacak di `/admin/payment`, dan dokumentasi Fase 6 ditutup.

**Architecture:** Menggunakan settlement engine idempoten yang sudah ada (`settleTransaction` di `front/lib/payments/settle.ts`) yang memicu notifikasi Fonnte (`front/lib/notifications/whatsapp-admin.ts`), menambahkan fast-path `event: "testing"` di webhook Mayar, serta menambahkan pelacakan status invite Grup WA berbasis `transactions.metadata` (tanpa migrasi DB baru dan tanpa menyentuh/menghapus data lama).

**Tech Stack:** Next.js 16 (App Router, Server Actions), TypeScript, Vitest, Supabase (Postgres), Mayar API V2 (QRIS), Fonnte WhatsApp API (`https://api.fonnte.com/send`), Vercel.

**Spec:** `docs/plan/2026-12-12-mayar-golive-implementation-plan.md` & `docs/plan/2026-12-10-fase-6-mayar-native-checkout.md`

## Global Constraints

- **Jangan merusak data produksi:** dilarang menjalankan `UPDATE` massal atau `DELETE` pada data transaksi `paid` maupun member aktif di Supabase Dev (`zpcsqidgedvuaqgrklgp`) atau Prod (`wmuzvefmrbgffftkpdnx`).
- **Keamanan secret:** dilarang mencetak nilai `MAYAR_API_KEY`, `MAYAR_WEBHOOK_SECRET`, `FONNTE_TOKEN`, `FONNTE_ADMIN_GROUP_ID`, atau service role key ke log, commit, maupun output chat.
- **Server-only boundary:** seluruh helper Mayar (`front/lib/mayar/*`) dan Fonnte (`front/lib/notifications/whatsapp-admin.ts`) wajib memakai `import "server-only"`.
- **Non-blocking notification:** kegagalan atau timeout pada Fonnte API tidak boleh menggagalkan `settleTransaction` atau mengubah status `paid`.
- **Idempotensi ketat (TR-22):** notifikasi Fonnte dan email kredensial hanya boleh terkirim maksimal 1 kali per transaksi lunas.
- **Biaya layanan:** flat `Rp 1.000` (`QRIS_FEE_FLAT = 1000`), tetap `0` bila subtotal `0`.

## Review Focus

1. **Nomor WhatsApp berformat tidak standar** (mis. `+62 817-7543-9398`, `0817 7543 9398`, `81775439398`, atau kosong/`null`): link `https://wa.me/...` harus selalu ternormalisasi ke digit `62...` atau menampilkan `-` tanpa link rusak.
2. **Fonnte API gagal, timeout (> 8 detik), atau env `FONNTE_TOKEN`/`FONNTE_ADMIN_GROUP_ID` belum diset**: harus mengembalikan `{ sent: false }` tanpa melempar exception agar pelunasan & email member tetap sukses.
3. **Webhook `event: "testing"` dari Dashboard Mayar**: harus membalas `200 OK` seketika tanpa query DB, sementara secret salah tetap membalas `404` dan body > 16 KB tetap `413`.
4. **Admin menandai "Sudah di Grup WA" pada transaksi yang belum `paid` atau oleh user non-admin**: server action wajib menolak (`403`/error) dan tidak boleh menimpa field `metadata.settled_by` / `metadata.settled_at` yang sudah ada.
5. **Webhook ulangan (duplicate delivery) untuk transaksi yang sudah `paid`**: tidak boleh mengirim pesan Fonnte ganda maupun email kredensial ganda.

---

## File Structure

- **Create:** `front/lib/notifications/__tests__/whatsapp-admin.test.ts` — Unit test untuk normalisasi nomor WA, skip saat env kosong, payload Fonnte, dan error handling non-blocking.
- **Modify:** `front/app/api/webhooks/mayar/[secret]/route.ts` — Tambahkan early return `200 OK` untuk `eventName.toLowerCase() === "testing"` sebelum query DB.
- **Create:** `front/app/api/webhooks/mayar/[secret]/__tests__/route.test.ts` — Unit test untuk proteksi secret (`404`), payload > 16 KB (`413`), dan fast-path `event: "testing"` (`200`).
- **Modify:** `front/lib/actions/checkout-actions.ts` — Tambahkan Server Action `toggleWaGroupInvitedAction(transactionId, invited)` yang aman (admin-only, khusus `status === "paid"`, merge `metadata`).
- **Modify:** `front/app/(admin)/admin/payment/PaymentClient.tsx` — Tambahkan tab/pill **"Belum Masuk Grup WA"**, badge status grup WA, tombol link `wa.me`, dan tombol toggle **"Tandai Masuk Grup WA"** di tabel & modal detail.
- **Modify:** `docs/plan/IMPLEMENTATION-PLAN.md`, `docs/testing/TESTING-GUIDE.md` — Penutupan status dokumentasi Fase 6 setelah uji live Rp 2.000 lulus.

---

### Task 1: Unit Test & Hardening Fonnte Admin WA Notification

**Files:**
- Inspect/Verify: `front/lib/notifications/whatsapp-admin.ts`
- Create: `front/lib/notifications/__tests__/whatsapp-admin.test.ts`

**Interfaces:**
- Consumes: `notifyAdminGroupPaymentPaid(payload: AdminPaymentPaidNotification): Promise<{ sent: boolean; skipped?: boolean; error?: string }>` dari `front/lib/notifications/whatsapp-admin.ts`.
- Produces: Test suite terverifikasi untuk seluruh skenario sukses, skip, normalisasi nomor WA, dan kegagalan Fonnte.

- [ ] **Step 1: Tulis unit test untuk `notifyAdminGroupPaymentPaid`**

Buat `front/lib/notifications/__tests__/whatsapp-admin.test.ts` (mock `server-only` dan `global.fetch` dengan `vi.stubGlobal`) dengan 4 test case:
```ts
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";

vi.mock("server-only", () => ({}));

import { notifyAdminGroupPaymentPaid } from "../whatsapp-admin";

const samplePayload = {
  orderId: "PK-AKAD-123456-9999",
  memberName: "Budi Santoso",
  memberUsername: "budi123",
  memberEmail: "budi@example.com",
  memberWhatsapp: "0817-7543-9398",
  packageName: "Membership",
  finalAmount: 100000,
  referralCode: "REF01",
  source: "webhook",
  paidAtIso: "2026-12-13T04:00:00.000Z",
};
```
Assert:
1. Saat `FONNTE_TOKEN` / `FONNTE_ADMIN_GROUP_ID` kosong → return `{ sent: false, skipped: true }` dan `fetch` tidak dipanggil.
2. Saat env terisi dan `fetch` mengembalikan `{ status: true }` → memanggil `https://api.fonnte.com/send` dengan header `Authorization` sesuai token, body memuat `target`, nama member, `https://wa.me/6281775439398`, `Rp 100.000`, `PK-AKAD-123456-9999`, dan return `{ sent: true }`.
3. Saat `memberWhatsapp` berformat `+62 812 3456 7890`, `81234567890`, atau `null` → menghasilkan link `https://wa.me/6281234567890` dan `-` saat `null`.
4. Saat `fetch` mengembalikan HTTP `500`, JSON `{ status: false, reason: "invalid token" }`, atau throw network error → tidak throw exception dan return `{ sent: false, error: expect.any(String) }`.

- [ ] **Step 2: Jalankan Vitest pada file test baru**

Run: `Set-Location front; npx vitest run lib/notifications/__tests__/whatsapp-admin.test.ts`
Expected: `4 passed (4)`.

- [ ] **Step 3: Commit**

```powershell
git add front/lib/notifications/__tests__/whatsapp-admin.test.ts
git commit -m "test: add unit tests for Fonnte admin WhatsApp payment notification"
```

---

### Task 2: Fast-Path Webhook `event: "testing"` & Unit Test

**Files:**
- Modify: `front/app/api/webhooks/mayar/[secret]/route.ts:105-115`
- Create: `front/app/api/webhooks/mayar/[secret]/__tests__/route.test.ts`

**Interfaces:**
- Consumes: `POST(request: NextRequest, context: { params: Promise<{ secret: string }> })` dari `front/app/api/webhooks/mayar/[secret]/route.ts`.
- Produces: Respon instan `200 OK` `{ received: true, testing: true }` untuk `event === "testing"` tanpa query DB.

- [ ] **Step 1: Tulis failing test untuk webhook route**

Buat `front/app/api/webhooks/mayar/[secret]/__tests__/route.test.ts` (mock `@/lib/supabase/service-role` dan `@/lib/payments/settle`):
1. Secret tidak cocok → status `404` `{ error: "Not found" }`.
2. Body > 16 KB dengan secret valid → status `413` `{ error: "Payload too large" }`.
3. Payload `{"event":"testing","data":{"id":"123456789"}}` dengan secret valid → status `200` `{ received: true, testing: true }` dan `createServiceRoleClient` **tidak dipanggil** (`expect(createServiceRoleClient).not.toHaveBeenCalled()`).

- [ ] **Step 2: Jalankan test untuk memastikan test #3 gagal**

Run: `Set-Location front; npx vitest run "app/api/webhooks/mayar/[secret]/__tests__/route.test.ts"`
Expected: FAIL pada test #3 karena `createServiceRoleClient` masih terpanggil dan `testing: true` belum ada.

- [ ] **Step 3: Tambahkan early return `testing` di `front/app/api/webhooks/mayar/[secret]/route.ts`**

Tepat setelah `console.log(\`[mayar-webhook] Received event="\${eventName}"\`);` (baris 107), tambahkan:
```ts
if (eventName.toLowerCase() === "testing") {
  return NextResponse.json({ received: true, testing: true }, { status: 200 });
}
```

- [ ] **Step 4: Jalankan test ulang**

Run: `Set-Location front; npx vitest run "app/api/webhooks/mayar/[secret]/__tests__/route.test.ts"`
Expected: `3 passed (3)`.

- [ ] **Step 5: Commit**

```powershell
git add "front/app/api/webhooks/mayar/[secret]/route.ts" "front/app/api/webhooks/mayar/[secret]/__tests__/route.test.ts"
git commit -m "feat: fast-path Mayar testing webhook event without DB lookup"
```

---

### Task 3: Tracking Status "Sudah Masuk Grup WA" di `/admin/payment`

**Files:**
- Modify: `front/lib/actions/checkout-actions.ts` (tambah `toggleWaGroupInvitedAction`)
- Modify: `front/app/(admin)/admin/payment/PaymentClient.tsx` (filter pill, badge, tombol Chat WA & toggle tandai masuk grup)

**Interfaces:**
- Produces:
  ```ts
  export async function toggleWaGroupInvitedAction(
    transactionId: string,
    invited: boolean,
  ): Promise<{
    success: boolean;
    invited?: boolean;
    invitedAt?: string | null;
    error?: string;
  }>
  ```
- Metadata schema yang disimpan pada `transactions.metadata` (di-merge dengan metadata lama agar `settled_by` & `settled_at` tetap utuh):
  - `wa_group_invited: boolean`
  - `wa_group_invited_at: string | null`
  - `wa_group_invited_by: string | null` (email/nama admin)

- [ ] **Step 1: Implement `toggleWaGroupInvitedAction` di `front/lib/actions/checkout-actions.ts`**

Validasi berurutan:
1. Cek `user` login via `createClient()` dan `members.role === "admin"`; bila bukan admin kembalikan `{ success: false, error: "Akses ditolak." }`.
2. Ambil `id, status, metadata` dari `transactions` via `createServiceRoleClient()`.
3. Jika transaksi tidak ditemukan atau `tx.status !== "paid"` → kembalikan `{ success: false, error: "Hanya transaksi lunas yang dapat ditandai masuk grup WA." }`.
4. Merge `metadata` lama dengan `{ wa_group_invited: invited, wa_group_invited_at: invited ? nowIso : null, wa_group_invited_by: invited ? (user.email || user.id) : null }`.
5. Update hanya kolom `metadata` pada `transactions.id` tersebut, panggil `revalidatePath("/admin/payment")`, lalu kembalikan `{ success: true, invited, invitedAt }`.

- [ ] **Step 2: Perbarui `front/app/(admin)/admin/payment/PaymentClient.tsx`**

Tambahkan di `PaymentClient.tsx`:
1. Helper `isWaInvited(tx)` membaca `Boolean(tx.metadata?.wa_group_invited)` dan `formatWaLink(phone)` untuk tombol klik-langsung `https://wa.me/62...`.
2. Tab baru di sebelah `Pending` dan `Semua Transaksi`: **`Belum Masuk Grup WA (N)`** (menyaring `tx.status === "paid" && !isWaInvited(tx)`), plus pill ringkas **`BELUM GRUP WA: N`** di bar statistik.
3. Di kolom **Status** (tabel desktop & card mobile): khusus transaksi `paid`, tampilkan badge kecil `Grup WA: Sudah` (hijau) atau `Grup WA: Belum` (biru/amber).
4. Di modal **Detail Pembayaran** (bagian `Status Member & Delivery` dan footer):
   - Tampilkan status `Grup WA Akademi` (`Sudah masuk (<tanggal>)` / `Belum dimasukkan`).
   - Khusus transaksi `paid`: tampilkan tombol **`Chat WA`** (`https://wa.me/62...`, jika nomor WA ada) dan tombol **`Tandai Masuk Grup WA`** / **`Batalkan Status Grup`** yang memanggil `toggleWaGroupInvitedAction` lalu memperbarui state lokal + `toast.success`.

- [ ] **Step 3: Verifikasi ESLint & seluruh unit test**

Run:
```powershell
Set-Location front
npx eslint "app/(admin)/admin/payment/PaymentClient.tsx"
npm test
```
Expected: ESLint `0` error/warning; seluruh unit test (`npm test`) lulus 100%.

- [ ] **Step 4: Commit**

```powershell
git add front/lib/actions/checkout-actions.ts "front/app/(admin)/admin/payment/PaymentClient.tsx"
git commit -m "feat: add WA group invite tracking for paid members in admin payment"
```

---

### Task 4: Konfigurasi Env Fonnte, Deploy, & Uji E2E Live Nominal Minimum (`Rp 2.000`)

**Files:**
- Environment: Vercel Production (`prj_Wo552gGtyzQjoEN4WAYNKGUD1Fl9`) & `front/.env` lokal (jangan di-commit).

- [ ] **Step 1: Push seluruh perubahan ke `main` & pastikan deployment Vercel berstatus `READY`**

```powershell
git push
```
Verifikasi melalui Vercel dashboard / MCP `list_deployments` bahwa commit terbaru berstatus `READY`.

- [ ] **Step 2: Set environment variable Fonnte di Vercel Production lalu Redeploy**

Pastikan env berikut aktif di Vercel Production (tanpa prefix `NEXT_PUBLIC_`):
- `PAYMENT_PROVIDER=mayar`
- `MAYAR_API_KEY` (scope **Read & Write** dari `web.mayar.id`)
- `MAYAR_WEBHOOK_SECRET`
- `FONNTE_TOKEN` (dari `https://md.fonnte.com`)
- `FONNTE_ADMIN_GROUP_ID` (Group JID Grup WA Admin berakhiran `@g.us`)

- [ ] **Step 3: Uji Live End-to-End 1x memakai paket uji tersembunyi (`is_published = false`, harga `Rp 1.000` + fee `Rp 1.000` = `Rp 2.000`)**

Checklist verifikasi:
1. Buka `/registration?packageId=<id-paket-uji>` → cek total `Rp 2.000` (Harga `Rp 1.000` + Biaya Layanan `Rp 1.000`).
2. Submit form → pastikan **tidak ada email pre-payment**, countdown **60 menit** tampil, QRIS dinamis langsung muncul di atas Total Pembayaran.
3. Scan & bayar `Rp 2.000` via m-banking/e-wallet:
   - Layar `/registration` otomatis pindah ke **Tahap 4 ("Pembayaran Berhasil")**.
   - `transactions.status = 'paid'`, `members.payment_status = 'paid'`, `payment_deliveries.status = 'completed'`.
   - Email kredensial login masuk ke inbox member uji.
   - **Notifikasi Fonnte otomatis masuk ke Grup WA Admin** berisi Nama, Username, Email, link `wa.me/62...`, Paket, Total, dan Order ID.
4. Buka `/admin/payment`:
   - Transaksi muncul di tab **`Belum Masuk Grup WA (1)`**.
   - Klik Detail → klik `Chat WA` / invite member ke Grup WA Akademi → klik **`Tandai Masuk Grup WA`** → badge berubah menjadi `Grup WA: Sudah` dan hilang dari tab `Belum Masuk Grup WA`.
5. Uji idempotensi: kirim ulang webhook untuk transaksi yang sama → respon `200 OK`, tidak ada pesan WA Fonnte ganda, tidak ada email ganda, tidak ada komisi ganda.

---

### Task 5: Penutupan Dokumentasi Fase 6

**Files:**
- Modify: `docs/plan/IMPLEMENTATION-PLAN.md`
- Modify: `docs/testing/TESTING-GUIDE.md`

- [ ] **Step 1: Perbarui status Fase 6 di `docs/plan/IMPLEMENTATION-PLAN.md` dan `docs/testing/TESTING-GUIDE.md`**

Catat:
- Fase 6 Mayar Native Checkout (QRIS) selesai & live (fee flat Rp 1.000, auto-cleanup 60 menit, pre-payment email dinonaktifkan).
- Notifikasi otomatis Grup WA Admin via Fonnte + pelacakan status invite Grup WA di `/admin/payment` aktif.
- Centang hasil uji E2E live Rp 2.000.

- [ ] **Step 2: Commit & push dokumentasi**

```powershell
git add docs/plan/IMPLEMENTATION-PLAN.md docs/testing/TESTING-GUIDE.md
git commit -m "docs: mark Fase 6 Mayar QRIS and admin WA group invite flow complete"
git push
```
