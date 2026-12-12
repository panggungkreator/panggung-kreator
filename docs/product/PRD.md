# PRD — Panggung Kreator Platform v2

| | |
|---|---|
| **Status** | Live (Web Komunitas, Admin CMS, registrasi berbayar manual). Web Akademi dashboard & Mayar dalam rencana |
| **Owner** | Bagas (Koordinator & Tech Lead), Aldi (Founder & Product Lead) |
| **Diperbarui** | 10 Desember 2026 |
| **Sumber lama** | `_archive/product/prd.md`, `business.md`, `community.md`, `akademi.md` |

---

## 1. Ringkasan

Panggung Kreator adalah komunitas pengembangan diri di Bandung dengan tiga pilar: **Public Speaking**, **Content Creation**, dan **Personal Branding**. Tagline: *"1 Stage, 1 Progress"*. Komunitas tumbuh dari 6 orang menjadi 300+ anggota.

Platform v2 menyatukan funnel komunitas, operasional event, dan monetisasi dalam satu codebase dan satu database:

| Domain | URL | Fungsi |
|---|---|---|
| Web Komunitas | `panggungkreator.web.id` | Brand awareness, funnel member, direktori talent, My Profile |
| Web Akademi | `akademi.panggungkreator.web.id` | Landing program berbayar. Saat ini subdomain diarahkan ke `/registration` |
| Admin CMS | `admin.panggungkreator.web.id` | Operasional internal: member, event, absensi, pembayaran, CMS, analytics |

Prinsip: **1 database Supabase, 1 login center (`/login` di root domain), 1 identitas member, 3 pintu masuk**.

---

## 2. Tujuan & Non-Goals

### Tujuan

| # | Tujuan | Ukuran keberhasilan (3 bulan setelah launch) |
|---|---|---|
| G-1 | Funnel visitor → member gratis → member berbayar | 500+ member terdaftar, konversi free → berbayar ≥ 15% |
| G-2 | Digitalisasi absensi & rekam jejak kegiatan | 100% event tercatat via QR / input admin |
| G-3 | Monetisasi berkelanjutan (membership, afiliasi, program) | Pendapatan bulanan ≥ Rp5.000.000 |
| G-4 | Member aktif dan terlihat (talent directory) | ≥ 60% member hadir ≥ 1 kegiatan/bulan |
| G-5 | Data untuk keputusan program (minat, tantangan, skill) | Dashboard insight terisi dari data onboarding |

### Non-Goals (saat ini)

- Aplikasi mobile native.
- Forum, komentar, atau fitur sosial lengkap.
- LMS / kursus online penuh — menunggu keputusan open item O-1.
- Bootcamp nasional.

---

## 3. Persona

| ID | Persona | Deskripsi | Tujuan utama |
|---|---|---|---|
| P-1 | Visitor | Tahu dari medsos atau teman | Memahami komunitas, memutuskan bergabung |
| P-2 | Member Gratis (`free` / `new_member`) | Sudah terdaftar, aktif di event offline | Profil, riwayat kehadiran, portofolio |
| P-3 | Member Priority (`priority`) | Ikut ≥ 2 kelas + ≥ 3x Open Mic | Jadi performer / mentor, potongan harga akademi |
| P-4 | Member Berbayar (`membership` / `regular` / `mvp`) | Membayar paket akademi | Mentoring terstruktur, materi, prioritas |
| P-5 | Afiliator | Member yang membagikan kode referral | Komisi dari pendaftaran yang dibawa |
| P-6 | Mitra / Sponsor | Brand, venue, komunitas lain | Data audiens dan opsi kolaborasi |
| P-7 | Admin | Super Admin, Admin Akademi, Admin Komunitas (via privilege) | Kelola data, event, pembayaran, konten |

---

## 4. User Flow Inti

Rincian per screen ada di [APPFLOW.md](APPFLOW.md).

```
Visitor ─▶ Landing Komunitas (/) ─▶ /form/pendataan  atau  /registration (berbayar)
                                        │                       │
                                        ▼                       ▼
                                 Akun dibuat            Transaksi pending + email instruksi
                                        │                       │ admin konfirmasi (/admin/confirmation)
                                        ▼                       ▼
                               /login ─▶ /myprofile/onboarding ─▶ /myprofile
                                                                    │
                     Event offline ─▶ scan QR /absensi/[eventId] ───┘ (riwayat & streak tercatat)
                                                                    │
                                  Profil publik /talent/[username] ◀┘
```

Skema harga yang berlaku (sumber: tabel `packages`, bisa diubah dari admin):

| Segmen | Harga |
|---|---|
| Umum | Rp149.000 |
| Priority (diskon Rp100.000) | Rp49.000 |
| Membership / Regular | Rp49.000 |
| MVP | Rp249.000 |
| Peserta Private | Gratis akses materi |

