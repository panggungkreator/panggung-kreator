# Design — Situs Publik & Member

Berlaku untuk Web Komunitas, landing Akademi, Talent, My Profile, auth, form, dan checkout. Admin CMS ada di [design-admin.md](design-admin.md). Sumber lama: `_archive/design/design-system.md`, `web-komunitas.md`, `myprofile.md`.

---

## 1. Karakter Visual

| Area | Gaya | Ringkas |
|---|---|---|
| Web Komunitas, Talent, auth, form | **Stark Monochrome Editorial Grid** | Hitam-putih, grid dengan border 1px tegas, `rounded-none`, tanpa shadow & gradien, headline sans raksasa + aksen serif italic |
| Landing Akademi | Editorial monokrom + **satu warna aksi** | Sama dengan komunitas, CTA crimson `#bc151b` |
| My Profile | **Monochrome Matte Bento** | Kanvas abu terang, kartu bento `rounded-2xl`, aksen pastel matte, label monospace |
| Checkout | Editorial, fokus satu tugas | Tanpa navigasi utama, ringkasan harga selalu terlihat |

Aturan umum: hierarki dicapai lewat ukuran & berat tipografi, bukan warna. Satu aksi utama per layar.

---

## 2. Token

### 2.1 Token global (`app/globals.css`)

Token shadcn (OKLCH) dipakai semua primitive `components/ui/`:

| Token | Light | Dark |
|---|---|---|
| `--background` / `--foreground` | `oklch(1 0 0)` / `oklch(0.145 0 0)` | `oklch(0.145 0 0)` / `oklch(0.985 0 0)` |
| `--primary` / `--primary-foreground` | `oklch(0.205 0 0)` / `oklch(0.985 0 0)` | `oklch(0.922 0 0)` / `oklch(0.205 0 0)` |
| `--muted` / `--muted-foreground` | `oklch(0.97 0 0)` / `oklch(0.556 0 0)` | `oklch(0.269 0 0)` / `oklch(0.708 0 0)` |
| `--destructive` | `oklch(0.577 0.245 27.325)` | `oklch(0.704 0.191 22.216)` |
| `--border`, `--input` | `oklch(0.922 0 0)` | `oklch(1 0 0 / 10–15%)` |
| `--radius` | `0.625rem` | — |

Font (`@theme inline`): `--font-sans` Plus Jakarta Sans → Inter → system, `--font-title` Inter, `--font-serif` Playfair Display, `--font-mono` ui-monospace.

### 2.2 Warna editorial (literal, situs publik)

| Nama | Nilai | Peran |
|---|---|---|
| Stark Black | `#2c2c2c` | Teks utama, tombol utama, border grid |
| Pure White | `#FFFFFF` | Latar light, teks di atas hitam |
| Muted Charcoal | `#666666` | Metadata, ikon sekunder |
| Off-White | `#FAF9F6` | Latar halaman talent (light) |
| Near-Black | `#0A0A0A` | Latar talent & auth (dark) |
| Stabilo | `#ffe78a` (light) / `#0762bd` (dark) | `.highlight-stabilo` pada kata kunci |
| Crimson | `#bc151b` | CTA Akademi saja |
| Teks redup | `#2c2c2c` @ 70% | Paragraf |
| Garis ornamen | `#2c2c2c` @ 5–20% | Divider sekunder |

### 2.3 Warna My Profile

| Token | Light | Dark | Peran |
|---|---|---|---|
| Kanvas | `#F6F5FA` | `#0E1210` | Latar halaman |
| Kartu | `#FFFFFF` | `#151B18` | Bento |
| Teks utama | `#212121` | `#F4F4F4` | Nama, heading |
| Teks sekunder | `neutral-500` | `neutral-400` | Username, meta |
| Honeydew | `#CFDECA` | `#253822` | Metrik utama, tombol salin |
| Vanilla | `#EFF0A3` | `#38371F` | Heatmap terisi, titik timeline, badge monetisasi |
| Soft Slate | `#D8DFE9` | `#D8DFE9` @ 10% | Kartu diagnostik |
| Divider | `#212121` @ 10% | `white` @ 10% | Border kartu |

