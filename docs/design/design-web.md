# Design — Situs Publik & Member

> **Arah desain aktif (26 Desember 2026) · Editorial Studio × Scroll Storytelling**  
> Dokumen ini menjadi acuan tunggal untuk Web Komunitas (`/`), halaman publik (`/tentang`, `/acara`, `/galeri`, `/kolaborasi`, `/talent`), portal member (`/myprofile`), auth, form, dan checkout. Admin CMS tetap merujuk [design-admin.md](design-admin.md). Pratinjau interaktif acuan tersimpan di [preview-beranda-panggung-kreator.html](preview-beranda-panggung-kreator.html).

---

## 1. Prinsip & Karakter Visual

Panggung Kreator menyatukan **komunitas pengembangan diri di Bandung** (tiga pilar setara: *Public Speaking*, *Content Creation*, *Personal Branding*), **agenda workshop & webinar publik**, **direktori talent profesional**, serta **ekosistem gamifikasi menuju startup** (*6 Stage*, *Teleprompter*, *jejak kehadiran*) dalam satu bahasa visual:

| Area | Gaya | Ringkas |
|---|---|---|
| **Web Komunitas, Acara & Halaman Publik** | **Editorial Studio × Scroll Storytelling** | Kanvas putih bersih `#FFFFFF` + mist `#F5F5F7` + blok panggung hitam pekat `#0B0B0C` + aksen **Stage Gold `#E8C025`** (selaras warna kunci emas pada logo asli) & stabilo `#FFE78A`. Judul *two-tone* (`Bricolage Grotesque`) + isi (`Plus Jakarta Sans`), foto komunitas 100% berwarna natural, ilustrasi garis tangan asli terintegrasi langsung dengan foto nyata. |
| **Portal Member & Gamifikasi (`/myprofile`, Latihan)** | **Editorial Bento + Studio Dark Mode** | Memakai font, radius, dan token warna yang sama dengan situs publik; ruang latihan aktif (*Teleprompter* / mode *ON AIR*) memakai **Studio Dark Mode (`#0B0B0C`)** dengan indikator semantik Coral-Red (`#DC2626`). |
| **Direktori Talent (`/talent`)** | **Editorial Showcase** | Foto berwarna tajam (tanpa filter grayscale default), radius kartu terukur (`12–18px`), fokus pada pengalaman dan demo karya tanpa ornamen gamifikasi. |
| **Checkout (`/registration`)** | **Fokus Satu Tugas** | Tanpa navigasi utama yang memecah fokus, ringkasan harga selalu terlihat, status validasi eksplisit dalam Bahasa Indonesia. |

### Aturan Inti (Quality Locks)
1. **Tiga pilar setara:** *Public Speaking*, *Content Creation*, dan *Personal Branding* mendapat bobot visual setara. **Open Mic** adalah salah satu dari sembilan format praktik, bukan satu-satunya sorotan.
2. **Tanpa sidik jari template AI:** hindari latar krem/beige seragam, eyebrow `01 / 07` berulang di atas setiap judul, aksen serif italic pada satu kata di tiap heading, atau membungkus semua konten dengan kartu putih identik.
3. **Hierarki lewat skala & *two-tone*:** bedakan informasi primer dan sekunder melalui ukuran, berat tipografi, dan kontras dua nada tinta (`#0E0E10` vs `#767680`), bukan banyak warna dekoratif.
4. **Satu aksi utama per layar** dan **0 emoji pada antarmuka/navigasi**.
5. **Kejujuran data:** tidak ada statistik, testimoni, atau urgensi fiktif; kondisi kosong, gagal memuat, atau pendaftaran ditutup selalu ditampilkan apa adanya.

---

## 2. Token Desain

### 2.1 Palet Utama & Semantik