---

## 5. Functional Requirements

Status: ✅ live · 🟡 sebagian · ⏳ direncanakan · ⛔ dinonaktifkan.

### 5.1 Auth & Akun

| ID | Requirement | Prioritas | Status |
|---|---|---|---|
| F-01 | Login center di root domain: email **atau** username + password, dan Google OAuth. Subdomain mengarahkan `/login`, `/register`, `/myprofile` ke root domain | Must | ✅ |
| F-02 | Redirect setelah login: dedicated admin → Admin CMS; member yang juga admin → modal pilih peran (`?roleSelect=1`); member tanpa data minat → `/myprofile/onboarding`; lainnya → `/myprofile` | Must | ✅ |
| F-03 | Lupa & reset password. Sesi recovery hanya boleh membuka `/reset-password` | Must | ✅ |
| F-04 | Halaman `/register` self-service | Should | 🟡 UI saja; akun dibuat lewat F-15/F-14 |

### 5.2 Web Komunitas (publik)

| ID | Requirement | Prioritas | Status |
|---|---|---|---|
| F-05 | Landing `/`: Hero, Pilar, Program, Stats, Journey, Membership, Galeri, Values, Kolaborasi | Must | ✅ |
| F-06 | `/tentang`: hero, about, sejarah, timeline, filosofi, visi-misi, tim (`team_members`) | Must | ✅ |
| F-07 | `/galeri`: album kegiatan dengan filter kategori, data dari `gallery_albums` | Must | ✅ |
| F-08 | `/kolaborasi`: overview, audiens, tipe partner, program, alasan, CTA. `/media-kit` redirect ke sini | Should | ✅ |
| F-09 | `/talent`: direktori member publik dengan pencarian & filter kota; `/talent/[username]`: profil, pengalaman, portofolio, view counter | Should | ✅ |
| F-10 | Halaman legal `/privacy`, `/terms` | Must | ✅ |

### 5.3 Member Area (`/myprofile`)

| ID | Requirement | Prioritas | Status |
|---|---|---|---|
| F-11 | Onboarding minat wajib sebelum masuk My Profile; hasil dianalisis AI (Gemini, fallback Groq) jadi ringkasan | Must | ✅ |
| F-12 | Overview: kartu statistik, riwayat & heatmap kehadiran, streak | Must | ✅ |
| F-13 | Edit profil: info umum, sosial, pengalaman, portofolio, pencapaian, showcase, keamanan akun. Ganti username dibatasi jumlahnya | Must | ✅ |
| F-14 | Panel afiliasi: generate kode, daftar referral, ledger komisi, saldo, riwayat payout | Should | ✅ |

### 5.4 Registrasi, Pembayaran & Akademi

| ID | Requirement | Prioritas | Status |
|---|---|---|---|
| F-15 | Form publik `/form/pendataan`, `/form/member-priority`, `/form/admin`, `/form/feedback` membuat atau melengkapi data member | Must | ✅ |
| F-16 | Checkout `/registration`: pilih paket, voucher, kode referral (juga dari URL), harga dihitung ulang di server, QRIS statis + kode unik 3 digit, email instruksi | Must | ✅ |
| F-17 | Konfirmasi pembayaran oleh admin → status `paid`, tier naik, komisi referral tercatat, email kredensial terkirim | Must | ✅ |
| F-18 | Landing Akademi dengan konten editable (CMS) dan toggle checkout aktif/nonaktif | Should | ✅ (subdomain diarahkan ke `/registration`) |
| F-19 | Dashboard Akademi: program, jadwal mentoring, resource, transaksi, course | Should | ⛔ halaman ada, akses diarahkan ke `/registration` |
| F-20 | Mayar native checkout (QRIS dinamis, settlement otomatis) menggantikan alur manual | Should | ⏳ Fase 6 |

### 5.5 Event & Absensi

| ID | Requirement | Prioritas | Status |
|---|---|---|---|
| F-21 | Absensi QR `/absensi/[eventId]` oleh member yang login; input manual oleh admin | Must | ✅ |
| F-22 | Tandai performer per event (`has_performed`) | Should | ✅ |

### 5.6 Admin CMS