### 2.4 Warna tier member

| Tier | Latar | Teks | Border |
|---|---|---|---|
| `priority` | `bg-red-500/10` | `text-red-600 dark:text-red-400` | `border-red-500/30` |
| `membership` / `regular` / `mvp` | `bg-sky-500/10` | `text-sky-600 dark:text-sky-400` | `border-sky-500/30` |
| `free` / `new_member` | `bg-neutral-100` | `text-neutral-600` | `border-neutral-300` |

### 2.5 Tipografi

| Elemen | Class |
|---|---|
| Headline raksasa | `text-[clamp(2.25rem,6vw,5.5rem)] font-black uppercase leading-[0.85] tracking-tighter` |
| Aksen serif dalam headline | `font-serif italic font-normal lowercase text-neutral-500` |
| H2 section | `text-2xl md:text-3xl font-bold` |
| Label section | `text-[9px]`–`text-xs font-bold uppercase tracking-[0.25em]`, dibungkus `[ LABEL ]` |
| Body | `text-xs`–`text-sm font-medium leading-relaxed` |
| Mono (username, kode, meta) | `font-mono text-[10px]–text-[11px] tracking-widest` |

### 2.6 Radius & spasi

| Konteks | Nilai |
|---|---|
| Web Komunitas, Talent, auth, form publik | `rounded-none` tanpa kecuali |
| My Profile kartu | `rounded-2xl`; form edit `rounded-3xl` (desktop), `rounded-none` (mobile) |
| Pill/avatar | `rounded-full` |
| Kontainer | `max-w-7xl mx-auto px-6`; konten dalam `max-w-5xl` |
| Section vertikal | `py-16 md:py-24` |

---

## 3. Komponen

Path relatif terhadap `front/`. ID tetap; komponen baru ditambah di akhir rentang web (setelah C-30 pakai C-53 dst.).

### 3.1 Web Komunitas

| ID | Komponen | File | Catatan |
|---|---|---|---|
| C-01 | Header | `components/community/Header.tsx` | Sticky, logo kiri, nav uppercase tracking lebar, menu fullscreen di mobile |
| C-02 | Footer | `components/community/Footer.tsx` | Grid border, nav & sosial |
| C-03 | Hero | `components/community/HeroSection.tsx` | "VERSI TERBAIK DIRIMU", text reveal per karakter |
| C-04 | Pilar | `PillarsSection.tsx` | Grid 4 kolom → stack di mobile |
| C-05 | Program | `ProgramsSection.tsx` | Kartu program dengan border |
| C-06 | Stats bar | `StatsBarSection.tsx` | Counter-up |
| C-07 | Journey | `JourneySection.tsx` | Grid 4 langkah |
| C-08 | Membership | `MembershipSection.tsx` | Kartu paket dari `packages`, CTA ke `/registration` |
| C-09 | Galeri ringkas | `GallerySection.tsx` | Grid 2×2 → 1 kolom |
| C-10 | Values | `ValuesSection.tsx` | — |
| C-11 | Kolaborasi | `CollaborationsSection.tsx` + `CollaborationsClient.tsx` | Logo partner (`partners`). `MarqueeSection` & `ClosingCTA` ada tetapi tidak dipakai |
| C-12 | Section Tentang | `components/tentang/*` | Hero, About, History, Timeline, Philosophy, Vision, Team |
| C-13 | Section Galeri | `components/galeri/*` | Hero, Filter (chip kategori), CTA |
| C-14 | Section Kolaborasi | `components/kolaborasi/*` | Hero, Overview, Audiens, PartnerType, Program, Why, CTA |

### 3.2 Talent & Member