| Peran | Light Mode *(Default)* | Dark Mode *(Opsional & Studio)* | Penggunaan |
|---|---|---|---|
| `--pk-canvas` / Kanvas utama | `#FFFFFF` | `#0B0B0C` | Latar halaman utama |
| `--pk-surface` / Permukaan alternatif | `#F5F5F7` | `#131316` | Pita manifesto, agenda sorotan, alur bertumbuh, kartu sekunder |
| `--pk-well` / Area input | `#ECECEF` | `#1F1F23` | Input, well, bar kosong, sel heatmap kosong |
| `--pk-ink` / Tinta utama | `#0E0E10` | `#F4F4F5` | Judul utama, tombol primer, teks isi |
| `--pk-ink-2` / Tinta sekunder | `#52525B` | `#A1A1AA` | Paragraf pendukung, deskripsi |
| `--pk-ink-muted` / Tinta *two-tone* | `#767680` | `#8B8B96` | Paruh kedua judul *two-tone*, metadata |
| `--pk-border` / Garis rambut | `#E4E4E7` | `rgba(255, 255, 255, 0.12)` | Pemisah editorial `1px`, border kartu |
| `--pk-border-strong` / Garis tegas | `#18181B` | `#F4F4F5` | Border tombol outline, pemisah utama |
| `--pk-obsidian` / Blok panggung gelap | `#0B0B0C` | `#060607` | Blok Membership/Studio, Footer, bar WA eksklusif |
| `--community-gold` / **Aksen Brand** | `#E8C025` *(hover `#D4AE1B`)* | `#E8C025` *(hover `#F2CE46`)* | Aksen panggung: tombol prioritas di blok gelap, progress bar, garis aktif, FAB dark mode. **Teks di atas emas wajib gelap `#0E0E10`** (WCAG AA). |
| `--pk-gold-ink` / Teks aksen terang | `#7A5C00` *(tint `#FEF7D6`)* | `#F2CE46` *(tint `rgba(232,192,37,0.16)`)* | Nomor tahap, label sketsa di latar terang |
| `--pk-stabilo` / Sorotan stabilo | `#FFE78A` | `rgba(232, 192, 37, 0.34)` | Efek `.highlight-stabilo` pada kata kunci Hero |
| Semantik Terbuka / Lunas / Hadir | `#15803D` *(tint `#DCFCE7`)* | `#4ADE80` *(tint `rgba(21,128,61,0.25)`)* | Status pendaftaran dibuka, pembayaran lunas, heatmap hadir |
| Semantik Online / Info | `#1D4ED8` *(tint `#DBEAFE`)* | `#60A5FA` *(tint `rgba(29,78,216,0.25)`)* | Label Webinar Online, tahap gamifikasi |
| Semantik Live / ON AIR / Error | `#DC2626` | `#F87171` | Indikator **ON AIR** Teleprompter, error validasi |

### 2.2 Token Global (`app/globals.css`)

Token shadcn (OKLCH) tetap dipakai semua primitive `components/ui/` (lihat [globals.css](../../front/app/globals.css)) agar Admin CMS, modal, dan form tetap kompatibel.

### 2.3 Tipografi

| Peran | Font (`next/font/google`) | Variabel CSS | Spesifikasi |
|---|---|---|---|
| **Display & Heading** | **Bricolage Grotesque** *(500, 600, 700, 800)* | `--font-display` | Judul Hero (`clamp(2.2rem, 4.7vw, 4.35rem)`), H2 section (`clamp(1.9rem, 3.8vw, 3.35rem)`), *sentence case*, `letter-spacing: -0.038em` s.d. `-0.045em`, `line-height: 1.02–1.06`. Mendukung pola *two-tone* (`--pk-ink` + `--pk-ink-muted`). |
| **Body & UI** | **Plus Jakarta Sans** *(400, 500, 600, 700)* | `--font-sans` | Isi (`15–17px`, `line-height: 1.6–1.65`, lebar 50–70 karakter), navigasi, tombol, label. Aktifkan `font-variant-numeric: tabular-nums` pada jadwal, harga, dan angka progres. |
| **Timer & Data Teknis** | **IBM Plex Mono** *(400, 500, 600)* | `--font-mono` | Khusus timer Teleprompter, kode referral, username, dan angka teknis. Tidak dipakai untuk eyebrow berulang atau paragraf. |

