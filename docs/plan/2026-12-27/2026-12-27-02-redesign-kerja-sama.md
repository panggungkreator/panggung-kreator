# Rencana implementasi redesign Kerja Sama

> **Untuk AI pelaksana.** Gunakan superpowers:executing-plans atau superpowers:subagent-driven-development bila tersedia. Kerjakan satu paket per iterasi. Centang setiap langkah hanya setelah ada bukti. Dokumen ini mandiri, baca sumber yang ditautkan sebelum mengubah kode.

| Metadata | Keterangan |
|---|---|
| Tanggal | 27 Desember 2026 |
| Urutan | 02 dari 03 · KS-01 sampai KS-05 |
| Lingkup | /kolaborasi dan kompatibilitas /media-kit · F-08 · C-14, C-58 |
| Prasyarat | Verifikasi kontak, tujuan Media Kit dan data partners. Dapat dikerjakan mandiri. Nomor 01 mendahului untuk menyamakan istilah Performer. |
| Status | Diimplementasikan lokal · 5/5 paket (kendala lint pra-existing & batas emulasi webview tercatat) |
| Navigasi | [Plan umum](../IMPLEMENTATION-PLAN.md) · Sebelumnya [Performer dan detail Performer](2026-12-27-01-redesign-performer-dan-detail.md) · Selanjutnya [Registration membership](2026-12-27-03-redesign-registration.md) |

**Tujuan.** Calon mitra dapat memilih bentuk kerja sama, melihat bukti kegiatan dan menemukan satu jalur kontak yang jelas.

**Arsitektur.** Halaman server merender naskah dan mitra aktif. Gunakan tautan bagian dan HTML semantik untuk interaksi. Pertahankan shell komunitas.

**Stack.** Next.js 16 App Router, React 19, TypeScript strict, CSS Modules, Tailwind, Supabase dan Vitest yang sudah ada. Semua path kode relatif terhadap [front/](../../../front/). Jalankan perintah dari folder tersebut.

**Acuan.** [design-web.md](../../design/design-web.md) §1–3 dan §6–8, [PRD](../../product/PRD.md), [AGENTS](../../engineering/AGENTS.md), [panduan pengujian](../../testing/TESTING-GUIDE.md) §3. Periksa ulang implementasi aktual bila sumber berbeda. Keputusan desain di bawah adalah usulan yang bisa diuji, bukan klaim fitur sudah tersedia.

## Batas bersama dan cara kerja

- Gunakan token di `app/globals.css` pada `.pk-shell`. Lebar maksimal 80rem termasuk `--pk-gutter`. Tablet ≤1024px, mobile ≤720px dengan gutter 22px. Pada 390px tersedia 346px. Batasi overflow horizontal dengan `clip`. Biarkan isi memanjang saat teks diperbesar.
- Judul Bricolage Grotesque 700–800 lewat `--font-display`, isi Plus Jakarta Sans lewat `--font-jakarta` 15–17px dengan tinggi baris 1,62–1,68. Teks utama `--pk-ink`, pendukung `--pk-ink-2`, warna sekunder judul besar `--pk-ink-muted`. Pakai canvas, surface, border dan padanan tema gelap. Teks di atas #E8C025 selalu #0E0E10.
- Satu aksi utama per konteks. CTA pill minimal 44px, grup aksi mobile bertumpuk selebar kontainer, tinggi 48–50px. Target ikon 44×44px. Fokus 2px emas dengan kontras tambahan bila berlatar terang. Kontras teks normal ≥4,5:1 dan teks besar ≥3:1. Status harus terbaca tanpa warna. Label Indonesia, tanpa emoji atau ornamen berulang.
- Sesuaikan hero dengan tugas halaman. Jangan menyalin kolase, carousel atau gulir terkunci dari beranda. Hindari gambar generatif, avatar sintetis, ilustrasi dekoratif dan stok generik. Foto asli harus relevan, berizin, natural dan memiliki alt sesuai konteks. Jika tidak ada foto tepat, pakai teks. Ikon fungsi Lucide boleh digunakan.
- Jangan mengubah admin, skema, RLS, domain, harga atau aturan bisnis. Gunakan data uji lokal. Periksa `git status --short` dan pertahankan perubahan lain. Jangan menyimpan data pribadi, credential atau tangkapan layar pengguna nyata dalam repo.
- Tes baru berupa `*.test.ts` sesuai `vitest.config.ts` (Node). Gunakan fungsi murni atau `createElement` dan `renderToStaticMarkup` untuk markup. Uji fokus, ukuran, navigasi dan efek di browser sungguhan. Untuk tiap paket tulis tes dahulu, jalankan hingga gagal karena perilaku yang dimaksud, implementasikan, ulangi sampai hijau. Catat hasil, file dan bukti. Pisahkan diff per paket, commit hanya jika diminta.

