# Design — Situs Publik & Member

> **Standar Desain Aktif (26 Desember 2026) · Editorial Studio × Scroll Storytelling**
> Dokumen ini diselaraskan langsung dengan implementasi final Beranda (`/`) — baik desktop maupun mobile — dan menjadi **standar acuan tunggal** untuk redesign seluruh halaman non-admin (`/tentang`, `/acara`, `/galeri`, `/kolaborasi`, `/talent`, `/media-kit`, `/myprofile`, auth, form, dan checkout). Admin CMS tetap merujuk [design-admin.md](design-admin.md).

---

## 1. Prinsip, Karakter Visual & Aturan Copywriting

Panggung Kreator menyatukan **komunitas pengembangan diri di Bandung** (tiga pilar setara: *Public Speaking*, *Content Creation*, *Personal Branding*), **agenda workshop & webinar publik**, **direktori performer**, serta **ekosistem latihan terstruktur** (*6 Stage*, *Teleprompter*, *jejak kehadiran*) dalam satu bahasa visual:

| Area | Gaya | Ringkas |
|---|---|---|
| **Beranda & Halaman Publik** | **Editorial Studio × Scroll Storytelling** | Kanvas putih `#FFFFFF`, mist `#F5F5F7`, transisi hangat champagne `#F6F4EE → #ECE8DC`, blok panggung *charcoal-to-obsidian* `#1D1D22 → #0B0B0C`, dan aksen **Stage Gold `#E8C025`** & stabilo `#FFE78A`. Judul *two-tone* (`Bricolage Grotesque`) + isi (`Plus Jakarta Sans`), foto komunitas 100% berwarna natural, garis pemisah hairline internal yang bersih tanpa kotak luar berlebihan. |
| **Portal Member & Latihan (`/myprofile`)** | **Editorial Bento + Studio Dark Mode** | Memakai font, radius, dan token warna yang sama dengan situs publik; ruang latihan aktif (*Teleprompter* / mode *ON AIR*) memakai **Studio Dark Mode (`#0B0B0C`)** dengan indikator semantik Coral-Red (`#DC2626`). |
| **Direktori Performer (`/talent`)** | **Editorial Showcase** | Foto berwarna tajam (tanpa filter grayscale default), radius kartu terukur (`12–18px`), fokus pada pengalaman dan demo karya tanpa ornamen gamifikasi. |
| **Checkout (`/registration`)** | **Fokus Satu Tugas** | Tanpa navigasi utama yang memecah fokus, ringkasan harga selalu terlihat, status validasi eksplisit dalam Bahasa Indonesia. |

### Identitas tiap halaman

Sesuaikan komposisi hero, urutan cerita, dan interaksi dengan tujuan halaman. Beranda memberi acuan warna, tipografi, jarak, dan aksesibilitas. Halaman lain boleh memakai potret tunggal, judul editorial, atau narasi tanpa gambar. Pilih foto yang benar-benar menjelaskan isi. Untuk cerita sejarah tanpa foto arsip yang sesuai, utamakan teks. Utamakan dokumentasi asli milik komunitas dan potret yang disetujui pemiliknya. Hindari visual generatif untuk menggambarkan orang, kelas atau kemitraan. Jika tidak ada dokumentasi relevan, gunakan komposisi tipografi.

### Aturan Inti (Quality Locks)
1. **Tiga pilar setara & diksi inklusif:** *Public Speaking*, *Content Creation*, dan *Personal Branding* mendapat bobot visual setara. **Hindari kalimat yang merendahkan atau berpotensi provokatif** terhadap format/komunitas lain (seperti *"bukan cuma Open Mic"*). Posisikan *Open Mic* setara sebagai salah satu dari 9 format praktik, dan kontraskan praktik nyata dengan *Belajar Teori*.
2. **Terminologi resmi — gunakan `Performer`:** Pada seluruh copy antarmuka dan narasi editorial untuk anggota yang siap tampil, gunakan istilah **`Performer`** (bukan *"Talent"*). Rute URL `/talent` tetap dipertahankan demi kompatibilitas tautan.
3. **Tanpa sidik jari template AI & tanpa ornamen ganda:**
   - Hindari eyebrow `01 / 07` atau label kecil berulang di atas setiap section bila judul sudah cukup jelas.
   - Hindari *card-inside-card* (misalnya kotak putih kecil lagi di atas kanvas bertitik, atau membungkus logo mitra dalam kartu berlapis).
   - Hindari **CTA ganda** antar dua section berurutan: section *social proof* (logo mitra) berfokus murni pada kepercayaan, sedangkan tombol ajakan dikonsentrasikan pada satu section konversi di bawahnya.
4. **Progresi tonal yang mulus (Day-to-Evening Fade):** Transisi dari area terang menuju area gelap/footer dilakukan bertahap (Putih `#FFFFFF` → Champagne Hangat `#F6F4EE → #ECE8DC` → Charcoal `#1D1D22 → #121215` → Obsidian `#0B0B0C`) agar tidak terasa mendadak hitam.
5. **Satu aksi utama per layar**, **0 emoji pada antarmuka/navigasi**, dan **kejujuran data** (tanpa angka, testimoni, atau logo mitra fiktif; daftar mitra selalu bersumber langsung dari CMS `partners`).

---

## 2. Token Desain

### 2.1 Palet Utama, Gradasi & Semantik