### 2.4 Shape Lock (Skala Border Radius)

| Peran Komponen | Nilai |
|---|---|
| Tag status, sel heatmap, tautan nav hover | `8px` (`rounded-lg`) |
| Foto program 3×3, foto galeri, input form, kartu stage kecil | `12px` (`rounded-xl`) |
| Kartu agenda sekunder, kartu tahap alur, panel studio, bar WA | `18px` (`rounded-[18px]`) |
| Kartu sorotan webinar utama, modal desktop | `20px–22px` (`rounded-[22px]`) |
| Tombol aksi utama/sekunder, tombol lingkaran panah `→`, *inline pill*, **Theme FAB** | `9999px` (`rounded-full`) |

### 2.5 Warna Tier Member & My Profile

| Tier | Latar | Teks | Border |
|---|---|---|---|
| `priority` | `bg-red-500/10` | `text-red-600 dark:text-red-400` | `border-red-500/30` |
| `membership` / `regular` / `mvp` | `bg-sky-500/10` | `text-sky-600 dark:text-sky-400` | `border-sky-500/30` |
| `free` / `new_member` | `bg-neutral-100` | `text-neutral-600` | `border-neutral-300` |

My Profile (`/myprofile`) mempertahankan struktur bento `rounded-2xl` dengan penyelarasan bertahap ke palet utama di §2.1 (hijau hadir `#15803D`/`#22C55E`, emas tampil `#E8C025`).

---

## 3. Komponen

Path relatif terhadap `front/`. ID lama tetap dipertahankan; komponen baru berlanjut dari `C-53`.

### 3.1 Web Komunitas & Beranda