| ID | Komponen | File | Catatan |
|---|---|---|---|
| C-15 | Kartu talent | `app/(community)/talent/page.tsx` | Foto grayscale → warna saat hover, nama, kota mono. Pencarian + `SelectLine` kota |
| C-16 | Profil talent | `app/(community)/talent/[username]/page.tsx` | Hero foto 3/4, kontak, sosial, pengalaman, portofolio (video/gambar/teks) dengan modal |
| C-17 | Kerangka My Profile | `app/myprofile/components/Profile{Layout,Navbar,Sidebar,TopHeader,Tabs}.tsx` | Sidebar foto `rounded-none` 80px; tab: Dashboard, Absensi, Portofolio, Affiliate |
| C-18 | Statistik & kehadiran | `ProfileStatsCards`, `AttendanceStats`, `AttendanceTracker`, `AttendanceHistory` | Heatmap 16 sesi `grid-cols-8 sm:grid-cols-16`, sel `aspect-square rounded-md`, terisi Vanilla |
| C-19 | Editor profil | `app/myprofile/edit/panels/*`, `components/member/*` | Panel bernomor; drawer portofolio & pengalaman; `ImageUploader` dengan kompresi |
| C-20 | Panel afiliasi | `app/myprofile/components/AffiliatePanel.tsx`, `GenerateAffiliateModal` | Kode + tombol salin (Honeydew), ledger, payout |

### 3.3 Auth, Form, Checkout, Absensi

| ID | Komponen | File | Catatan |
|---|---|---|---|
| C-21 | Layar auth | `app/(auth)/*`, `components/auth/*` | Split 12 kolom: ilustrasi grayscale kiri, form kanan; tombol OAuth seragam |
| C-22 | Checkout | `app/(checkout)/registration/CheckoutClient.tsx` | Lihat §5 |
| C-23 | Absensi | `app/absensi/[eventId]/page.tsx` | Status besar (berhasil / sudah tercatat / gagal), satu tombol |
| C-24 | Field style-line | `components/ui/style-line/*`, `components/forms/OnboardingForm.tsx`, `app/(form)/form/*/sections/*` | Input bergaris bawah tanpa kotak, label mono kecil; form multi-bagian |

### 3.4 Landing Akademi

| ID | Komponen | File | Catatan |
|---|---|---|---|
| C-25 | Nav & footer Akademi | `layout/nav-header.tsx`, `layout/footer-main.tsx` | CTA crimson; sembunyikan CTA bila `checkout_enabled` off |
| C-26 | Section Akademi | `layout/section-*.tsx` | Urutan di §4.2; konten dari `landing_sections` |
| C-27 | Inline editor | `components/editor/{EditorContext,Edit,AdminEditBar}.tsx` | Hanya terlihat bagi admin login |

### 3.5 Primitive bersama

| ID | Komponen | File | Catatan |
|---|---|---|---|
| C-28 | Button, Input, Badge | `components/ui/Button.tsx`, `Input.tsx`, `badge.tsx` | CVA. Button: `default`, `outline`, `secondary`, `ghost`, `destructive`, `link`; size `xs`–`lg`, `icon*`. Di situs publik timpa ke `rounded-none` |
| C-29 | Modal & konfirmasi | `Modal.tsx`, `dialog.tsx`, `Modal-Confirmation.tsx`, `DeleteConfirmDialog.tsx` | Mobile: `rounded-none border-0`; desktop `rounded-[24px]` |
| C-30 | Umpan balik & loading | `sonner.tsx`, `skeleton.tsx`, `TopProgressBar.tsx`, `PageTransitionLoader.tsx`, `spinner.tsx` | Toast posisi sesuai layout; skeleton per halaman via `loading.tsx` |

---

## 4. Urutan Section

### 4.1 Landing Komunitas (`/`)

| # | Section | Komponen |
|---|---|---|
| 1 | Hero | C-03 |
| 2 | Pilar | C-04 |
| 3 | Program | C-05 |
| 4 | Stats | C-06 |
| 5 | Journey | C-07 |
| 6 | Membership | C-08 |
| 7 | Galeri | C-09 |
| 8 | Values | C-10 |
| 9 | Kolaborasi | C-11 |

