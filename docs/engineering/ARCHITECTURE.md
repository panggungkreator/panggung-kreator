# Architecture — Panggung Kreator

Satu codebase Next.js (`front/`) melayani tiga domain, satu database Supabase. Sumber kebenaran skema: `front/supabase/migrations/`. Dokumen ini meringkas; jika berbeda, migrasi yang benar.

---

## 1. Gambaran Sistem

```
                 ┌───────────────────────── Vercel ─────────────────────────┐
 panggungkreator.web.id ─┐                                                   │
 akademi.<domain> ───────┼─▶ proxy.ts ─▶ Next.js 16 App Router (front/)      │
 admin.<domain> ─────────┘   (routing     ├─ Server Components / Server Actions (lib/actions)
                              domain,     ├─ Route Handlers (app/api)        │
                              guard,      └─ Client Components               │
                              cookie)                                         │
                 └──────────────────────────────┬──────────────────────────┘
                                                │ @supabase/ssr (anon + RLS)
                                                │ service role (server only)
                     ┌──────────────────────────▼──────────────────────────┐
                     │ Supabase: Postgres 17 + Auth + Storage               │
                     │ Dev  zpcsqidgedvuaqgrklgp (ap-southeast-1)           │
                     │ Prod wmuzvefmrbgffftkpdnx (ap-northeast-2)           │
                     └──────────────────────────────────────────────────────┘
 Eksternal: SMTP (nodemailer) · Gemini + Groq (analisis minat) · Google OAuth · Mayar (Fase 6)
```

Cookie sesi Supabase di-set dengan `domain=.<rootDomain>` sehingga satu login berlaku di semua subdomain. Di localhost cookie tanpa domain.

---

## 2. Struktur Folder

```
panggung-kreator/
├── docs/                         dokumentasi (file ini)
├── front/                        aplikasi Next.js (satu-satunya app aktif)
│   ├── proxy.ts                  routing domain, guard auth, cookie lintas subdomain
│   ├── app/
│   │   ├── layout.tsx, globals.css   root layout, token CSS, font
│   │   ├── (community)/          Web Komunitas: /, tentang, galeri, kolaborasi, talent, media-kit
│   │   ├── (akademi)/akademi/    landing Akademi + dashboard (guard tier)
│   │   ├── (auth)/               login, register, forgot-password, reset-password
│   │   ├── (checkout)/registration/  checkout paket berbayar
│   │   ├── (form)/form/          pendataan, member-priority, admin, feedback
│   │   ├── (admin)/admin/        Admin CMS (semua modul, layout = shell sidebar)
│   │   ├── myprofile/            area member: overview, edit, onboarding, portfolio
│   │   ├── absensi/[eventId]/    absensi QR
│   │   ├── api/                  member/*, portfolio/[id]/view, upload
│   │   └── auth/                 callback OAuth, confirm email
│   ├── components/
│   │   ├── ui/                   primitive shadcn + kustom (Button, Modal, style-line/*)
│   │   ├── community/ tentang/ galeri/ kolaborasi/   section Web Komunitas
│   │   ├── landing/ editor/      inline CMS editor (landing_sections)
│   │   ├── member/               manager portofolio, pengalaman, uploader, modal akun
│   │   ├── admin/                komponen admin bersama + dashboard/*
│   │   ├── auth/ forms/          tombol OAuth, OnboardingForm
│   ├── layout/                   section landing Akademi (section-*.tsx, nav, footer)
│   ├── lib/
│   │   ├── actions/              server actions per domain (*-actions.ts)
│   │   ├── supabase/             client.ts, server.ts, service-role.ts, dual-sync.ts, storage-cleanup.ts
│   │   ├── admin-page-registry.ts, check-permission*.ts   RBAC halaman admin
│   │   ├── file-compress.ts, utils/image-compress.ts       kompresi gambar sebelum upload
│   │   ├── email-templates/, constants*, types/, validator.ts, security.ts
│   ├── hooks/                    useModalValidation, useScrollAnimation
│   └── supabase/migrations/      migrasi SQL (urut timestamp)
├── back/, ai-service/            kosong, dicadangkan
└── (statis)/html/                prototipe HTML statis
```

