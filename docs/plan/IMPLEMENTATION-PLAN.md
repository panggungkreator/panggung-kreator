# Implementation Plan — Panggung Kreator v2

Plan umum. Detail teknis tiap fase ada di [`plan/`](./). Status per 10 Desember 2026.

---

## 1. Tujuan

1. Satu codebase, satu database, satu login untuk Web Komunitas, Web Akademi, dan Admin CMS.
2. Funnel visitor → member gratis → member berbayar yang terukur ([PRD §2](../product/PRD.md#2-tujuan--non-goals)).
3. Operasional komunitas (event, absensi, pembayaran, konten) sepenuhnya dari Admin CMS tanpa sentuh kode.
4. Pembayaran otomatis dan aman (Fase 6) sebelum skala pemasaran dinaikkan.

---

## 2. Aturan Global

Berlaku untuk semua fase. Aturan coding rinci ada di [AGENTS.md](../engineering/AGENTS.md).

| # | Aturan |
|---|---|
| G-1 | Setiap fitur baru mendapat ID `F-xx` di PRD, screen di APPFLOW, tabel `T-xx` di ARCHITECTURE bila ada skema baru, dan komponen `C-xx` di design. |
| G-2 | Perubahan skema hanya lewat file baru di `front/supabase/migrations/`, diterapkan ke dev **dan** prod, dengan RLS + policy eksplisit. |
| G-3 | Logika uang (harga, voucher, komisi, status bayar) hanya di server dan harus idempoten. |
| G-4 | Halaman admin baru: daftar di `ADMIN_PAGE_REGISTRY`, cek izin di server, log aktivitas setiap mutasi. |
| G-5 | UI mengikuti [design-web.md](../design/design-web.md) / [design-admin.md](../design/design-admin.md); mobile 360px wajib diuji. |
| G-6 | Selesai = checklist fitur terkait di [TESTING-GUIDE.md](../testing/TESTING-GUIDE.md) lulus + `npm run lint` dan `npm run build` bersih. |
| G-7 | Plan fase baru ditulis di `plan/YYYY-MM-DD-fase-<n>-<nama>.md` sebelum coding; plan tambahan memakai `plan/YYYY-MM-DD-<nama>.md`. Status di tabel §4 diperbarui saat fase berubah. |

---

## 3. Risiko Utama

| ID | Risiko | Dampak | Mitigasi | Status |
|---|---|---|---|---|
| R-1 | Service role key memakai nama `NEXT_PUBLIC_SUPABASE_SERVICE_ROLE_KEY`. Jika suatu saat dibaca di file client, key ikut ter-bundle ke browser dan RLS bisa dilewati | Kritis | Ganti nama ke `SUPABASE_SERVICE_ROLE_KEY` di `lib/supabase/service-role.ts`, `checkout-actions.ts`, Vercel env; rotasi key | Terbuka |
| R-2 | `docs/_archive/engineering/database/members-rows.sql` berisi data pribadi member (email, WA, `temporary_password`) dan ter-commit di git | Kritis | Hapus dari repo dan riwayat git, reset password terkait, tambahkan `*-rows.sql` ke `.gitignore` | Terbuka |
| R-3 | Konfirmasi pembayaran tidak atomik → komisi referral bisa tercatat ganda | Tinggi | Settlement tunggal dengan update bersyarat (Fase 6) | Direncanakan |
| R-4 | Policy RLS terlalu longgar: `privilege_*` dapat ditulis semua user login; `gallery_albums` dikelola semua user login; policy bucket `payout-proofs` tidak membatasi role | Tinggi | Migrasi baru: ganti ke `is_admin()` | Terbuka |
| R-5 | `syncDualOperation` menulis ke prod dari environment mana pun yang punya key prod, termasuk dev lokal | Sedang | Jalankan hanya bila `NODE_ENV=production` atau flag eksplisit; jangan isi key prod di `.env` lokal | Terbuka |
| R-6 | Animasi GSAP/Lenis tidak menghormati `prefers-reduced-motion` | Sedang | Guard di `SmoothScroll` dan hook animasi | Terbuka |
| R-7 | Tidak ada test otomatis; regresi hanya tertangkap manual | Sedang | Mulai dari test server action uang & auth (lihat TESTING-GUIDE §2) | Terbuka |
| R-8 | Keputusan produk Akademi (O-1, O-2) belum ada → dashboard Akademi tertahan | Sedang | Workshop keputusan Bagas + Aldi | Terbuka |
| R-9 | Default `SUPER_ADMIN_EMAIL` dan `ADMIN_USERNAME` di-hardcode di `lib/constants.ts` | Rendah | Wajibkan dari env, gagal keras jika kosong | Terbuka |

---

## 4. Fase

| Fase | Nama | Lingkup | Plan detail | Status |
|---|---|---|---|---|
| 1 | Fondasi 3 domain & auth | `proxy.ts`, login center, cookie lintas subdomain, guard role/tier, reset password | [2026-07-24-fase-1-arsitektur-3-domain](2026-07-24-fase-1-arsitektur-3-domain.md) | ✅ Selesai |
| 2 | Admin CMS inti & RBAC | Shell admin, member, absensi, acara, venue, partner, paket, voucher, mentoring, resources, CMS, settings, logs, role & privilege | [fase-2-admin-cms](2026-07-24-fase-2-admin-cms.md), [fase-2-admin-roles](2026-07-24-fase-2-admin-roles.md), [fase-2-admin-roles-detail](2026-07-24-fase-2-admin-roles-detail.md) | ✅ Selesai |
| 3 | Web Komunitas publik & landing Akademi | Landing, tentang, galeri + album, kolaborasi, landing Akademi editable | [fase-3-landing-komunitas](2026-07-24-fase-3-landing-komunitas.md), [fase-3-tentang](2026-07-24-fase-3-tentang.md), [fase-3-galeri](2026-07-24-fase-3-galeri.md), [fase-3-galeri-album](2026-07-24-fase-3-galeri-album.md), [fase-3-kolaborasi](2026-07-24-fase-3-kolaborasi.md) | ✅ Selesai |
| 4 | Registrasi berbayar & afiliasi | Checkout manual QRIS, voucher, referral, komisi, payout, form pendataan & priority | [fase-4-referral-code](2026-08-20-fase-4-referral-code.md) | ✅ Selesai |
| 5 | My Profile, portofolio & talent | Onboarding minat + AI, overview kehadiran, editor profil, portofolio, direktori talent | [fase-5-member-portfolio](2026-09-22-fase-5-member-portfolio.md), [fase-5-talent-portfolio-manager](2026-09-22-fase-5-talent-portfolio-manager.md), [fase-5-talent-showcase](2026-09-22-fase-5-talent-showcase.md) | ✅ Selesai |
| 6 | Mayar native checkout | QRIS dinamis, settlement idempoten (webhook + polling + cron), konfirmasi admin sebagai cadangan | [fase-6-mayar-native-checkout](2026-12-10-fase-6-mayar-native-checkout.md) | 🟡 Draft, menunggu keputusan §8 plan |
| 7 | Dashboard Akademi & LMS | Buka `/akademi/dashboard`, program, jadwal mentoring, resource per tier, course | Belum ditulis | ⏳ Menunggu O-1, O-2 |
| 8 | Hardening keamanan | R-1, R-2, R-4, R-5, R-9 + test otomatis dasar (R-7) | Belum ditulis | ⏳ Disarankan sebelum Fase 6 go-live |

### Plan tambahan

| Plan | Topik | Status |
|---|---|---|
| [2026-07-24-dev-prod-sync](2026-07-24-dev-prod-sync.md) | Alur migrasi & sinkronisasi dev ↔ prod | Berjalan |
| [2026-09-08-admin-dashboard](2026-09-08-admin-dashboard.md) | Dashboard admin & insight | Selesai |
| [2026-09-10-image-compression-pipeline](2026-09-10-image-compression-pipeline.md) | Kompresi gambar & storage | Selesai (acuan aktif) |
| [2026-09-11-admin-top-progress](2026-09-11-admin-top-progress.md) | Top progress bar navigasi admin | Selesai |
| [2026-12-10-mayar-native-checkout-guide](2026-12-10-mayar-native-checkout-guide.md) | Panduan resmi Mayar native checkout (referensi Fase 6) | Referensi |