### 4.2 Landing Akademi (`/akademi`)

Hero → Pain Points → Turning Point → Origin Story → Performer Vision → Curriculum → Pricing → Why Us → Transformation → Closing CTA → FAQ → Footer. Semua section bisa disembunyikan / diurutkan ulang dari `/admin/cms-akademi`.

### 4.3 Halaman lain

| Halaman | Urutan |
|---|---|
| `/tentang` | Hero → About → History → Timeline → Philosophy → Vision → Team → CTA |
| `/galeri` | Hero → Filter + grid album → CTA |
| `/kolaborasi` | Hero → Overview → Audiens → Tipe Partner → Program → Why → CTA |

---

## 5. Halaman Talent, My Profile, Checkout

### 5.1 Talent (`/talent`, `/talent/[username]`)

- Latar `#FAF9F6` / `#0A0A0A`, grid kartu berborder, `rounded-none`.
- Profil: foto `aspect-[3/4]` min 320px di kiri (desktop), stack di mobile. Urutan: nama → `@username` + pekerjaan → bio → kontak → sosial → pengalaman → portofolio.
- Empty state: ikon `User` 64px + teks "Belum ada …".

### 5.2 My Profile

- Desktop ≥1024px: sidebar profil kiri + konten bento kanan. Mobile: header "PORTAL MEMBER", foto full width, bento 1 kolom.
- Connected dot list (timeline): garis `left-[7px] w-[2px]`, titik dengan `ring-4 ring-white dark:ring-[#151B18]`.
- Form edit: header (tombol back bulat `w-9 h-9`, eyebrow `[ EDIT PROFIL ]`, judul `text-2xl font-bold`), seksi bernomor (`w-6 h-6 rounded-lg`), field `h-10 px-3.5 rounded-xl bg-bg-well/50 text-xs`, error tepat di bawah field (`text-red-600`), `<form noValidate>`, aksi kanan bawah (Batal `bg-bg-well`, Simpan `bg-zinc-900 dark:bg-yellow-100`).

### 5.3 Checkout (`/registration`)

| Tahap | Isi |
|---|---|
| 1. Data diri | Nama, nama panggung, email, WhatsApp; validasi unik saat submit |
| 2. Paket & potongan | Ringkasan paket + modal benefit; input voucher & referral dapat dibuka (collapsible), feedback sukses/gagal inline |
| 3. Pembayaran | QRIS + nominal final (termasuk kode unik ditandai hijau), tombol konfirmasi WhatsApp. State disimpan di `localStorage` 3 jam |
| 4. Selesai | Pesan menunggu verifikasi admin + instruksi email |

Aturan: total harga selalu terlihat; tombol submit nonaktif saat memproses; error server ditampilkan di atas tombol dalam Bahasa Indonesia.

---

## 6. Motion

Implementasi: `components/community/useScrollAnimations.ts`, `hooks/useScrollAnimation.ts`, `components/ui/SmoothScroll.tsx` (Lenis + GSAP ScrollTrigger).

| Efek | Spesifikasi |
|---|---|
| Text reveal | Karakter dalam `overflow-hidden`, `translateY(110%) → 0`, stagger 0,02 dtk |
| Parallax gambar | Tinggi 120%, `yPercent -15 → 15`, `scrub: true` |
| Fade up | `opacity 0, y 40 → 1, 0` saat 85% viewport, `power3.out` |
| Counter-up | 0 → target dalam 2 dtk, `power2.out`, sekali saat terlihat |
| Marquee | CSS `marquee-loop` `translateX(0 → -33.33%)` |

Wajib hormati `prefers-reduced-motion`: matikan reveal, parallax, dan smooth scroll. **Belum diterapkan** di kode saat ini — tercatat sebagai risiko R-6 di [IMPLEMENTATION-PLAN.md](../plan/IMPLEMENTATION-PLAN.md). My Profile, form, dan checkout tidak memakai animasi scroll.