---

## 3. Skema Data

Semua tabel di schema `public`, RLS aktif. Kolom `id uuid` dan `created_at` tidak ditulis ulang kecuali relevan.

### 3.1 Member & Profil

| ID | Tabel | Kolom penting | Relasi |
|---|---|---|---|
| T-01 | `members` | `full_name`, `stage_name`, `username` (unik), `email`, `whatsapp_number`, `role` (`member`/`admin`), `membership_tier` (`free`, `new_member`, `regular`, `priority`, `membership`, `mvp`, `admin`), `payment_status`, `package_id`, `qr_token`, `my_referral_code`, `referred_by_member_id`, `city`, `birth_date`, `username_changes_count`, `tier_changed_at/by` | `id` = `auth.users.id` (trigger `handle_new_user`) |
| T-02 | `member_interests` | `primary_interests[]`, `experience_level`, `goals[]`, `content_topics[]`, `skills_to_master`, `ps_challenges[]`, `learning_preference[]`, `ai_analysis` | → T-01 |
| T-03 | `member_experiences` | `role`, `institution`, `start_date`, `end_date`, `is_current`, `location`, `sort_order` | → T-01 |
| T-04 | `portfolio_items` | `pillar`, `item_type`, `title`, `media_url`, `media_source`, `thumbnail_url`, `is_public`, `is_featured`, `view_count` | → T-01 |
| T-05 | `wa_group_assignments` | `group_key`, `group_name`, `wa_group_link`, `assigned_by` | → T-01 |

### 3.2 Akademi & Pembayaran

| ID | Tabel | Kolom penting | Relasi |
|---|---|---|---|
| T-06 | `packages` | `name`, `price` (text), `original_price`, `tier`, `benefits` (jsonb), `is_highlighted`, `is_default`, `is_published` | — |
| T-07 | `transactions` | `order_id`, `status` (`pending`/`paid`/`expired`), `gross_amount`, `discount_amount`, `payment_fee`, `final_amount`, `unique_code`, `payment_method`, `mayar_invoice_id`, `mayar_transaction_id`, `payment_link`, `payment_detail` (jsonb), `last_checked_at`, `expired_at`, `referral_code`, `affiliate_code_used`, `referral_credit_used`, `paid_at`, `metadata` | → T-01, T-06, T-08 |
| T-34 | `payment_deliveries` | `transaction_id` (PK), `order_id`, `status` (`processing`/`completed`/`failed`), `source` (`webhook`/`poll`/`admin_check`), `attempt_count`, `last_error`, `locked_until`, `completed_at` | → T-07 |
| T-08 | `vouchers` | `code`, `discount_type`, `discount_value`, `max_uses`, `current_uses`, `expires_at`, `is_active` | — |
| T-09 | `mentoring_sessions` | `session_date`, `start_time`, `platform`, `meeting_link`, `status`, `session_number`, `notes` | → T-01 (member & mentor), T-06 |
| T-10 | `resources` | `title`, `file_url`, `file_type`, `package_tier`, `category`, `is_published` | — |

### 3.3 Event & Kehadiran

| ID | Tabel | Kolom penting | Relasi |
|---|---|---|---|
| T-11 | `events` | `title`, `event_type`, `event_date`, `start_time`, `end_time`, `location`, `capacity`, `is_published` | — |
| T-12 | `attendances` | `is_present`, `scan_method`, `scanned_at`, `has_performed` | → T-11, T-01 |
| T-13 | `event_types` | `name`, `value`, `color` | dipakai `events.event_type` |

### 3.4 Konten & CMS

| ID | Tabel | Kolom penting |
|---|---|---|
| T-14 | `landing_sections` | `site` (komunitas / akademi), `section_type`, `content` (jsonb), `is_visible`, `section_order` |
| T-15 | `gallery_albums` | `title`, `slug`, `category`, `event_date`, `hero_image_url`, `album_link`, `event_id`, `is_published`, `display_order` |
| T-16 | `gallery_items` | `photo_url`, `event_id`, `category`, `is_featured`, `is_published` |
| T-17 | `media_library` | `file_name`, `file_url`, `mime_type`, `file_size_kb`, `width`, `height`, `tags` |
| T-18 | `venues` | `name`, `address`, `capacity`, `photo_urls`, `amenities`, `pros`, `cons`, `use_count`, `last_used_at`, `is_recommended` |
| T-19 | `partners` | `name`, `type`, `logo_url`, `website_url`, `is_active`, `is_featured` |
| T-20 | `testimonials` | `display_name`, `quote`, `result_highlight`, `site`, `is_published` |
| T-21 | `team_members` | `full_name`, `role_title`, `photo_url`, `is_founder`, `is_published` |