| ID | Komponen | File | Catatan |
|---|---|---|---|
| C-01 | Header | `components/community/Header.tsx` | Sticky header dengan backdrop blur; di `/` tersembunyi di puncak Hero dan meluncur turun setelah scroll melewati **50% tinggi Hero**; di rute anak selalu tampil. Logo kiri, 6 rute utama tengah, `Masuk` + `Gabung` kanan; mobile menampilkan `Acara` + `Menu`. |
| C-02 | Footer | `components/community/Footer.tsx` | Footer gelap `#0B0B0C`: banner ajakan **Kerja Sama** di atas, direktori 12 kolom (Identitas, Eksplorasi, Program & Ekosistem, Kontak Resmi + tombol *Salin email* dengan animasi centang SVG), baris tagline `#OneStageOneProgress` + legal, dan *oversized cropped wordmark* `PANGGUNG KREATOR`. |
| C-03 | Hero Kolase 3 Foto | `components/community/home/HeroIntroSection.tsx` | Judul *two-tone* `Bricolage Grotesque` + animasi stabilo `#FFE78A`, kolase 3 foto berwarna proporsional (*Content Creation*, *Komunitas & Networking*, *Public Speaking*) dengan *ambient idle motion* halus (berhenti saat hover), anotasi *"bukan cuma Open Mic"*, dan *live agenda dock* dengan equalizer 4-bar bila ada agenda aktif. Mobile: 1 foto utama + 2 foto sejajar di bawah. |
| C-04 | Tiga Pilar (Scroll Storytelling) | `components/community/home/PillarsSection.tsx` | Desktop: *sticky scroll runway* (`300vh`) dengan perpindahan vertikal halus untuk 3 *visual essay* (judul + narasi + chip praktik + **ilustrasi garis tangan asli** dari `public/assets/community/pillars/*.svg` + panah lengkung **`Praktik nyatanya`** yang tergambar otomatis menuju foto dokumentasi nyata). Mobile: ketiga pilar tampil lengkap berurutan ke bawah. |
| C-05 | Sembilan Format Program | `components/community/home/ActivitiesSection.tsx` | Grid **3×3 rapi dan seimbang** (2 kolom tablet, 1 kolom mobile), foto `16:10` berwarna penuh tanpa filter, menegaskan Open Mic sebagai salah satu dari sembilan program. |
| C-06 | Manifesto Pengenalan | `components/community/home/ManifestoSection.tsx` | *(ID baru C-54 di bawah)*; menggantikan `StatsBarSection` lama di beranda agar bebas angka statis tanpa sumber. |
| C-07 | Alur Bertumbuh (Scroll Storytelling) | `components/community/home/JourneyStorySection.tsx` | Desktop: *sticky scroll runway* (`360vh`) dengan rel timeline 4 titik + garis emas yang memanjang mengikuti scroll, 4 kartu tahapan berwarna (foto + chip milestone berurutan). Mobile: 4 kartu tampil utuh vertikal. |
| C-08 | Membership & Studio Gamifikasi | `components/community/home/MembershipStudioSection.tsx` | Blok gelap full-bleed `#0B0B0C`: daftar benefit bergaris rambut + CTA emas di kiri; **Pratinjau Portal Member** interaktif 3 tab di kanan (*Teleprompter `Tahan untuk ON AIR`*, *6 Stage*, *Jejak Hadir* berlabel contoh). |
| C-09 | Galeri Dokumentasi | `components/community/home/CommunitySections.tsx` | Kolase asimetris (`7+5 / 5+7`) dengan tinggi baris seragam (desktop) dan 1 kolom `220px` (mobile), foto 100% berwarna. |
| C-10 | Kutipan Filosofi (Scroll Storytelling) | `components/community/home/QuoteStorySection.tsx` | *(ID baru C-55)*; blok emas `#E8C025` dengan penyalaan kata demi kata, garis bawah & gelombang tinta yang tergambar mengikuti scroll. |
| C-11 | Kolaborasi Mitra | `components/community/home/CollaborationShowcase.tsx` | Ditampilkan sebelum footer bila tersedia data mitra terverifikasi; CTA kolaborasi utama juga terintegrasi di bagian atas Footer. |
| C-12 | Section Tentang | `components/tentang/*` | Hero, About, History, Timeline, Philosophy, Vision, Team |
| C-13 | Section Galeri | `components/galeri/*` | Hero, Filter (chip kategori), CTA |
| C-14 | Section Kolaborasi | `components/kolaborasi/*` | Hero, Overview, Audiens, PartnerType, Program, Why, CTA |

### 3.2 Talent & Member

| ID | Komponen | File | Catatan |
|---|---|---|---|
| C-15 | Kartu talent | `app/(community)/talent/page.tsx` | Kartu foto berwarna, nama, kota; pencarian & filter kota |
| C-16 | Profil talent | `app/(community)/talent/[username]/page.tsx` | Hero foto 3/4, kontak, sosial, pengalaman, portofolio dengan modal |
| C-17 | Kerangka My Profile | `app/myprofile/components/Profile{Layout,Navbar,Sidebar,TopHeader,Tabs}.tsx` | Sidebar profil + tab Dashboard, Absensi, Portofolio, Affiliate |
| C-18 | Statistik & kehadiran | `ProfileStatsCards`, `AttendanceStats`, `AttendanceTracker`, `AttendanceHistory` | Heatmap 16 sesi `grid-cols-8 sm:grid-cols-16`, sel `aspect-square rounded-md` |
| C-19 | Editor profil | `app/myprofile/edit/panels/*`, `components/member/*` | Panel bernomor; drawer portofolio & pengalaman; `ImageUploader` dengan kompresi |
| C-20 | Panel afiliasi | `app/myprofile/components/AffiliatePanel.tsx`, `GenerateAffiliateModal` | Kode + tombol salin, ledger, payout |

### 3.3 Auth, Form, Checkout, Absensi, Akademi & Primitive