## Lima titik pemeriksaan

1. KS-01 · Tautan Media Kit tidak boleh memantulkan pengguna kembali ke halaman yang sama.
2. KS-02 · Layar sempit dan foto tidak tersedia harus tetap menjelaskan siapa yang dapat bermitra.
3. KS-02 · Format lama yang belum aktif tidak boleh dipasarkan sebagai program yang sudah berjalan.
4. KS-03 · Respons CMS kosong, rusak atau ditolak tidak boleh menghasilkan logo rekaan maupun menghilangkan CTA.
5. KS-04 · Nomor, email panjang, tautan eksternal serta navigasi keyboard harus aman dan dapat dipakai di ponsel.

## Peta pengalaman dan batas isi

Pengunjung adalah pengelola venue, kampus, brand, UMKM, media, EO atau komunitas. Dalam satu layar pertama jelaskan kegiatan yang bisa dibuat bersama dan cara menghubungi tim. Urutan usulan adalah pembuka → empat bentuk kerja sama → komunitas dan audiens → contoh program → cara bekerja bersama → mitra terverifikasi → kontak. Pertahankan fungsi tujuh komponen lama dan dokumentasikan pemindahan kontennya.

| Komponen di `components/kolaborasi/` | Kondisi awal | Hasil yang diharapkan |
|---|---|---|
| KolaborasiHeroSection.tsx | Hero pemasaran lama | Proposisi singkat, foto kegiatan relevan dan satu tautan ke jalur kerja sama |
| KolaborasiPartnerTypeSection.tsx | Empat jenis dengan placeholder | Empat baris editorial yang menjawab kebutuhan calon mitra |
| KolaborasiOverviewSection.tsx | Statistik statis | Narasi tentang ruang latihan dan kontribusi tim |
| KolaborasiAudiensSection.tsx | Enam segmen | Kelompok peserta yang mungkin cocok, tanpa angka jangkauan |
| KolaborasiProgramSection.tsx | Sembilan nama lama | Contoh format yang konsisten dengan program aktual |
| KolaborasiWhySection.tsx | Janji manfaat dan 300+ | Langkah konkret dari ide sampai evaluasi, tanpa jaminan hasil |
| KolaborasiCTASection.tsx | Kontak berulang | Satu titik kontak dengan alternatif email, Instagram dan Tentang |

**Prioritas foto.** Untuk pembuka, periksa `public/assets/landing-page/sharing-session.jpg` dan `public/assets/landing-page/mc-practice.jpg`. Pilih satu yang menggambarkan fasilitasi kelompok. Kandidat lain untuk dokumentasi adalah `public/assets/landing-page/gallery-section/networking-session.jpg`. Jangan menyebut universitas, sponsor, venue, atau kemitraan tertentu tanpa bukti. Jangan mengulang foto yang sama di bagian lain. Empat jalur cukup dengan narasi. Logo mitra hanya dari CMS.

## Skenario penerimaan lintas halaman