### 3.5 Admin & RBAC

| ID | Tabel | Kolom penting |
|---|---|---|
| T-22 | `admin_roles` | `member_id`, `label`, `color`/`color_code`, `status`, `approved_by` |
| T-23 | `admin_role_permissions` | `admin_role_id` → T-22, `privilege_item_id` → T-29, `action_id` → T-30 |
| T-28 | `privilege_groups` | `name`, `slug`, `icon`, `sort_order`, `status` |
| T-29 | `privilege_items` | `group_id` → T-28, `name`, `slug`, `href`, `icon_name`, `available_actions uuid[]` |
| T-30 | `privilege_actions` | `name`, `slug` (`view`, `create`, `edit`, `delete`) |
| T-31 | `admin_activity_logs` | `admin_id`, `action`, `module`, `target_id`, `old_data`, `new_data`, `ip_address` |
| T-32 | `system_settings` | `key` (PK), `value` — mis. `pagination_limit`, `tab_visibility`, `referral_commission`, `checkout_enabled` |

### 3.6 Afiliasi & Feedback

| ID | Tabel | Kolom penting |
|---|---|---|
| T-24 | `referral_codes` | `code`, `owner_member_id`, `is_active`, `usage_count`, `max_usage`, `total_revenue` |
| T-25 | `referral_rewards` | `transaction_id`, `referral_code_id`, `referrer_id`, `referred_id`, `reward_amount`, `status` (`pending`, `confirmed`, `redeemed`, `paid_out`, `cancelled`) |
| T-26 | `commission_ledger` | `member_id`, `type`, `amount`, `balance_after`, `source`, `reference_id` |
| T-27 | `affiliate_payouts` | `member_id`, `amount`, `bank_name`, `account_number`, `account_holder`, `proof_url`, `status` (`completed`/`cancelled`) |
| T-33 | `feedbacks` | `is_anonymous`, `sender_name`, `kritik`, `saran`, `ide` |

### 3.7 Fungsi Database

| Fungsi | Kegunaan |
|---|---|
| `is_admin()`, `is_super_admin()`, `is_admin_akademi()`, `is_admin_komunitas()` | Dipakai di policy RLS |
| `has_privilege(user_id, page_slug, action_slug)` | Cek izin halaman/aksi admin |
| `get_member_tier()` | Tier user aktif (policy `resources`) |
| `get_email_by_username(p_username)` | Login dengan username |
| `use_referral_code(p_code, p_member_id)` | Atribusi referral saat registrasi |
| `claim_payment_delivery(p_transaction_id, p_order_id, p_source)` | Klaim atomic idempotensi settlement Mayar (lease 2 menit, `service_role` only) |
| `handle_new_user()` | Trigger: buat baris `members` saat `auth.users` baru |
| `update_updated_at_column()` | Trigger `updated_at` |

### 3.8 Storage Buckets

| Bucket | Isi | Akses tulis |
|---|---|---|
| `member-avatars` | Foto profil | Pemilik (folder = `auth.uid()`) |
| `portfolio-images`, `portfolio-thumbnails` | Media portofolio | Pemilik |
| `gallery`, `partners`, `venues`, `resources` | Aset admin | Admin |
| `payout-proofs` | Bukti transfer payout | Admin |

Semua bucket di atas public-read. Gambar dikompresi di browser sebelum upload (`lib/file-compress.ts`); file lama dihapus lewat `lib/supabase/storage-cleanup.ts`. Detail: [plan/2026-09-10-image-compression-pipeline.md](../plan/2026-09-10-image-compression-pipeline.md).

---

## 4. RLS per Role