| ID | Komponen | File | Catatan |
|---|---|---|---|
| C-21 | Layar auth | `app/(auth)/*`, `components/auth/*` | Split 12 kolom; tombol OAuth seragam |
| C-22 | Checkout | `app/(checkout)/registration/CheckoutClient.tsx` | Lihat §5.3 |
| C-23 | Absensi | `app/absensi/[eventId]/page.tsx` | Status besar (berhasil / sudah tercatat / gagal), satu tombol |
| C-24 | Field style-line | `components/ui/style-line/*`, `components/forms/OnboardingForm.tsx`, `app/(form)/form/*/sections/*` | Input bergaris bawah, form multi-bagian |
| C-25 | Nav & footer Akademi | `layout/nav-header.tsx`, `layout/footer-main.tsx` | Sembunyikan CTA bila `checkout_enabled` off |
| C-26 | Section Akademi | `layout/section-*.tsx` | Konten dari `landing_sections` |
| C-27 | Inline editor | `components/editor/{EditorContext,Edit,AdminEditBar}.tsx` | Hanya terlihat bagi admin login |
| C-28 | Button, Input, Badge | `components/ui/Button.tsx`, `Input.tsx`, `badge.tsx` | CVA primitive |
| C-29 | Modal & konfirmasi | `Modal.tsx`, `dialog.tsx`, `Modal-Confirmation.tsx`, `DeleteConfirmDialog.tsx` | Mobile: sheet penuh; desktop `rounded-[22px]` |
| C-30 | Umpan balik & loading | `sonner.tsx`, `skeleton.tsx`, `TopProgressBar.tsx`, `PageTransitionLoader.tsx`, `spinner.tsx` | Toast & skeleton per halaman |

### 3.4 Komponen Baru Beranda & Interaksi (`C-53`+)

| ID | Komponen | File | Catatan |
|---|---|---|---|
| C-53 | Theme FAB | `components/community/ThemeFab.tsx` | Tombol apung bulat di pojok kanan bawah (`right-5 bottom-5`) untuk berpindah terang/gelap menggunakan *circular radial reveal* (View Transitions API) + rotasi ikon Bulan ↔ Matahari. |
| C-54 | Manifesto Pengenalan | `components/community/home/ManifestoSection.tsx` | Pernyataan 3 baris dengan ruang napas luas, fokus bertahap saat scroll, dan *inline tilted pills* (menegaskan Open Mic bukan satu-satunya program). |
| C-55 | Kutipan Filosofi | `components/community/home/QuoteStorySection.tsx` | *Scroll storytelling* kata demi kata pada blok emas `#E8C025` dengan garis bawah & gelombang SVG tergambar mengikuti progres scroll. |
| C-56 | Agenda Workshop & WA Eksklusif | `components/community/home/AdaptiveAgendaSection.tsx` | Tanpa filter; sorotan editorial untuk workshop/webinar publik + daftar sekunder + **bar eksklusif Grup WhatsApp Anggota** untuk jadwal kegiatan rutin mingguan. |

---

## 4. Urutan Section Beranda (`/`)