| Titik masuk | Tindakan | Bukti |
|---|---|---|
| / → Ajukan Kolaborasi | Buka empat jalur, baca contoh venue, lanjutkan ke kontak | Sekali navigasi, tidak ada dua header, CTA dapat dijangkau tanpa JS animasi. |
| /media-kit | Ikuti redirect yang ada | Berakhir di /kolaborasi, tanpa loop atau klaim file berhasil diunduh. |
| /kolaborasi#kontak | Muat ulang di ponsel | Judul terbaca di bawah header, WA, email dan Instagram dapat difokuskan. |
| CMS mengembalikan array kosong | Baca penutup | Tidak ada title logo kosong, pitch dan CTA tetap utuh. |
| Logo gagal dimuat | Periksa nama dan tautan | Nama dapat dibaca, URL tidak aman tidak bisa diklik, situs tidak menampilkan ikon gambar rusak. |

Contoh ekspektasi KS-02 untuk array partnerPaths di content.ts dan KS-04 untuk markup halaman dengan fixture kosong.

```ts
expect(partnerPaths.map(path => path.id)).toEqual(["venue", "institusi", "brand", "media"]);
expect(html).not.toMatch(/300\+|PHOTO PLACEHOLDER|href="\/media-kit"/i);
expect(html.match(/id="kontak"/g)).toHaveLength(1);
```

**Pembagian kerja.** KS-01 menetapkan anchor dan komposisi. KS-02 dan KS-03 independen setelah kontrak itu tetap. Satu pelaksana mengintegrasikan page.tsx. KS-04 dan KS-05 menutup alur. Jika CMS gagal, uji fixture dan lanjutkan konten serta kontak.

## Paket implementasi

### KS-01 · Inventaris, metadata dan tujuan tautan

**Ubah** `app/(community)/kolaborasi/page.tsx` dan `components/kolaborasi/KolaborasiHeroSection.tsx`. **Buat** `components/kolaborasi/kolaborasi.module.css`, `components/kolaborasi/content.ts`, `components/kolaborasi/__tests__/links.test.ts`. **Periksa** `app/(community)/media-kit/page.tsx`, `components/community/home/CollaborationShowcase.tsx`, `components/community/Footer.tsx` dan `proxy.ts`.

- [x] Rekam urutan tab, target CTA, URL aktual, metadata dan tampilan sebelum perubahan. Cek daftar kontak dengan sumber yang dimiliki tim. Hapus teks contoh, emoji dan angka statis yang tidak dapat diverifikasi. Buat daftar elemen yang pindah dari tabel di atas.
- [x] Tulis tes untuk tujuan internal dan eksternal. `expect(heroHref).toBe("#bentuk-kerja-sama")`, `expect(contactHref).toBe("#kontak")`. Pastikan halaman tidak memuat tautan ke dirinya sendiri dengan label unduh. Jalankan `npm run test -- links.test.ts`.
- [x] Saat ini `/media-kit` menjalankan redirect ke `/kolaborasi`. Pertahankan kompatibilitas rute. Jangan menambah tombol “Unduh Media Kit” sebelum ada berkas resmi yang valid. Tanpa berkas, gunakan “Minta media kit” yang mengarahkan ke kontak jika tim memang melayani permintaan. Jika belum terkonfirmasi, hilangkan aksi itu. Catat ketidaksesuaian label Media Kit di luar halaman sebagai tindak lanjut terpisah.
- [x] Pertahankan `publicPageMetadata("/kolaborasi", ...)` dan navigasi aktif Kerja Sama. Ganti pembungkus overflow-x-hidden dengan clip. Render konten statis sebagai server component, lepaskan penggunaan useScrollAnimations per section yang tidak diperlukan. Jangan menghapus hook bersama yang masih dipakai rute lain.
- [x] H1 usulan “Buat acara bersama Panggung Kreator.” Ringkas penjelasan menjadi “Kami membantu menyiapkan sesi latihan berbicara dan membuat konten untuk peserta di tempatmu.” Sesuaikan klaim dengan kemampuan tim. CTA “Lihat bentuk kerja sama” menuju ID yang unik. Gunakan anchor native dengan offset header 64px mengikuti SmoothScroll. Uji URL langsung, reload, Back dan tanpa JS.
- [x] Desktop grid teks 55% foto 45%, gap 40–64px, H1 sentence case 48–76px, line-height 1,04–1,1. Foto tunggal 4:3 radius 18px. Mobile judul 34–44px, isi, CTA dan foto 16:10. Gunakan next/image dengan sizes, dimensi dan crop aman. Tanpa foto, satu kolom teks maksimal 60ch dan tanpa wadah kosong. Ulangi tes.