| Peran | Light Mode *(Default)* | Dark Mode *(Opsional & Studio)* | Penggunaan |
|---|---|---|---|
| `--pk-canvas` / `--bg` | `#FFFFFF` | `#0B0B0C` | Latar halaman utama |
| `--pk-surface` / `--bg-alt` | `#F5F5F7` | `#131316` | Pita manifesto, agenda sorotan, pilar, alur bertumbuh |
| `--pk-well` | `#ECECEF` | `#1F1F23` | Input, well, bar kosong, sel heatmap kosong |
| `--pk-ink` / `--ink` | `#0E0E10` | `#F4F4F5` | Judul utama, tombol primer, teks isi |
| `--pk-ink-2` / `--ink-muted` | `#52525B` | `#A1A1AA` | Paragraf pendukung, deskripsi |
| `--pk-ink-muted` / `--ink-two-tone` | `#767680` | `#8B8B96` | Paruh kedua judul *two-tone*, metadata |
| `--pk-border` / `--line` | `#E4E4E7` | `rgba(255, 255, 255, 0.12)` | Garis pemisah editorial `1px`, sekat internal |
| `--pk-border-strong` / `--line-strong` | `#18181B` | `#F4F4F5` | Border tombol outline, pemisah tegas |
| `--pk-obsidian` / `--bg-dark` | `#0B0B0C` | `#060607` | Blok Membership/Studio, Footer seragam |
| **Gradasi Warm Champagne** | `#FFFFFF → #F6F4EE → #ECE8DC` | `#0B0B0C → #141418` | Section *social proof* logo mitra/brand sebelum area gelap |
| **Gradasi Charcoal-to-Obsidian** | `#1D1D22 → #121215 → #0B0B0C` | `#1D1D22 → #121215 → #0B0B0C` | Section ajakan Kolaborasi & Mitra (dengan hairline atas `rgba(232,192,37,0.22)`), menyatu mulus ke Footer `#0B0B0C` |
| `--community-gold` / `--gold` | `#E8C025` *(hover `#D4AE1B`)* | `#E8C025` *(hover `#F2CE46`)* | Aksen panggung: tombol prioritas di blok gelap, progress bar, garis aktif, blok kutipan filosofi. **Teks di atas emas wajib gelap `#0E0E10`** (WCAG AA). |
| `--pk-gold-ink` / `--gold-ink` | `#7A5C00` *(tint `#FEF7D6`)* | `#F2CE46` *(tint `rgba(232,192,37,0.16)`)* | Nomor pilar, aksen teks di latar terang |
| `--pk-stabilo` / `--stabilo` | `#FFE78A` | `rgba(232, 192, 37, 0.34)` | Efek stabilo pada kata kunci Hero |
| Semantik Terbuka / Lunas / Hadir | `#15803D` *(tint `#DCFCE7`)* | `#4ADE80` *(tint `rgba(21,128,61,0.25)`)* | Status pendaftaran dibuka, pembayaran lunas, heatmap hadir |
| Semantik Online / Info | `#1D4ED8` *(tint `#DBEAFE`)* | `#60A5FA` *(tint `rgba(29,78,216,0.25)`)* | Label Webinar Online, tahap latihan |
| Semantik Live / ON AIR / Error | `#DC2626` | `#F87171` | Indikator **ON AIR** Teleprompter, error validasi |

### 2.2 Token Global (`app/globals.css`)

Token shadcn (OKLCH) tetap dipakai semua primitive `components/ui/` (lihat [globals.css](../../front/app/globals.css)) agar Admin CMS, modal, dan form tetap kompatibel.

Gunakan `.pk-shell` pada pembungkus halaman yang mengikuti standar ini. Layout komunitas sudah memasangnya. Untuk portal, autentikasi dan checkout, pasang pada pembungkus masing-masing saat halaman tersebut didesain ulang. Pertahankan navigasi dan urutan tugas yang sesuai dengan konteks halaman.

- Ambil warna dari variabel `--pk-*` dan `--community-gold`. Nilai tema gelap mengikuti `.dark .pk-shell`.
- Sejajarkan header, isi dan footer memakai `max-width: var(--pk-max-width)`, `margin-inline: auto` dan `padding-inline: var(--pk-gutter)`. Lebar maksimum 80rem termasuk gutter. Pada ponsel, konten di layar 390px memiliki lebar 346px.
- Gunakan judul dua warna untuk teks besar. Pakai `--pk-ink-2` untuk paragraf dan keterangan kecil. Gunakan `--pk-gold-ink` untuk teks aksen di latar terang.

### 2.3 Tipografi

| Peran | Font (`next/font/google`) | Variabel CSS | Spesifikasi |
|---|---|---|---|
| **Hero H1 Beranda** | **Bricolage Grotesque** *(800)* | `--font-display` | **`UPPERCASE`**, `clamp(1.95rem, 3.35vw, 3.2rem)` (desktop) / `clamp(1.82rem, 7.6vw, 2.3rem)` (mobile), `line-height: 1.04` (desktop) / `1.15` (mobile), `letter-spacing: -0.025em` (desktop) / `0` (mobile), `word-spacing: 0.02–0.05em`. Didahului label konteks singkat uppercase (`Plus Jakarta Sans`, `11px`, `letter-spacing: 0.15em`). |
| **Heading Section (H2/H3)** | **Bricolage Grotesque** *(600, 700, 800)* | `--font-display` | *Sentence case*, H2 `clamp(1.9rem, 3.8vw, 3.35rem)`, `line-height: 1.06`, `letter-spacing: -0.038em`, mendukung pola *two-tone* (`--pk-ink` + `--pk-ink-muted`). |
| **Body & UI** | **Plus Jakarta Sans** *(400, 500, 600, 700; `display: "swap"`)* | `--font-jakarta` | Isi (`15–17px` desktop, `14–15px` mobile, `line-height: 1.62–1.68`, lebar `46–62ch`), navigasi, tombol, label. Aktifkan `font-variant-numeric: tabular-nums` pada jadwal, harga, dan angka progres. |
| **Timer & Data Teknis** | **IBM Plex Mono** *(400, 500, 600)* | `--font-ibm-mono` | Khusus timer Teleprompter, kode referral, username, dan angka teknis. Tidak dipakai untuk eyebrow berulang atau paragraf. |