| ID | Requirement | Prioritas | Status |
|---|---|---|---|
| F-23 | Dashboard: statistik, demografi, insight minat/tantangan/skill, grafik kehadiran, leaderboard streak | Must | ✅ |
| F-24 | Data Center: member (ubah tier, rekap form), transaksi, absensi | Must | ✅ |
| F-25 | Akademi: paket, voucher, payment, konfirmasi, mentoring, resources | Must | ✅ |
| F-26 | Komunitas: acara & event type, venue (use count), partner | Must | ✅ |
| F-27 | CMS: inline editor landing komunitas & akademi, galeri, media library | Must | ✅ |
| F-28 | Afiliasi: kode referral, payout dengan bukti transfer | Should | ✅ |
| F-29 | Analytics: funnel, revenue, aktivitas | Should | 🟡 |
| F-30 | System: admin users, role & privilege per halaman/aksi, activity logs, settings (pagination, tab visibility, komisi, checkout), sidebar layout | Must | ✅ |
| F-31 | Inbox feedback (kritik, saran, ide; anonim opsional) | Could | ✅ |

---

## 6. Copy Utama

Copy lengkap per section ada di `_archive/features/web-komunitas/landing-page-copy.md` dan `_archive/features/web-akademi/landing-page-copy.md`. Konten landing Akademi tersimpan di `landing_sections` dan diedit dari CMS.

| Lokasi | Copy |
|---|---|
| Hero Komunitas | **VERSI TERBAIK DIRIMU** — *Public Speaking, Content Creation, dan Personal Branding* |
| CTA Komunitas | `Gabung Jadi Member Baru` |
| Section Membership | `Pilih Cara Bertumbuh yang Sesuai Dengan Targetmu` |
| CTA paket | `Gabung Member Regular Rp49.000` · `Jadi MVP Rp249.000` |
| CTA Akademi | `DAFTAR SEKARANG →` |
| Empty paket | `Belum ada paket yang tersedia.` |

Aturan bahasa: Bahasa Indonesia, sapaan "kamu", kalimat pendek, tanpa jargon. Label editorial publik memakai huruf besar + tracking lebar (lihat [design-web.md](../design/design-web.md)).

---

## 7. Open Items

| ID | Topik | Pertanyaan | Blokir |
|---|---|---|---|
| O-1 | Online course | Benefit membership atau produk terpisah? Siapa pembuat konten? | F-19 |
| O-2 | Private mentoring | Sub-paket Akademi atau produk sendiri? | F-19, F-25 |
| O-3 | WA group | Undangan grup manual atau otomatis setelah daftar? | — |
| O-4 | Analytics tool | Cukup Supabase atau tambah PostHog/Mixpanel? | F-29 |
| O-5 | Mayar | Keputusan Q-1 – Q-6 & D-1 – D-7 di [plan Fase 6 §8](../plan/2026-12-10-fase-6-mayar-native-checkout.md#8-keputusan--pertanyaan-terbuka) | F-20 |
| O-6 | Register mandiri | Aktifkan `/register` atau tetap lewat form pendataan? | F-04 |

---

## 8. Matriks Keterlacakan

| Fitur | Screen ([APPFLOW](APPFLOW.md)) | Tabel ([ARCHITECTURE](../engineering/ARCHITECTURE.md)) | Komponen ([web](../design/design-web.md) / [admin](../design/design-admin.md)) | Plan |
|---|---|---|---|---|
| F-01–F-03 | S-11 – S-14 | T-01 | C-21 | Fase 1 |
| F-05 | S-01 | T-14, T-20 | C-01 – C-11 | Fase 3 |
| F-06 | S-02 | T-21 | C-12 | Fase 3 |
| F-07 | S-03 | T-15, T-16 | C-13 | Fase 3 |
| F-08 | S-04 | T-19 | C-14 | Fase 3 |
| F-09 | S-05, S-06 | T-01, T-03, T-04 | C-15, C-16 | Fase 5 |
| F-11 | S-15 | T-02 | C-17, C-24 | Fase 5 |
| F-12 – F-13 | S-16, S-17 | T-01 – T-04, T-12 | C-17 – C-19 | Fase 5 |
| F-14, F-28 | S-16, A-14 | T-24 – T-27 | C-20, C-45 | Fase 4 |
| F-15 | S-20 – S-23 | T-01, T-02, T-33 | C-24 | Fase 4 |
| F-16 – F-17 | S-18, A-07 | T-06, T-07, T-08, T-24 | C-22, C-44 | Fase 4 |
| F-18 | S-07 | T-14, T-06 | C-25 – C-27 | Fase 3 |
| F-19 | S-08 | T-09, T-10 | — | Fase 7 |
| F-20 | S-18 | T-07 | C-22 | Fase 6 |
| F-21 – F-22 | S-19, A-04, A-10 | T-11, T-12 | C-23, C-46 | Fase 2 |
| F-23 | A-01 | semua | C-33, C-34, C-43 | Fase 2 |
| F-24 – F-27 | A-02 – A-17 | T-01 – T-23 | C-31 – C-42, C-46 – C-48 | Fase 2 |
| F-29 – F-31 | A-18 – A-22 | T-28 – T-33 | C-49 – C-52 | Fase 2 |