### KS-02 · Jalur mitra, audiens dan program

**Ubah** lima komponen isi di tabel, content.ts, kolaborasi.module.css dan komposisi page.tsx. **Baca** `components/community/home/ActivitiesSection.tsx` serta CollaborationShowcase.tsx. **Buat** `components/kolaborasi/__tests__/content.test.ts`.

- [x] Tetapkan `PartnerPath = { id: string; title: string; need: string; contribution: string; example: string }` dan `ProgramExample = { title: string; format: string; audience: string }`. Tes empat ID unik, seluruh judul berisi konten, tautan valid dan tidak ada placeholder, target angka, data palsu atau jadwal tetap. Jalankan `npm run test -- content.test.ts`.
- [x] Implementasikan empat jalur berikut. Untuk setiap jalur tulis kebutuhan, contoh sesi dan pembagian peran sebagai usulan, tanpa harga atau janji komersial.

| ID | Judul | Contoh isi yang konkret |
|---|---|---|
| venue | Kafe & Venue | Tempat menyediakan ruang dan kapasitas. Tim menyusun sesi berbagi atau latihan berbicara. |
| institusi | Kampus & Institusi | Mitra menjelaskan tujuan peserta. Tim menyiapkan contoh latihan presentasi dan umpan balik. |
| brand | Brand & UMKM | Mitra membawa topik. Tim membahas format pembuatan konten dan persetujuan publikasi. |
| media | Media & Event | Sepakati kebutuhan pembawa acara, sesi komunitas, kanal publikasi dan penanggung jawab. |

- [x] Gunakan daftar dengan pemisah 1px. Desktop judul di kiri dan isi di kanan, mobile satu kolom tanpa accordion wajib. H2 30–54px, H3 20–28px, jarak section 72–104px desktop atau 48–64px mobile. Jangan ulangi CTA di setiap baris.
- [x] Overview dan Audiens boleh berbagi satu latar mist. Pertahankan pelajar dan mahasiswa, pekerja, kreator pemula, calon MC dan pembicara, praktisi, komunitas lokal. Tulis sebagai deskripsi kecocokan program. Jangan menjanjikan demografi, jumlah peserta atau exposure.
- [x] Cocokkan program dengan daftar aktual Public Speaking Practice, Content Creator Class, Personal Branding Class, MC Practice, Open Mic, Voice Over Challenge, News Presenter Challenge, Sharing Session dan Networking Session. Tampilkan tiga pilar setara. Bila memilih beberapa contoh, beri judul “Contoh kegiatan”. Bedakan program lama seperti Podcast Lab, Branding Bootcamp dan Open Mic Friday dari penawaran yang terkonfirmasi. Jangan membuat jadwal.
- [x] Why menjelaskan alur pembahasan kebutuhan, kesepakatan format, pelaksanaan dan evaluasi. Gunakan bahasa usulan jika proses operasional belum disetujui. Uji teks dua kali panjang normal, lebar 360px, urutan baca tanpa CSS, dan ulangi tes.

### KS-03 · Bukti kerja sama dari CMS

**Baca** `lib/events/home-agenda.ts`, `components/community/home/PartnerRosterSection.tsx` dan home.module.css. **Buat** `lib/partners/public-partners.ts`, `lib/partners/__tests__/public-partners.test.ts` serta `components/kolaborasi/KolaborasiPartners.tsx` bila komponen lama tidak dapat digunakan langsung.

