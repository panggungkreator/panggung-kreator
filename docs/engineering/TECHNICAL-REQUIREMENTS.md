# Technical Requirements — Panggung Kreator

Tech stack, fitur inti, spesifikasi fungsional & non-fungsional. Struktur kode dan skema ada di [ARCHITECTURE.md](ARCHITECTURE.md); daftar fitur bisnis ada di [PRD.md](../product/PRD.md).

---

## 1. Tech Stack

Versi diambil dari `front/package.json` (Desember 2026).

| Layer | Teknologi | Catatan |
|---|---|---|
| Framework | **Next.js 16.2** (App Router), React 19.2 | API & konvensi berbeda dari versi lama. Routing guard di `proxy.ts`, bukan `middleware.ts`. Baca `front/node_modules/next/dist/docs/` sebelum menulis kode |
| Bahasa | TypeScript 5 | `strict` mengikuti `tsconfig.json` |
| Styling | Tailwind CSS 4 (`@tailwindcss/postcss`), `tw-animate-css` | Token di `app/globals.css` |
| Komponen | shadcn (Radix UI), `class-variance-authority`, `tailwind-merge`, `lucide-react` | Primitive di `components/ui/` |
| Database & Auth | Supabase (Postgres 17, Auth, Storage) via `@supabase/ssr` 0.10 dan `@supabase/supabase-js` 2 | RLS di semua tabel |
| Form & tanggal | `react-day-picker`, `date-fns`, `input-otp` | — |
| Grafik | `recharts` 3 | Dashboard admin |
| Animasi | `gsap` 3 + ScrollTrigger, `lenis` (smooth scroll) | Hanya situs publik |
| Drag & drop | `@hello-pangea/dnd` | Urutan section / item CMS |
| UX | `sonner` (toast), `nextjs-toploader`, `next-themes` | — |
| Email | `nodemailer` (SMTP). Paket `resend` terpasang tapi tidak diimpor di kode | Template di `lib/email-templates/` |
| AI | Gemini API (utama) + Groq API (cadangan) di `/api/member/analyze-interests`; `groq-sdk` di `submitOnboardingData` | Analisis minat member |
| CLI | `supabase` (devDependency) | Migrasi |
| Hosting | Vercel | Deploy otomatis dari GitHub |
| Pembayaran | Manual QRIS statis + konfirmasi admin. Mayar V2 native checkout direncanakan (Fase 6) | — |

---

## 2. Fitur Inti

| Modul | Fitur (`F-xx`) | Teknik utama |
|---|---|---|
| Auth terpusat | F-01 – F-04 | Supabase Auth (password + Google OAuth), cookie `.rootDomain`, guard di `proxy.ts`, login via username memakai `get_email_by_username` |
| Web Komunitas | F-05 – F-10 | Server Components, konten statis + Supabase, animasi GSAP |
| Talent & My Profile | F-09, F-11 – F-14 | Server Actions + Route Handlers `app/api/member/*`, upload ke Storage dengan kompresi klien |
| Registrasi & pembayaran | F-15 – F-17, F-20 | Service role untuk create user, harga dihitung ulang di server, kode unik, email SMTP |
| Absensi | F-21 – F-22 | QR per event, insert idempoten per member/event |
| Admin CMS | F-23 – F-31 | RBAC halaman/aksi, inline editor `landing_sections`, audit log, dual-sync dev/prod |

---

## 3. Spesifikasi Fungsional

### 3.1 Auth & sesi