### 2.4 Sistem Tombol & Shape Lock

| Peran Komponen | Bentuk & Aturan |
|---|---|
| **Semua Tombol CTA** (`.btn`, `.holdBtn`) | Selalu pill penuh `9999px` (`rounded-full`), tinggi minimal `44px` (`50px` di hero mobile). Tombol hero memakai label **`uppercase`**, `font-weight: 700`, `letter-spacing: 0.1–0.12em`, **tanpa lingkaran panah**; tombol CTA kolaborasi/footer boleh memakai ikon panah tipis atau lingkaran panah terpisah. |
| Tag status, sel heatmap, tautan nav hover | `8px` (`rounded-lg`) |
| Foto program 3×3, foto galeri, input form, kartu stage | `12px` (`rounded-xl`) |
| Kartu hero stacked mobile, kartu agenda sekunder, panel studio, bar WA | `16px–18px` (`rounded-[18px]`) |
| Kanvas alur bertumbuh, grid 4 jalur kolaborasi, kartu webinar utama, modal desktop | `20px–22px` (`rounded-[22px]`) |
| *Inline pill* manifesto, **Theme FAB** | `9999px` (`rounded-full`) |

### 2.5 Warna Tier Member & My Profile

| Tier | Latar | Teks | Border |
|---|---|---|---|
| `priority` | `bg-red-500/10` | `text-red-600 dark:text-red-400` | `border-red-500/30` |
| `membership` / `regular` / `mvp` | `bg-sky-500/10` | `text-sky-600 dark:text-sky-400` | `border-sky-500/30` |
| `free` / `new_member` | `bg-neutral-100` | `text-neutral-600` | `border-neutral-300` |

My Profile (`/myprofile`) mempertahankan struktur bento `rounded-2xl` dengan penyelarasan ke palet utama di §2.1 (hijau hadir `#15803D`/`#22C55E`, emas tampil `#E8C025`).

---

## 3. Standar Responsif & Mobile UX (Wajib untuk Semua Halaman Non-Admin)

Aturan berikut lahir dari penyempurnaan langsung di viewport `390×844` dan **wajib diterapkan konsisten** pada setiap halaman publik/member yang di-redesign:

1. **Breakpoint & Ruang Napas Teks (`≤ 720px`)**
   - Breakpoint standar: **Tablet `≤ 1024px`**, **Mobile `≤ 720px`**.
   - Container mobile memakai `padding-inline: 22px` (bukan `16px` sempit) agar teks tidak mepet tepi layar.
   - `line-height` judul uppercase mobile minimal `1.14–1.15` dengan `word-spacing: 0.04–0.05em`; paragraf mobile `line-height: 1.62–1.68` dengan jarak antar-blok `16–24px`.
   - Root container wajib memakai `overflow-x: clip` (bukan `overflow: hidden`) agar `position: sticky` tetap berfungsi tanpa menghasilkan horizontal scroll.

2. **Aturan Universal Tombol Mobile (`≤ 720px`)**
   - Apabila deretan tombol tidak cukup nyaman disajikan sejajar dalam satu baris `flex`, **seluruh tombol dalam grup wajib beralih menjadi susunan vertikal `width: 100%` (`display: flex; width: 100%; justify-content: center;`)** dengan tinggi minimal `44–50px`.
   - Berlaku seragam untuk **semua tombol aksi** (`.btn`, `.holdBtn`, tombol hero, agenda, membership, teleprompter `Tahan untuk ON AIR` & `Ulang`, kolaborasi, dan drawer). Dilarang mencampur tombol sempit dengan tombol lebar penuh dalam satu blok.

3. **Header & Animasi Drawer Mobile**
   - Logo header mobile tampil jelas (`h-[46px]`, `scale-[1.34]`), sisi kanan **hanya menampilkan tombol `Menu`** (tanpa tombol ekstra yang menyempitkan ruang).
   - Drawer menu seluler selalu ter-mount dengan transisi buka/tutup halus (`300ms cubic-bezier(0.22, 1, 0.36, 1)` pada `opacity`, `translateY`, `visibility`) disertai *staggered reveal* (`40ms` per tautan).

4. **Interaksi Kartu Bertumpuk (*Stacked Swipeable Deck*) untuk Visual Hero/Showcase Mobile**
   - Jika hero menggunakan kolase seperti Beranda, di mobile (`≤ 720px`) kolase multi-foto diubah menjadi **tumpukan kartu rapi** (`data-stack-pos="0|1|2"`) dengan 1 kartu penuh di depan dan kartu berikutnya mengintip bertingkat di kanan-bawah.
   - Mendukung **auto-slide** halus (`3,6 dtk`, jeda otomatis saat *drag* atau tab tidak aktif), gestur *pointer/touch swipe* dengan `touch-action: pan-y` agar tidak memblokir scroll halaman, serta indikator dot + panah `< >`.

