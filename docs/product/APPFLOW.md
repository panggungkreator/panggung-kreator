# App Flow — Panggung Kreator

User journey, daftar screen, dan alur navigasi. Guard & redirect diambil dari `front/proxy.ts` (Next.js 16 memakai `proxy.ts`, bukan `middleware.ts`). ID fitur `F-xx` merujuk ke [PRD.md](PRD.md).

---

## 1. User Journey

### J-1 — Visitor → Member gratis

1. Visitor membuka `/` dari medsos atau tautan teman.
2. Scroll landing: Hero → Pilar → Program → Stats → Journey → Membership → Galeri → Values → Kolaborasi.
3. CTA **Gabung Jadi Member Baru** membuka form pendataan (`/form/pendataan`).
4. Form 6 bagian + data esensial membuat akun dan baris `members` + `member_interests`.
5. Member login di `/login` → masuk `/myprofile`.

### J-2 — Member → Member berbayar (alur manual saat ini)

1. Member atau visitor memilih paket di section Membership / landing Akademi → `/registration?package=<id>`.
2. Isi data, opsional kode voucher dan kode referral (`?ref=` di URL ikut terisi).
3. Server membuat auth user, `members` (`payment_status: pending`, tier `new_member`), `transactions` (`pending`, kode unik 3 digit).
4. Layar menampilkan QRIS statis + nominal + kode unik; email instruksi terkirim; tombol WhatsApp ke admin.
5. Admin memverifikasi di `/admin/confirmation` → transaksi `paid`, tier naik, komisi afiliator tercatat, email kredensial login terkirim.
6. Member login → `/myprofile`.

Setelah Fase 6, langkah 4–5 diganti QRIS dinamis Mayar dengan settlement otomatis. Lihat [plan Fase 6](../plan/2026-12-10-fase-6-mayar-native-checkout.md).

### J-3 — Member hadir di event

1. Admin membuat event di `/admin/acara`, menampilkan QR.
2. Member scan QR → `/absensi/[eventId]`. Belum login → `/login`, lalu kembali.
3. Kehadiran tercatat di `attendances`; streak dan heatmap di `/myprofile` ikut terbarui.
4. Admin dapat menambah kehadiran manual dan menandai performer.

### J-4 — Member membangun profil publik

1. `/myprofile/edit`: isi info umum, sosial, pengalaman, portofolio, pencapaian, showcase.
2. Item portofolio `is_public` tampil di `/talent/[username]`; setiap kunjungan menambah `view_count`.

### J-5 — Afiliator

1. `/myprofile` → panel Afiliasi → generate kode.
2. Bagikan tautan `/registration?ref=<kode>`.
3. Setelah pendaftar dikonfirmasi `paid`, komisi masuk `referral_rewards` dan `commission_ledger`.
4. Admin mencairkan di `/admin/affiliate-payout` dengan unggah bukti transfer.

### J-6 — Admin harian

Login → `admin.<domain>` (atau `/admin` di localhost) → dashboard → modul sesuai privilege. Halaman tanpa izin → `/admin/denied`.

---

## 2. Daftar Screen

### 2.1 Publik & Member

| ID | Path | Akses | Fitur | File |
|---|---|---|---|---|
| S-01 | `/` | Publik | F-05 | `app/(community)/page.tsx` |
| S-02 | `/tentang` | Publik | F-06 | `app/(community)/tentang/` |
| S-03 | `/galeri` | Publik | F-07 | `app/(community)/galeri/` |
| S-04 | `/kolaborasi` (`/media-kit` → redirect) | Publik | F-08 | `app/(community)/kolaborasi/` |
| S-05 | `/talent` | Publik | F-09 | `app/(community)/talent/page.tsx` |
| S-06 | `/talent/[username]` | Publik | F-09 | `app/(community)/talent/[username]/` |
| S-07 | `/akademi` | Publik di localhost; root domain redirect → `/registration` | F-18 | `app/(akademi)/akademi/page.tsx` |
| S-08 | `/akademi/dashboard/{program,jadwal,resource,transaksi,course}` | Berbayar / admin; saat ini redirect → `/registration` | F-19 | `app/(akademi)/akademi/dashboard/` |
| S-09 | `/privacy` | Publik | F-10 | `app/privacy/` |
| S-10 | `/terms` | Publik | F-10 | `app/terms/` |
| S-11 | `/login` | Publik | F-01, F-02 | `app/(auth)/login/` |
| S-12 | `/register` | Publik | F-04 | `app/(auth)/register/` |
| S-13 | `/forgot-password` | Publik | F-03 | `app/(auth)/forgot-password/` |
| S-14 | `/reset-password` | Sesi recovery | F-03 | `app/(auth)/reset-password/` |
| S-15 | `/myprofile/onboarding` | Login, belum isi minat | F-11 | `app/myprofile/onboarding/` |
| S-16 | `/myprofile` | Login + minat terisi | F-12, F-14 | `app/myprofile/page.tsx` |
| S-17 | `/myprofile/edit`, `/myprofile/portfolio/new`, `/myprofile/portfolio/[id]` | Login | F-13 | `app/myprofile/` |
| S-18 | `/registration` | Publik (jika checkout aktif) | F-16, F-20 | `app/(checkout)/registration/` |
| S-19 | `/absensi/[eventId]` | Login | F-21 | `app/absensi/[eventId]/` |
| S-20 | `/form/pendataan` | Publik | F-15 | `app/(form)/form/pendataan/` |
| S-21 | `/form/member-priority` | Publik | F-15 | `app/(form)/form/member-priority/` |
| S-22 | `/form/admin` | Publik (onboarding admin) | F-15 | `app/(form)/form/admin/` |
| S-23 | `/form/feedback` | Publik | F-31 | `app/(form)/form/feedback/` |