Role efektif: **anon** (belum login), **member** (`auth.uid()` = `members.id`), **admin** (`is_admin()` true), **service role** (server action dengan `createServiceRoleClient`, melewati RLS).

| Tabel | anon | member | admin |
|---|---|---|---|
| T-01 `members` | — | baca/ubah/insert baris sendiri; baca member yang ia referensikan | baca & ubah semua |
| T-02 `member_interests` | — | CRUD milik sendiri | baca semua |
| T-03 `member_experiences` | baca | CRUD milik sendiri | baca semua |
| T-04 `portfolio_items` | baca `is_public` | CRUD milik sendiri | baca semua |
| T-05 `wa_group_assignments` | — | baca milik sendiri | kelola |
| T-06 `packages` | baca | baca | kelola |
| T-07 `transactions` | — | — (lewat server action) | kelola; insert juga via service role |
| T-34 `payment_deliveries` | — | — | baca (`is_admin()`); tulis hanya via service role |
| T-08 `vouchers` | baca | baca | via service role |
| T-09 `mentoring_sessions` | — | baca milik sendiri | kelola |
| T-10 `resources` | — | baca sesuai tier | kelola |
| T-11 `events` | baca yang published | baca yang published | kelola |
| T-12 `attendances` | — | baca milik sendiri | kelola |
| T-13 `event_types` | baca | baca | kelola |
| T-14 `landing_sections` | baca | baca | tulis |
| T-15/T-16 galeri | baca yang published | baca yang published | kelola (album: semua user login — lihat Risiko R-4) |
| T-17 `media_library` | — | — | kelola |
| T-18 `venues` | — | — | kelola |
| T-19 `partners` | baca yang aktif | baca yang aktif | kelola |
| T-20 / T-21 testimoni, tim | baca yang published | baca yang published | kelola |
| T-22 / T-23 role admin | — | baca | kelola |
| T-24 `referral_codes` | validasi kode aktif | baca milik sendiri | kelola |
| T-25 / T-26 / T-27 afiliasi | — | baca milik sendiri | kelola |
| T-28 – T-30 privilege | — | baca, **tulis** (lihat R-4) | kelola |
| T-31 logs | — | — | baca & insert |
| T-32 `system_settings` | baca | baca | kelola |
| T-33 `feedbacks` | insert | insert | baca & hapus |

### 4.1 RBAC halaman admin

1. Proxy memastikan `members.role = 'admin'` untuk seluruh `/admin`.
2. Halaman dicek terhadap `ADMIN_PAGE_REGISTRY` (`lib/admin-page-registry.ts`) dan izin di T-22/T-23 lewat `lib/check-permission.ts` (server) dan `check-permission-client.ts` (UI). Tanpa izin → `/admin/denied`.
3. Super admin: `SUPER_ADMIN_EMAIL` atau akun dedicated `ADMIN_USERNAME` (`lib/constants.ts`) — akses penuh.

| Grup | Halaman (slug) | Aksi tersedia |
|---|---|---|
| Data Center | `members`, `transactions`, `attendance` | view/edit; attendance create |
| Akademi | `packages`, `voucher`, `payment`, `mentoring`, `resources` | CRUD sesuai registry |
| Komunitas | `acara`, `venue`, `partner` | CRUD |
| CMS | `cms_galeri`, `media_library` | CRUD / upload |
| Analytics | `analytics` | view |
| System | `system` | CRUD |

---

## 5. Data Flow

### 5.1 Baca halaman publik

Server Component → `lib/supabase/server.ts` (anon, cookie) → query dengan RLS → render. Landing memakai `getLandingSectionsAction` untuk konten CMS.

### 5.2 Mutasi member

Client Component → Server Action (`lib/actions/*`) atau Route Handler (`app/api/member/*`) → client server (RLS sebagai user) → `revalidatePath` → UI memakai toast (sonner).

### 5.3 Registrasi berbayar (Mayar QRIS Native Checkout)