5. **Section Penuh & Sticky Scroll Storytelling di Mobile**
   - Section pernyataan kunci (*Manifesto*, *Kutipan Filosofi*, *Footer*) memakai tinggi penuh satu layar (`min-height: 100svh`) dengan konten terpusat dan ukuran font proporsional agar tidak terlihat kopong maupun sesak.
   - **Tiga Pilar**, **Alur Bertumbuh** dan **Kutipan Filosofi** memakai `position: sticky; min-height: 100svh` di desktop, tablet dan ponsel. Sisakan ruang untuk tombol tema. Sesuaikan tinggi foto dengan sisa ruang setelah teks dan kontrol.
   - Gunakan [useStoryTabs](../../front/components/community/home/useStoryTabs.ts) untuk cerita bertahap. Ukur tinggi panel terpanjang. Saat panel melebihi layar atau pengguna memilih pengurangan gerak, hentikan penguncian gulir dan pertahankan tab manual. Hapus petunjuk gulir pada mode ini. Kutipan tampil lengkap pada tinggi layar ≤560px atau saat pengurangan gerak aktif.
   - Pilih tab dengan sentuhan, klik, panah kiri/kanan, Home atau End. Hubungkan tab dengan panel melalui `aria-controls` dan `aria-labelledby`. Fokus harus terlihat ketika berpindah tahap.
   - Setiap panggung sticky mobile wajib memberi `padding-top: 78px–80px` agar konten aman di bawah fixed header (`64px`), dan label tab/timeline memakai label ringkas atau *wrap* 2 baris tanpa pemotongan elipsis (`...`).

6. **Logo Mitra/Brand di Mobile**
   - Logo mitra ditampilkan dalam **warna asli tanpa kotak card dan tanpa efek hover**, dengan ukuran cukup besar (`height: 68px`, `max-width: 220px`) agar tetap terbaca tegas di layar HP.

7. **Pemeriksaan lintas ukuran**
   - Uji 320×568 dan 375×667 untuk teks panjang, 390×844 untuk komposisi utama, 844×390 untuk lanskap, 768×1024 untuk tablet, serta 1280×720 dan 1440×900 untuk desktop.
   - Periksa setiap panel, termasuk yang awalnya tersembunyi. Pastikan teks terakhir terbaca, tombol tema tidak menutupi aksi, dan konten tetap dapat dijangkau setelah rotasi layar.
   - Coba navigasi dengan keyboard dan sentuhan. Verifikasi menu, Escape, fokus kembali, tautan bagian, serta mode pengurangan gerak. Beri area sentuh minimal 44×44px pada kontrol foto meskipun titik indikatornya kecil.

---

## 4. Komponen

Path relatif terhadap `front/`. ID lama tetap dipertahankan; komponen baru berlanjut dari `C-53`.

### 4.1 Web Komunitas & Beranda