- TR-01 Login menerima email atau username. Username di-resolve ke email di server sebelum `signInWithPassword`.
- TR-02 Setelah login, redirect mengikuti tabel di [APPFLOW §3.1](../product/APPFLOW.md#31-routing-domain-frontproxyts).
- TR-03 Token rusak/kedaluwarsa: proxy memanggil `signOut` dan menghapus semua cookie `sb-*` di level host dan domain.
- TR-04 Mode recovery (cookie `sb-recovery-mode=1`) hanya boleh mengakses `/reset-password`.
- TR-05 Halaman terproteksi dan redirect auth mengirim header `Cache-Control: no-store`.

### 3.2 Registrasi & pembayaran

- TR-06 Email dan nomor WhatsApp wajib unik sebelum `auth.admin.createUser`.
- TR-07 Harga final dihitung ulang di server dari `packages.price` dan voucher. Nilai dari klien tidak dipercaya.
- TR-08 Jika insert `members` gagal, auth user yang baru dibuat harus dihapus (rollback).
- TR-09 Kode unik 100–999 ditambahkan ke nominal jika harga > 0.
- TR-10 Konfirmasi pembayaran harus idempoten: satu transaksi hanya menghasilkan satu reward dan satu entri ledger. (Belum terpenuhi — Fase 6.)
- TR-11 Kode referral divalidasi di T-24, lalu fallback ke `members.my_referral_code`.

### 3.3 Member

- TR-12 Member tanpa `member_interests` selalu diarahkan ke onboarding.
- TR-13 Ganti username dibatasi (`username_changes_count`), cek ketersediaan via `GET /api/member/check-username`.
- TR-14 Gambar dikompresi di browser (Canvas) sebelum upload; file lama dihapus saat diganti.
- TR-15 `POST /api/portfolio/[id]/view` menambah `view_count` untuk item publik.

### 3.4 Admin

- TR-16 Setiap halaman admin memeriksa izin `view`; tombol create/edit/delete memeriksa aksi masing-masing.
- TR-17 Setiap mutasi admin menulis `admin_activity_logs`.
- TR-18 Daftar data memakai pagination dengan limit dari `system_settings.pagination_limit` (default 10). Tanpa infinite scroll.
- TR-19 Mutasi data master yang harus sama di dev & prod memakai `syncDualOperation`.
- TR-20 Konfirmasi hapus memakai `DeleteConfirmDialog` / `ModalConfirmation`, bukan `window.confirm()`.

---

## 4. Spesifikasi Non-Fungsional

| ID | Kategori | Requirement | Cara cek |
|---|---|---|---|
| NFR-01 | Keamanan | Service role key hanya di server, tidak pernah ber-prefix `NEXT_PUBLIC_` | grep env; bundle klien tidak memuat key |
| NFR-02 | Keamanan | Semua tabel baru wajib `ENABLE ROW LEVEL SECURITY` + policy eksplisit | Review migrasi |
| NFR-03 | Keamanan | Validasi input di server action (`lib/validator.ts`, `formValidation.ts`) untuk semua data dari klien | Review kode |
| NFR-04 | Keamanan | Secret (`.env`) tidak di-commit; data pribadi member tidak disimpan di repo | `git ls-files` |
| NFR-05 | Performa | Halaman publik LCP < 2,5 dtk di 4G; gambar lewat `next/image` dan dikompresi | Lighthouse |
| NFR-06 | Performa | Daftar admin di-paginasi di query (range), bukan di klien | Review kode |
| NFR-07 | Ketersediaan | Kegagalan email/AI tidak boleh menggagalkan registrasi; error dicatat ke log server | Uji dengan env kosong |
| NFR-08 | Responsif | Semua halaman berfungsi di lebar 360px; admin punya pola mobile (kartu + dock) | Uji device |
| NFR-09 | Aksesibilitas | Kontras teks AA, fokus terlihat, input berlabel, target sentuh ≥ 36px | axe / manual |
| NFR-10 | Konsistensi data | Skema dev dan prod identik; migrasi diterapkan ke keduanya | `supabase db diff` |
| NFR-11 | Observabilitas | Error server action dikembalikan sebagai `{ success: false, error }` dengan pesan Bahasa Indonesia; detail teknis hanya di log | Review kode |
| NFR-12 | Bahasa | UI Bahasa Indonesia | Review copy |
| NFR-13 | Browser | Chrome, Safari iOS, Firefox, Edge versi terbaru dua rilis | Uji manual |

---

## 5. Integrasi Eksternal

| Layanan | Kegunaan | Kegagalan |
|---|---|---|
| Supabase | DB, Auth, Storage | Fatal — tampilkan pesan dan log |
| SMTP | Email instruksi bayar, kredensial, notifikasi komisi | Non-fatal, dicatat |
| Gemini / Groq | Ringkasan minat member | Non-fatal, `ai_analysis` kosong |
| Google OAuth | Login | Tombol tetap ada; fallback password |
| Mayar V2 (rencana) | QRIS dinamis + webhook | Lihat [plan Fase 6](../plan/2026-12-10-fase-6-mayar-native-checkout.md) |