- [x] Tulis mock untuk 0, 1, 8 dan 24 mitra, nama kosong, duplikat id, logo rusak, deskripsi contoh, situs tidak aman dan query gagal. Pastikan mitra nonaktif tidak masuk. Jalankan `npm run test -- public-partners.test.ts`.
- [x] Cari loader publik yang sudah ada. Bila perlu, ekstrak proyeksi mitra dari home-agenda tanpa mengambil agenda, galeri atau pengaturan membership hanya untuk halaman ini. Pertahankan bentuk HomePartnerHighlight. Ambil id, name, type, logo_url, description, website_url, instagram_url, is_featured dari partners. Filter is_active=true, urut is_featured turun lalu order_index naik, batas 24 seperti beranda. Trim nama dan buang deskripsi dummy atau lorem ipsum.
- [x] Kembalikan `{ status: "ok" | "error", partners: HomePartnerHighlight[] }`. Kegagalan opsional tidak memblokir kontak. Hilangkan keseluruhan blok jika kosong. Logo memakai warna asli, object-fit contain, tinggi 68px mobile dan max-width 220px. Bila logo kosong atau rusak, nama sah tetap terbaca. Beri tautan HTTPS valid bila tersedia.
- [x] Audit bagian panah pada PartnerRosterSection sebelum reuse. Jika target mengarah ke ID khusus beranda, parametrisasikan secara kompatibel atau ekstrak hanya daftar logo. Jangan memasang shell beranda baru. Jaga alur champagne ke charcoal dan hindari CTA tambahan. Uji tanpa mitra, logo kontras rendah di dark mode, dan tanpa scroll horizontal.
- [x] Jalankan ulang tes mitra serta `npm run test -- home-agenda.test.ts`. Bila utilitas dibagi, bandingkan urutan, jumlah, tautan logo dan pemilihan featuredPartner pada beranda sebelum dan sesudah.

### KS-04 · Kontak dan aksesibilitas

**Ubah** KolaborasiCTASection.tsx dan content.ts. **Perluas** links.test.ts. **Buat** `components/kolaborasi/__tests__/page-render.test.ts` untuk struktur dengan sumber mitra tiruan.

- [x] Uji satu H1, ID anchor tersedia tepat satu kali, tautan WA dan email benar, kontak tetap tersedia ketika partner gagal, tidak ada CTA berulang dan nomor tidak terpotong.
- [x] Pertahankan target lama yang telah dikonfirmasi. Pada audit awal WA menuju `https://wa.me/6287823239575`, Instagram ke `https://instagram.com/panggungkreator`, email ke `mailto:panggungkreator.idn@gmail.com`, dan tautan internal ke `/tentang`. Jangan mengirim pesan uji. Jika sumber kontak berbeda, laporkan dan pertahankan tujuan berjalan sampai pemilik mengonfirmasi.
- [x] Gunakan H2 “Ceritakan rencana acaramu.” dan CTA emas “Diskusikan lewat WhatsApp”. Beri panduan singkat untuk menyebut organisasi, tujuan, kota, waktu dan perkiraan peserta. Tautan alternatif berupa teks berlabel. Terapkan break-word untuk email dan rel aman. Jangan menambah formulir, pengumpulan lead, nomor baru atau pengiriman otomatis.
- [x] Gunakan transisi fokus/hover 160–200ms, reveal opsional maksimal 12px selama 300–420ms. Konten terlihat tanpa JavaScript. Nonaktifkan gerak saat reduced motion. Uji keyboard, sentuhan, hash kontak dan transisi ke footer. Jalankan `npm run test -- links.test.ts content.test.ts page-render.test.ts`. Jangan menandai selesai bila CTA tertutup tombol tema.

### KS-05 · Verifikasi dan serah terima

**Masukan** adalah seluruh perubahan paket sebelumnya. **Keluaran** berupa matriks bukti di bawah, perubahan lokal yang lulus pengujian dan catatan regresi. Periksa [indeks](../IMPLEMENTATION-PLAN.md), [README](../../README.md) dan [panduan desain](../../design/design-web.md) sesuai ID dalam metadata.

- [x] Jalankan perintah berikut dari `front/`. Jalankan build di lingkungan uji terisolasi dengan konfigurasi yang sah. Harapkan exit 0. Catat kegagalan awal terpisah dari regresi baru. Jangan menandai lulus bila pengujian belum bisa dijalankan.

```powershell
npm run test
npx tsc --noEmit --incremental false
npm run lint
npm run build
git diff --check
```