```
CheckoutClient ─▶ getCheckoutPricingAction (server: packages.price + voucher + fee QRIS 0,7%)
               ─▶ registerMemberAction (service role)
                    1. cek email & WA unik
                    2. auth.admin.createUser (email_confirm=true)
                    3. hitung ulang harga + fee QRIS 0,7% di server (anti-tamper)
                    4. use_referral_code / fallback members.my_referral_code
                    5. upsert members (pending, new_member) ─ rollback auth user jika gagal
                    6. insert transactions (pending, payment_fee, final_amount) [TR-23]
                    7. createMayarInvoiceAction → POST /hl/v2/invoices/create { paymentMethod: "qris" }
                    8. email link pembayaran via SMTP
Polling / Webhook (/api/webhooks/mayar/[secret]) / Admin /admin/payment ("Cek Status Mayar")
               ─▶ checkAndSettleMayarOrder (klaim last_checked_at → GET /hl/v2/transactions/{id}) [TR-21, TR-24]
               ─▶ settleFromMayar (claim_payment_delivery) → settleTransaction (atomic pending→paid) [TR-22]
                    transactions=paid → members tier → referral_rewards (UNIQUE tx) + commission_ledger → email kredensial
```

### 5.4 Absensi

`/absensi/[eventId]` → `checkAttendanceStatusAction` → `recordAttendanceAction` (insert T-12, cegah duplikat). Admin: `manualAttendanceAddAction`.

### 5.5 Onboarding & AI

Action registrasi form (`auth-actions.ts`) dan onboarding (`onboarding-actions.ts`) simpan T-02 → `POST /api/member/analyze-interests` (Gemini, fallback Groq) → tulis `ai_analysis`.

### 5.6 Sinkronisasi dev ↔ prod

Mutasi data master dari admin memakai `syncDualOperation` (`lib/supabase/dual-sync.ts`) untuk menulis ke dev dan prod. Migrasi skema dijalankan di kedua project. Detail: [plan/2026-07-24-dev-prod-sync.md](../plan/2026-07-24-dev-prod-sync.md).

---

## 6. CMS `/admin`

| Bagian | Implementasi |
|---|---|
| Shell | `app/(admin)/admin/layout.tsx`: sidebar per grup, top header, toggle tema, notifikasi transaksi pending, logout |
| Inline editor landing | `EditorProvider` + `Edit` + `AdminEditBar` (`components/editor/`) di halaman landing. Admin yang login melihat bar edit; perubahan disimpan ke T-14 lewat `landing-actions.ts` |
| Halaman CMS | `/cms-komunitas`, `/cms-akademi` (urutan & visibilitas section), `/galeri`, `/media` |
| Pengaturan | `/settings` panel General (pagination), Absensi, Referral (komisi), My Profile (tab visibility) → T-32 |
| Audit | Aksi admin dicatat ke T-31 lewat `log-actions.ts`, ditampilkan di `/logs` dan `/aktivitas` |
| Pola halaman | `page.tsx` (server, ambil data + cek izin) → `*Client.tsx` (interaksi) → `lib/actions/*-actions.ts` |

---

## 7. Environment Variables

| Variabel | Dipakai untuk |
|---|---|
| `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Client & server Supabase |
| `NEXT_PUBLIC_SUPABASE_SERVICE_ROLE_KEY` | Service role (server action). **Harus diganti nama tanpa `NEXT_PUBLIC_`** — lihat R-1 |
| `PROD_SUPABASE_URL`, `PROD_SUPABASE_SERVICE_ROLE_KEY` | `dual-sync.ts` |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE`, `SMTP_USER`, `SMTP_PASS` | Email (nodemailer) |
| `GROQ_API_KEY`, `GEMINI_API_KEY` | Analisis minat |
| `NEXT_PUBLIC_APP_URL`, `NEXT_PUBLIC_SITE_URL`, `NEXT_PUBLIC_ADMIN_URL`, `NEXT_PUBLIC_ROOT_DOMAIN` | URL absolut & redirect |
| `SUPER_ADMIN_EMAIL`, `USERNAME_ADMIN` | Akun super admin |
| `NEXT_PUBLIC_GOOGLE_CLIENT_ID` | Google sign-in |
| `MAYAR_API_KEY`, `MAYAR_WEBHOOK_SECRET`, `PAYMENT_PROVIDER` | Fase 6 (Mayar Native Checkout QRIS; `PAYMENT_PROVIDER=manual` untuk rollback) |