| # | Section | Komponen | Tujuan & Alur Cerita |
|---|---|---|---|
| 1 | Hero Kolase 3 Foto | C-03 (`HeroIntroSection`) | Mengenalkan 3 pilar + stabilo + pintasan cepat ke workshop & 9 program |
| 2 | Manifesto Pengenalan | C-54 (`ManifestoSection`) | Menegaskan 3 pilar setara & 9 format praktik (bukan cuma Open Mic) |
| 3 | Agenda Workshop & Webinar | C-56 (`AdaptiveAgendaSection`) | Konversi cepat ke kelas/webinar terbuka + informasi jadwal mingguan eksklusif di Grup WA Anggota |
| 4 | Tiga Pilar Setara | C-04 (`PillarsSection`) | *Scroll storytelling* yang menyatukan teks, ilustrasi garis tangan asli, dan foto lapangan |
| 5 | Sembilan Format Latihan | C-05 (`ActivitiesSection`) | Grid 3×3 rapi menampilkan 9 dokumentasi program nyata |
| 6 | Alur Bertumbuh | C-07 (`JourneyStorySection`) | *Scroll storytelling* 4 tahap dari ikut acara hingga latihan 6 Stage & profil Talent |
| 7 | Membership & Studio Gamifikasi | C-08 (`MembershipStudioSection`) | Blok gelap panggung + pratinjau interaktif Teleprompter, 6 Stage, dan Jejak Hadir |
| 8 | Kutipan Filosofi | C-55 (`QuoteStorySection`) | *Scroll storytelling* *"Setiap panggung..."* menuju *1 Stage, 1 Progress* |
| 9 | Galeri Dokumentasi | C-09 (`CommunityGallery`) | Bukti visual suasana pertemuan di Bandung (tinggi baris sejajar) |
| 10 | Pertanyaan Umum (FAQ) | `JoinAndFaqSection` | Menjawab keraguan pemula + ilustrasi garis tangan tanpa kotak |
| 11 | Kolaborasi Mitra *(kondisional)* | C-11 (`CollaborationShowcase`) | Muncul hanya jika ada data mitra terverifikasi |
| 12 | Footer & Kerja Sama | C-02 (`Footer`) | Ajakan kerja sama, direktori 12 kolom, kontak resmi + salin email, wordmark raksasa |

---

## 5. Halaman Talent, My Profile, Checkout

### 5.1 Talent (`/talent`, `/talent/[username]`)
- Grid kartu foto berwarna `rounded-xl`, pencarian & filter kota.
- Profil: foto `aspect-[3/4]` min 320px di kiri (desktop), stack di mobile. Urutan: nama → `@username` + pekerjaan → bio → kontak → sosial → pengalaman → portofolio.
- Empty state: ikon `User` 64px + teks "Belum ada …".

### 5.2 My Profile (`/myprofile`)
- Desktop ≥1024px: sidebar profil kiri + konten bento kanan. Mobile: header "PORTAL MEMBER", foto full width, bento 1 kolom.
- Form edit: `<form noValidate>`, error tepat di bawah field (`text-red-600`), aksi kanan bawah.

### 5.3 Checkout (`/registration`)
- 4 tahap: Data diri → Paket & potongan (voucher/referral collapsible) → Pembayaran (QRIS + nominal final) → Selesai.
- Total harga selalu terlihat; tombol submit nonaktif saat memproses; error server dalam Bahasa Indonesia.

---

## 6. Motion & Aksesibilitas

| Efek | Spesifikasi | Perilaku `prefers-reduced-motion` |
|---|---|---|
| Reveal Sticky Header | Turun halus (`340ms`) setelah melewati 50% tinggi Hero di `/` | Muncul instan tanpa geser |
| Ambient Hero Collage | Gerak apung pelan out-of-phase (`6,8–8,4 dtk`, berhenti saat hover) + equalizer 4-bar | Statis di posisi akhir |
| Stabilo Hero | `background-size: 0% → 100%` (`780ms`, `cubic-bezier(0.22, 1, 0.36, 1)`) | Langsung tampil 100% |
| Scroll Storytelling (Pilar, Alur, Kutipan) | `requestAnimationFrame` + `position: sticky` di desktop (`>1024px`); otomatis vertikal utuh tanpa sticky di tablet/mobile (`≤1024px`) | Seluruh teks & garis langsung terlihat penuh |
| Theme FAB Reveal | View Transitions API `clip-path: circle(0 → maxRadius)` dari koordinat FAB (`540ms`) + rotasi ikon Bulan ↔ Matahari | Pergantian tema instan tanpa animasi |
| Hold-to-ON-AIR & Copy Checkmark | Tekan tahan `700ms` (atau `Enter`/`Space` untuk keyboard) + SVG `stroke-dashoffset` (`320ms`) | Status berubah langsung |

Seluruh kontrol interaktif wajib dapat dioperasikan dengan keyboard (`Tab`, `Enter`, `Space`, `Escape`), memiliki fokus terlihat (`outline: 2px solid #E8C025`), dan memenuhi kontras minimum WCAG AA.