| ID | Komponen | File | Catatan Implementasi Final |
|---|---|---|---|
| C-01 | Header | `components/community/Header.tsx` | Fixed header `64px` dengan backdrop blur; di `/` muncul setelah scroll melewati **50% tinggi Hero**; di rute anak selalu tampil. Logo kiri (`h-[46px] sm:h-[48px]`), 4 rute utama tengah (`Komunitas`, `Acara`, `Performer`, `Kerja Sama`), `Masuk`/`Profil saya` + `Gabung` kanan. Mobile hanya menampilkan **`Menu`** dengan animasi buka/tutup drawer halus. |
| C-02 | Footer | `components/community/Footer.tsx` | **Section penuh `min-h-[100svh]`** berlatar seragam `#0B0B0C` dengan **sekat garis internal saja (tanpa border kotak luar & tanpa warna latar dalam berbeda)**. Baris 1: Logo besar (`h-14 sm:h-16`) + deskripsi dan ajakan kolaborasi + tombol emas `Hubungi kami →`. Baris 2: 3 kolom bersekat vertikal (`NAVIGASI` 2 kolom: Beranda, Tentang, Acara, Galeri, Kolaborasi, Performer, Registrasi, `EKOSISTEM`: Media Kit, Portal Member, Platform Akademi + `Kembali ke atas ↑`, `KONTAK & SOSIAL` + tombol salin email). Disusul wordmark lebar penuh **`ONE STAGE ONE PROGRESS`**, dan di paling bawah baris copyright + `Kebijakan Privasi` + `Syarat & Ketentuan` (kiri) serta **`Mari Bertumbuh Bersama. #OneStageOneProgress`** (kanan). |
| C-03 | Hero Intro | `components/community/home/HeroIntroSection.tsx` | Eyebrow `Komunitas Panggung Kreator - Bandung`, judul H1 `Bricolage Grotesque` **uppercase** + animasi *staggered rise* + stabilo `#FFE78A`. Desktop: grid 2 kolom (`1.24fr / 0.76fr`) sejajar `align-items: end` dengan 2 tombol pill uppercase sejajar 1 baris (**`Gabung Membership`** → `/registration` & **`Jelajahi program`** → `#program`, tanpa ikon panah) dan ruang napas atas lega (`padding-top: clamp(48px, 5.2vw, 76px)`). Tanpa anotasi *"bukan cuma Open Mic"*. |
| C-57 | Hero Photo Deck | `components/community/home/HeroPhotoDeck.tsx` | Desktop: kolase 3 foto berwarna melayang (*ambient idle motion*, berhenti saat hover) tanpa overlay WhatsApp fallback (hanya tampilkan *live dock* bila ada event publik aktif). Mobile (`≤ 720px`): **stacked swipeable card deck** dengan *auto-slide* 3,6 dtk, drag kiri/kanan, dot indikator, dan tombol `< >`. |
| C-54 | Manifesto Pengenalan | `components/community/home/ManifestoSection.tsx` | Section penuh `min-h-[100svh]` terpusat vertikal; 3 baris pernyataan berukuran besar (`clamp(1.85rem, 4.1vw, 3.45rem)` desktop, `clamp(1.68rem, 6.8vw, 2.15rem)` mobile) dengan *scroll-focus reveal* aktif di **desktop & mobile**, *inline tilted pills* dengan animasi *spring* (*Belajar Teori*, *Public Speaking*, *Content Creation*, *Personal Branding*, *9 format praktik* → siap jadi **performer**). |
| C-56 | Agenda Workshop & WA Eksklusif | `components/community/home/AdaptiveAgendaSection.tsx` | Tanpa filter; sorotan editorial untuk workshop/webinar publik + daftar sekunder + **bar eksklusif Grup WhatsApp Anggota** untuk jadwal kegiatan rutin mingguan. |
| C-04 | Tiga Pilar (Scroll Storytelling) | `components/community/home/PillarsSection.tsx` | *Sticky scroll runway* aktif di **desktop (`300vh`) & mobile (`290svh`)** dengan tab chapter `01–03` (tanpa elipsis) + progress bar emas. Setiap pilar menyatukan narasi, chip praktik, **ilustrasi garis tangan asli** (tanpa label *"Sketsa Adegan"*), dan foto dokumentasi nyata (tanpa badge panah *"Praktik nyatanya"*), dengan animasi *staggered* saat berganti pilar. |
| C-05 | Sembilan Format Program | `components/community/home/ActivitiesSection.tsx` | Grid **3×3 rapi dan seimbang** (2 kolom tablet, 1 kolom mobile), foto `16:10` berwarna penuh tanpa filter, memposisikan seluruh 9 format secara setara. |
| C-07 | Alur Bertumbuh (Scroll Storytelling) | `components/community/home/JourneyStorySection.tsx` | *Sticky scroll runway* aktif di **desktop (`340vh`) & mobile (`360svh`)** dengan rel timeline emas 4 titik + kanvas bertitik `.storyViewport`. Judul *"Setiap panggung adalah sebuah kemajuan."* tanpa eyebrow; 4 fase asli (`01 Datang & Bergabung`, `02 Berani Tampil`, `03 Evaluasi & Bertumbuh`, `04 Menjadi Performer`) menampilkan foto besar kiri dan angka/judul/deskripsi besar langsung di atas kanvas (tanpa kartu putih ganda & tanpa tag `Phase 01`). |
| C-08 | Membership & Studio Gamifikasi | `components/community/home/MembershipStudioSection.tsx` | Blok gelap full-bleed `#0B0B0C`: daftar benefit bergaris rambut + CTA emas di kiri; **Pratinjau Portal Member** interaktif 3 tab di kanan (*Teleprompter* bergerak halus **60fps** via `requestAnimationFrame`, *6 Stage*, *Jejak Hadir*). Di mobile, tombol `Tahan untuk ON AIR` & `Ulang` tampil full-width vertikal seragam. |
| C-09 | Galeri Dokumentasi | `components/community/home/CommunitySections.tsx` | Kolase asimetris (`7+5 / 5+7`) dengan tinggi baris seragam (desktop) dan 1 kolom `220px` (mobile), foto 100% berwarna. |
| C-55 | Kutipan Filosofi (Scroll Storytelling) | `components/community/home/QuoteStorySection.tsx` | Blok emas `#E8C025`, *sticky scroll runway* aktif di **desktop & mobile (`220svh`, `100svh` sticky)**. Invarian urutan ketat: seluruh 15 kata (termasuk *"diri sendiri.”"*) wajib menyala 100% lebih dulu (`0 → 0.70`), baru garis gelombang (`0.72 → 0.86`) tergambar dan diikuti **`#ONESTAGEONEPROGRESS`** berukuran besar (`clamp(1.15rem, 2.1vw, 1.75rem)`, tanpa teks `"1 STAGE, 1 PROGRESS"`). |
| C-58 | Daftar Mitra, Brand, & Kafe | `components/community/home/PartnerRosterSection.tsx` | Strip *social proof* berlatar gradasi hangat champagne (`#FFFFFF → #F6F4EE → #ECE8DC`), mengambil seluruh mitra aktif dari Supabase (`partners`). Menampilkan **logo warna asli langsung tanpa card dan tanpa efek hover** (`mix-blend-mode: multiply` di light mode), disertai petunjuk scroll lembut **`Ingin berkolaborasi bersama kami? ↓`** menuju `#kolaborasi-mitra`. |
| C-11 | Kolaborasi & Mitra | `components/community/home/CollaborationShowcase.tsx` | Selalu tampil tepat sebelum footer dengan gradasi *charcoal-to-obsidian* (`#1D1D22 → #121215 → #0B0B0C`) + garis atas emas tipis, tanpa eyebrow. Header 2 kolom + 2 CTA (**`Ajukan Kolaborasi`** → `/kolaborasi` & **`Media Kit`** → `/media-kit`), grid 4 jalur kemitraan (`01 Kafe & Venue`, `02 Kampus & Institusi`, `03 Brand & UMKM`, `04 Media & Event`), plus spotlight mitra dinamis bila tersedia di CMS. |
| C-12 | Section Tentang | `components/tentang/*` | Hero editorial dengan satu foto komunitas, tiga pilar, sejarah (`#cerita`), filosofi, visi dan misi, nilai, perjalanan (`#perjalanan`), pendiri dan tim (`#tim`), lalu ajakan bergabung (`#gabung`). Sejarah dan perjalanan memakai narasi tanpa foto. Semua tahap bisa dibaca dengan gulir biasa. |
| C-13 | Section Galeri | `components/galeri/*` | Hero, Filter (chip kategori), CTA *(target penyelarasan standar)* |
| C-14 | Section Kolaborasi | `components/kolaborasi/*`, `lib/partners/public-partners.ts` | Hero dengan foto dokumentasi Sharing Session, profil ekosistem dan audiens, program komunitas, empat jalur kemitraan (`#bentuk-kerja-sama`) dengan panel foto sticky yang berganti mengikuti guliran desktop serta indeks bab sticky, progres, dan foto yang bergerak ringan saat masuk layar di ponsel, manfaat kemitraan, logo mitra CMS, dan tautan WhatsApp tim di hero. |
| C-60 | Katalog acara | `app/(community)/acara/EventAgenda.tsx` | Satu kelas mendapat sorotan. Beberapa kelas tampil berurutan berdasarkan jadwal WIB. Tampilkan poster utuh jika tersedia atau gunakan tanggal sebagai elemen utama. Pisahkan arsip, jadwal kosong, gangguan pemuatan dan informasi latihan mingguan anggota. Hero tanpa jadwal memakai foto latihan presentasi asli dari `gallery-section/public-speaking-practice.jpg`. |