### 2.2 Admin CMS

Di produksi diakses lewat `admin.<domain>/<path>` (proxy me-rewrite ke `/admin/<path>`). Di localhost lewat `/admin/<path>`.

| ID | Path | Grup menu | Fitur |
|---|---|---|---|
| A-01 | `/` | Dashboard | F-23 |
| A-02 | `/members` | Data Center | F-24 |
| A-03 | `/transactions` | Data Center | F-24 |
| A-04 | `/attendance` | Data Center | F-21, F-24 |
| A-05 | `/packages`, `/packages/create`, `/packages/[id]/edit` | Akademi | F-25 |
| A-06 | `/voucher` | Akademi | F-25 |
| A-07 | `/confirmation` | Akademi | F-17 |
| A-08 | `/payment` | Akademi | F-25 |
| A-09 | `/mentoring`, `/mentoring/addMentoring` | Akademi | F-25 |
| A-10 | `/acara`, `/acara/create`, `/acara/[id]`, `/acara/[id]/edit` | Komunitas | F-21, F-22, F-26 |
| A-11 | `/venue`, `/venue/addVenue` | Komunitas | F-26 |
| A-12 | `/partner`, `/partner/addPartner` | Komunitas | F-26 |
| A-13 | `/resources`, `/resources/addResource` | Akademi | F-25 |
| A-14 | `/referral`, `/affiliate-payout` | Afiliasi | F-28 |
| A-15 | `/cms-komunitas`, `/cms-akademi` | CMS | F-27 |
| A-16 | `/galeri`, `/galeri/addGallery` | CMS | F-27 |
| A-17 | `/media` | CMS | F-27 |
| A-18 | `/funnel`, `/revenue`, `/aktivitas` | Analytics | F-29 |
| A-19 | `/admins`, `/admins/[id]`, `/roles` | System | F-30 |
| A-20 | `/logs` | System | F-30 |
| A-21 | `/settings`, `/sidebar-layout` | System | F-30 |
| A-22 | `/feedback` | System | F-31 |
| A-23 | `/denied` | — | Akses ditolak |

---

## 3. Alur Navigasi & Guard

### 3.1 Routing domain (`front/proxy.ts`)

```
request
 ├─ /_next, /api, file statis ─────────────────▶ lewat
 ├─ /login|/register|/myprofile di subdomain ─▶ redirect ke root domain (path sama)
 ├─ sesi recovery + path terproteksi ─────────▶ signOut → /login
 ├─ token stale ──────────────────────────────▶ signOut + hapus cookie sb-*
 ├─ host admin.*
 │    ├─ /absensi/* ─────────────────────────▶ redirect ke root domain
 │    ├─ /admin/* ───────────────────────────▶ redirect buang prefix /admin
 │    ├─ belum login ────────────────────────▶ root /login
 │    ├─ role ≠ admin ───────────────────────▶ root /
 │    └─ admin ──────────────────────────────▶ rewrite /admin/<path>
 ├─ host akademi.* ──────────────────────────▶ redirect root /registration
 └─ root domain / localhost
      ├─ /akademi/* ─────────────────────────▶ redirect /registration
      ├─ /myprofile/*
      │    ├─ belum login ───────────────────▶ /login (hapus cookie stale)
      │    ├─ dedicated admin ───────────────▶ Admin CMS
      │    ├─ belum isi minat ───────────────▶ /myprofile/onboarding
      │    └─ sudah isi minat & buka onboarding ▶ /myprofile
      └─ GET /login saat sudah login (tanpa ?roleSelect)
           ├─ dedicated admin ───────────────▶ Admin CMS
           ├─ member ber-role admin ─────────▶ /login?roleSelect=1
           └─ member ────────────────────────▶ /myprofile atau onboarding
```

Akses langsung `/admin/*` (localhost) dan `/akademi/dashboard/*` juga dijaga: non-admin → `/`, belum bayar → `/registration`.

### 3.2 Navigasi utama

| Area | Navigasi |
|---|---|
| Web Komunitas | Header (C-01): logo → `/`, Cerita Kami (`/tentang`), Galeri, Kolaborasi, lalu Login atau My Profile. `/talent` belum ada di menu. Footer (C-02) |
| My Profile | ProfileNavbar + ProfileTabs: Dashboard, Absensi, Portofolio, Affiliate. Tab bisa disembunyikan via `system_settings` (`tab_visibility`) |
| Admin desktop | Sidebar kiri 220px per grup (Data Center, Akademi, Komunitas, CMS, Analytics, System) + top header breadcrumb |
| Admin mobile | Header ringkas + floating bottom action dock (C-37) |
| Form & checkout | Layout tanpa navigasi utama; tombol kembali ke `/` |