- [ ] Jalankan `npm run dev` bila server lokal belum aktif. Uji 320×568, 360×800, 390×844, 720×900, 721×900, 768×1024, 844×390, 1024×768, 1025×768 dan 1440×900. Pada 390 dan 1440 ulangi terang, gelap dan reduced motion. Periksa pembesaran teks 200%, orientasi dan keyboard virtual. Catat perangkat fisik terpisah dari emulasi. *(Emulasi browser lulus pada seluruh 10 viewport serta terang/gelap pada 390 dan 1440; `prefers-reduced-motion`, zoom 200%, dan perangkat fisik belum dapat diuji otomatis di sandbox webview.)*
- [x] Pastikan `document.documentElement.scrollWidth <= innerWidth`, teks panjang tetap terbaca, satu H1, urutan judul logis, fokus terlihat, tanpa error console atau hydration. Coba Tab, Shift+Tab, Enter, Space, Escape dan sentuhan. Uji pemuatan lambat, kosong, gagal dan pemulihan.
- [x] Tinjau diff per file. Bila gagal, isolasi paket terakhir, pulihkan implementasi sebelumnya hanya pada hunks milik paket itu dan ulangi tes terkait. Hindari reset seluruh worktree. Tidak ada rollback database untuk perubahan presentasi.
- [x] Perbarui status per paket di dokumen ini, kedua indeks dan deskripsi komponen sesuai implementasi yang telah diperiksa. Laporkan perubahan, keputusan terbuka dan sisa risiko. Deployment memerlukan penugasan tersendiri.

| Paket | Perintah atau skenario | Hasil aktual | Bukti aman / viewport | Kendala |
|---|---|---|---|---|
| KS-01 | `npm run test -- links.test.ts`, uji `/media-kit` & `#bentuk-kerja-sama` di browser | 3/3 tes lulus; `/media-kit` redirect ke `/kolaborasi` tanpa loop; Hero `sharing-session.jpg` + CTA `#bentuk-kerja-sama` | Browser `1440×900` & `390×844`: scroll ke `#bentuk-kerja-sama` tepat di bawah header 64px, 0 overlap | Tautan label "Media Kit" di luar halaman (`CollaborationShowcase.tsx`, `Footer.tsx`) tetap dipertahankan sebagai tindak lanjut terpisah |
| KS-02 | `npm run test -- content.test.ts`, inspeksi teks & heading di browser | 3/3 tes lulus; 4 jalur (`venue`, `institusi`, `brand`, `media`), 6 audiens, 9 contoh kegiatan aktual (3 pilar setara), 4 langkah proses | 0 kemunculan `300+`, `PHOTO PLACEHOLDER`, `Podcast Lab`, `Branding Bootcamp`, `Open Mic Friday` | — |
| KS-03 | `npm run test -- public-partners.test.ts home-agenda.test.ts`, uji CMS hidup di `/kolaborasi` | 7/7 tes lulus; proyeksi mitra diekstrak ke `lib/partners/public-partners.ts` dan dipakai bersama oleh `home-agenda.ts` | 1 mitra aktif (`Pangkreas Cafe`) tampil bersih (`148×56` desktop / `180×68` mobile) tanpa broken image & tanpa CTA tambahan | — |
| KS-04 | `npm run test -- page-render.test.ts`, uji `/kolaborasi#kontak` & reload di browser | 3/3 tes lulus; 1 H1, 1 `#kontak`, WA/Email/IG/Tentang valid & fokus terlihat | Desktop `1440×900` & mobile `390×844`: judul `#kontak` di bawah header, 0 tumpang tindih dengan `ThemeFab` | — |
| KS-05 | `npm run test`, `npx tsc --noEmit --incremental false`, eslint terarah, `npm run build`, `git diff --check`, browser QA 10 viewport | Test 24/24 (116/116) lulus; `tsc` exit 0; eslint berkas Kerja Sama 0 error; `next build` exit 0; `git diff --check` exit 0 | 10 viewport emulasi (`320×568`–`1440×900`, 0 overflow), terang/gelap `390×844` & `1440×900`, 0 console error | `npm run lint` penuh repo gagal karena 529 error pra-existing di luar lingkup; `prefers-reduced-motion`, zoom 200%, dan perangkat fisik belum diuji otomatis |