### 4.2 Performer, Member, Auth, Form, Checkout & Primitive

| ID | Komponen | File | Catatan |
|---|---|---|---|
| C-15 | Direktori & kartu performer | `app/(community)/talent/{page,DirectoryClient,PerformerCard,loading,error}.tsx` | Server page + proyeksi publik aman (`lib/performers/`); satu kolom pencarian (`?q=...`), grid potret 3:4 berwarna tanpa badge tier |
| C-16 | Profil & portofolio performer | `app/(community)/talent/[username]/{page,ProfileHeader,ExperienceList,PortfolioClient,not-found,loading}.tsx` | Satu DOM responsif; potret 3:4, identitas publik, CTA kontak tim `/kolaborasi`, tautan sosial tervalidasi, pengalaman, portofolio publik + modal pratinjau & pelacakan tayangan |
| C-17 | Kerangka My Profile | `app/myprofile/components/Profile{Layout,Navbar,Sidebar,TopHeader,Tabs}.tsx` | Sidebar profil + tab Dashboard, Absensi, Portofolio, Affiliate |
| C-18 | Statistik & kehadiran | `ProfileStatsCards`, `AttendanceStats`, `AttendanceTracker`, `AttendanceHistory` | Heatmap 16 sesi `grid-cols-8 sm:grid-cols-16`, sel `aspect-square rounded-md` |
| C-19 | Editor profil | `app/myprofile/edit/panels/*`, `components/member/*` | Panel bernomor; drawer portofolio & pengalaman; `ImageUploader` dengan kompresi |
| C-20 | Panel afiliasi | `app/myprofile/components/AffiliatePanel.tsx`, `GenerateAffiliateModal` | Kode + tombol salin, ledger, payout |
| C-21 | Layar auth | `app/(auth)/*`, `components/auth/*` | Split 12 kolom; tombol OAuth seragam |
| C-22 | Checkout membership | `app/(checkout)/registration/{page,CheckoutClient,OrderSummary,IdentityStep,PackageStep,PaymentStep,CompletionStep,useCheckoutOrder}.tsx` | Layout fokus `.pk-shell` dengan informasi personal dan pembayaran pada satu halaman (`checkout.module.css`), harga resmi server tanpa fallback nominal fiktif, validasi identitas, voucher/referral dengan latest-request guard, single-submit, QRIS/manual, polling & pemulihan pesanan (`pangkreas_checkout_order_id`) |
| C-23 | Absensi | `app/absensi/[eventId]/page.tsx` | Status besar (berhasil / sudah tercatat / gagal), satu tombol |
| C-24 | Field style-line | `components/ui/style-line/*`, `components/forms/OnboardingForm.tsx`, `app/(form)/form/*/sections/*` | Input bergaris bawah, form multi-bagian |
| C-25 | Nav & footer Akademi | `layout/nav-header.tsx`, `layout/footer-main.tsx` | Sembunyikan CTA bila `checkout_enabled` off |
| C-26 | Section Akademi | `layout/section-*.tsx` | Konten dari `landing_sections` |
| C-27 | Inline editor | `components/editor/{EditorContext,Edit,AdminEditBar}.tsx` | Hanya terlihat bagi admin login |
| C-28 | Button, Input, Badge | `components/ui/Button.tsx`, `Input.tsx`, `badge.tsx` | CVA primitive |
| C-29 | Modal & konfirmasi | `Modal.tsx`, `dialog.tsx`, `Modal-Confirmation.tsx`, `DeleteConfirmDialog.tsx` | Mobile: sheet penuh; desktop `rounded-[22px]` |
| C-30 | Umpan balik & loading | `sonner.tsx`, `skeleton.tsx`, `TopProgressBar.tsx`, `PageTransitionLoader.tsx`, `spinner.tsx` | Toast & skeleton per halaman |
| C-53 | Theme FAB | `components/community/ThemeFab.tsx` | Tombol apung bulat di pojok kanan bawah (`right-5 bottom-5`) untuk berpindah terang/gelap dengan *circular radial reveal* (View Transitions API) + rotasi ikon Bulan ↔ Matahari. |
| C-59 | Smooth Scroll Orchestrator | `components/ui/SmoothScroll.tsx` | Lenis + GSAP ScrollTrigger (desktop non-admin), serta animasi scroll halus untuk semua tautan anchor `#section` (offset tepat `64px` setinggi navbar tanpa tumpang tindih `scroll-mt-*`) dan tombol `#` (*Kembali ke atas*). |

---

## 5. Urutan Section & Alur Tonal Beranda (`/`)

| # | Section | Komponen | Latar / Tonal | Tujuan & Alur Cerita |
|---|---|---|---|---|
| 1 | Hero Intro & Photo Deck | C-03 + C-57 | Putih `#FFFFFF` | Mengenalkan 3 pilar + stabilo + CTA ke `/registration` & `#program` (kolase 3 foto desktop / stacked swipeable deck mobile) |
| 2 | Manifesto Pengenalan | C-54 | Mist `#F5F5F7` (`100svh`) | Pernyataan penuh satu layar: bukan cuma *Belajar Teori*, melatih 3 pilar lewat 9 format praktik hingga siap jadi **performer** |
| 3 | Agenda Workshop & Webinar | C-56 | Putih `#FFFFFF` | Konversi cepat ke kelas/webinar terbuka + informasi jadwal mingguan eksklusif di Grup WA Anggota |
| 4 | Tiga Pilar Setara | C-04 | Mist `#F5F5F7` (`sticky 100svh`) | *Scroll storytelling* desktop & mobile yang menyatukan teks, ilustrasi garis tangan asli, dan foto lapangan |
| 5 | Sembilan Format Latihan | C-05 | Putih `#FFFFFF` | Grid 3×3 rapi menampilkan 9 dokumentasi program nyata |
| 6 | Alur Bertumbuh | C-07 | Mist `#F5F5F7` (`sticky 100svh`) | *Scroll storytelling* desktop & mobile 4 fase asli (*Datang & Bergabung* → *Menjadi Performer*) |
| 7 | Membership & Studio | C-08 | Obsidian `#0B0B0C` | Blok panggung gelap + pratinjau interaktif Teleprompter 60fps, 6 Stage, dan Jejak Hadir |
| 8 | Galeri Dokumentasi | C-09 | Putih `#FFFFFF` | Bukti visual suasana pertemuan di Bandung (tinggi baris sejajar) |
| 9 | Pertanyaan Umum (FAQ) | `JoinAndFaqSection` | Putih `#FFFFFF` | Menjawab keraguan pemula + ilustrasi garis tangan tanpa kotak |
| 10 | Kutipan Filosofi | C-55 | Emas `#E8C025` (`sticky 100svh`) | *Scroll storytelling* kata demi kata *"Setiap panggung..."* menuju `#ONESTAGEONEPROGRESS` tepat sebelum penutup kemitraan |
| 11 | Daftar Mitra, Brand, & Kafe | C-58 | Gradasi Champagne (`#FFF → #ECE8DC`) | *Social proof* bersih berlogo warna asli dari CMS + petunjuk gulir ke bawah menuju kolaborasi |
| 12 | Kolaborasi & Mitra | C-11 | Gradasi Charcoal (`#1D1D22 → #0B0B0C`) | Satu titik konversi kemitraan (`Ajukan Kolaborasi` & `Media Kit`) + 4 jalur kerja sama |
| 13 | Footer Penuh | C-02 | Obsidian `#0B0B0C` (`100svh`) | Grid internal bersekat tanpa kotak luar, navigasi halaman, kontak resmi, wordmark `ONE STAGE ONE PROGRESS`, legal & tagline di paling bawah |

---

## 6. Halaman Performer (`/talent`), My Profile, Checkout

### 6.1 Direktori Performer (`/talent`, `/talent/[username]`)
- Direktori server (`lib/performers/queries.ts`) dengan proyeksi publik eksplisit tanpa data sensitif (email, WA, `full_name`, alamat, saldo, tier). Grid kartu potret `3:4` berwarna (`radius 14px`), inisial saat foto tidak tersedia, satu kolom pencarian di tengah untuk nama, @username, kota, profesi dan bidang (`?q=...`), serta maksimal 2 label minat + `+N`.
- Profil memakai satu struktur DOM untuk desktop dan mobile: potret `3:4` di kiri (`320–420px` di desktop, penuh di mobile tanpa overflow). Urutan: kembali ke daftar → potret → nama panggung / `@username` → profesi & kota → bidang → bio → satu blok kontak via tim (`/kolaborasi`) → tautan publik tervalidasi → pengalaman (`Sekarang` jika aktif) → portofolio & pencapaian publik dengan modal pratinjau foto dan `POST /api/portfolio/{id}/view` pada tautan karya.
- Saat direktori kosong, tampilkan satu pesan dengan tautan ke tim. Jika pencarian tidak cocok, sediakan “Tampilkan semua Performer”. Jika pemuatan gagal, sediakan “Coba lagi”.

### 6.2 My Profile (`/myprofile`)
- Desktop `≥ 1024px`: sidebar profil kiri + konten bento kanan. Mobile: header `"PORTAL MEMBER"`, foto full width, bento 1 kolom, semua tombol aksi full-width.
- Form edit: `<form noValidate>`, error tepat di bawah field (`text-red-600`), aksi kanan bawah.

### 6.3 Checkout (`/registration`)
- Layout fokus `.pk-shell` tanpa navbar dan footer komunitas. Informasi personal di kiri, panel pembayaran tetap terlihat saat menggulir di desktop. Pada ponsel, panel pembayaran mengikuti data diri. Di panel pembayaran, voucher dan referral berada setelah total resmi, di atas satu tombol daftar dan bayar. Kolom kode tetap terbuka setelah dipilih. QRIS dan status pesanan tampil setelah pendaftaran dikirim.
- Harga, diskon voucher, dan biaya layanan bersumber 100% dari server (`getCheckoutPricingAction`) tanpa nominal cadangan fiktif; submit terjaga (single-submit guard), QRIS 220px hitam-di-atas-putih + retry invoice pada order sama + cabang manual aman, polling 5d/15d, serta pemulihan pesanan memakai kunci `pangkreas_checkout_order_id` saja.

---

## 7. Motion, Scroll & Aksesibilitas

| Efek | Spesifikasi | Perilaku `prefers-reduced-motion` |
|---|---|---|
| Reveal Sticky Header & Mobile Drawer | Header turun halus (`300ms`) setelah 50% Hero; mobile drawer *fade + slide* (`300ms`) dengan *staggered links* (`40ms`) | Muncul/tutup instan tanpa geser |
| Smooth Anchor & Back-to-Top Scroll | Lenis `scrollTo(top)` di desktop & `window.scrollTo({ behavior: "smooth" })` di touch; offset tepat `64px` (tinggi navbar) untuk `#section` dan `0` untuk `#` | Lompat instan (`behavior: "auto"`) |
| Hero Entrance, Stabilo & Stacked Deck | *Staggered rise* eyebrow + H1 (`40–200ms`), stabilo `0% → 100%` (`760ms`), desktop *ambient float* (`6,8–8,4 dtk`); mobile *stacked deck* auto-slide `3,6 dtk` + swipe `touch-action: pan-y` | Langsung tampil statis 100%, auto-slide nonaktif |
| Scroll Storytelling (Manifesto, Pilar, Alur, Kutipan) | `requestAnimationFrame` + `position: sticky; min-height: 100svh;` aktif di **desktop maupun mobile**; pada Kutipan, garis gelombang & `#ONESTAGEONEPROGRESS` dikunci hanya muncul setelah semua 15 kata menyala | Manifesto dan kutipan tampil penuh. Pilar dan Alur memakai tab manual. |
| Teleprompter 60fps & Hold-to-ON-AIR | Tekan tahan `700ms` (atau `Enter`/`Space`), gulir teks mengikuti tinggi naskah selama 60 detik via `requestAnimationFrame` (`translate3d`), reset halus `420ms` | Naskah lengkap tampil statis dan timer tetap berjalan |
| Theme FAB Reveal & Copy Checkmark | View Transitions API `clip-path: circle(0 → maxRadius)` (`540ms`) + SVG `stroke-dashoffset` (`320ms`) | Pergantian tema/status instan |

Seluruh kontrol interaktif wajib dapat dioperasikan dengan keyboard (`Tab`, `Enter`, `Space`, `Escape`), memiliki fokus terlihat (`outline: 2px solid #E8C025`), dan memenuhi kontras minimum WCAG AA.

---

## 8. Checklist Penerapan Standar untuk Redesign Halaman Lain (Non-Admin)

Saat melakukan redesign halaman `/tentang`, `/acara`, `/galeri`, `/kolaborasi`, `/talent`, `/media-kit`, `/myprofile`, `/login`, atau `/registration`, pastikan seluruh butir berikut terpenuhi:

- [ ] **Tipografi & Hierarki:** Hero H1 memakai `Bricolage Grotesque` (uppercase untuk hero utama halaman landing, atau *two-tone* editorial untuk halaman konten), body memakai `Plus Jakarta Sans`, tanpa eyebrow berulang yang tidak perlu.
- [ ] **Palet & Ritme Tonal:** Memakai token `--pk-*` / `--community-gold`, foto 100% berwarna natural, tidak ada benturan latar terang → hitam mendadak tanpa transisi tonal atau pemisah yang terencana.
- [ ] **Konsistensi Tombol & Shape:** Semua tombol CTA berbentuk pill `rounded-full`, di mobile (`≤ 720px`) seluruh grup tombol otomatis `width: 100%` tersusun vertikal seragam.
- [ ] **Mobile UX & Spacing:** `padding-inline: 22px`, `line-height` lega, `overflow-x: clip`, bebas horizontal overflow di `390×844`, dan section storytelling/showcase memanfaatkan interaksi sentuh atau *sticky scroll* yang terasa hidup.
- [ ] **Copywriting & Kejujuran Data:** Gunakan **`Performer`** (bukan *Talent*), tanpa diksi merendahkan format lain, tanpa angka/mitra fiktif, dan 0 emoji di UI/navigasi.
- [ ] **Verifikasi Browser:** Selalu cek desktop (`1440×900`) dan mobile (`390×844`), light & dark mode, serta `0` console error sebelum dianggap selesai.
