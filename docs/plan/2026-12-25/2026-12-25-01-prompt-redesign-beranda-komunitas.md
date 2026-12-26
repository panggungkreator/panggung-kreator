# Prompt implementasi redesign beranda Panggung Kreator

Kerjakan redesign beranda komunitas Panggung Kreator di repository yang tersedia. Baca dokumen dan source aktual terlebih dahulu, kemudian implementasikan RB-01 sampai RB-07 secara bertahap, uji, dan laporkan hasilnya. Lanjutkan sampai bagian yang bisa dikerjakan selesai. Jika hanya menerima arsip referensi tanpa repository, minta akses ke working tree terbaru sebelum mengubah aplikasi. Jangan menganggap ZIP ini proyek lengkap.

## Acuan kerja

Root lokal pemilik adalah `D:\Community\Pangkreas\Project\panggung-kreator`. Gunakan jalur relatif jika workspace berbeda. Aplikasi Next.js berada di `front/`. Jalankan perintah aplikasi dari sana.

1. Baca [desain beranda](../../design/beranda-komunitas.md) seluruhnya, termasuk copywriting, layout per ukuran layar, dan alternatif ketika materi belum ada.
2. Ikuti [rencana kerja RB-01–RB-07](2026-12-25-01-redesign-beranda-komunitas.md) untuk urutan dependensi, matriks agenda dan kriteria lulus. RB-02 dan RB-03 sama-sama menyentuh halaman utama. Pisahkan perubahan data dari perubahan tampilan.
3. Baca [panduan web](../../design/design-web.md), [konteks UX-01 dan UX-02](../2026-12-23/2026-12-23-03-acara-pembayaran-beranda.md), [panduan pengujian](../../testing/TESTING-GUIDE.md), [aturan engineering](../../engineering/AGENTS.md) dan [instruksi aplikasi](../../../front/AGENTS.md). Periksa dokumentasi Next.js lokal sesuai versi terpasang.
4. Untuk desain beranda, keputusan terbaru pemilik tentang loading di bawah ini mendahului usulan intro dalam dokumen desain. Untuk urutan dan isi beranda gunakan desain 25 Desember. Pertahankan kontrak data dan fungsi halaman lain.

Periksa status Git termasuk file baru yang belum dilacak. Baca versi di working tree, terutama bila berbeda dengan lampiran. Jangan menyalin snapshot ZIP di atas pekerjaan yang lebih baru. Hindari reset, penghapusan massal, staging, commit, push atau deploy. Jangan mengubah database, rahasia, harga, hak akses, checkout, admin, domain, atau aturan bisnis. Gunakan fixture lokal untuk skenario data. Jangan menjalankan transaksi nyata.

## Pertahankan loading home yang sudah dibuat pemilik

Buka keempat berkas ini sebelum menyentuh hero atau animasi. ZIP menyertakan salinan lengkapnya, termasuk path SVG asli.

| File | Peran |
|---|---|
| [HomeLoading.tsx](../../../front/app/%28community%29/HomeLoading.tsx) | Komponen milik pemilik proyek dengan SVG logo, indikator lima batang dan status “Memuat data…”. Pertahankan bentuk serta urutan animasinya. |
| [home-loading.module.css](../../../front/app/%28community%29/home-loading.module.css) | Tampilan loading dan keyframes logo, huruf, cahaya, gelombang, serta aturan reduced motion. Pertahankan gaya ini. |
| [page.tsx](../../../front/app/%28community%29/page.tsx) | Saat diperiksa, Page sudah memakai Suspense dengan fallback HomeLoading untuk HomeContent yang asinkron. Pertahankan integrasinya. |
| [loading.tsx](../../../front/app/%28community%29/loading.tsx) | Fallback grup saat audit masih memakai HeroSplitSection. Cek lagi sebelum mengubahnya. Hilangkan kemungkinan hero lama berkedip atau muncul pada halaman anak. |

Loading ini sudah memenuhi peran visual pembuka. Jangan membuat HomeIntro, menggambar ulang logo, mengubah CSS loader untuk menyesuaikan palet hero, menambahkan splash kedua, atau memaksa waktu tunggu. Jangan menyalin HomeLoading ke fallback global atau ke semua halaman komunitas. Jika halaman siap seketika, logo boleh tidak terlihat. Pertahankan status aksesibel saat respons lambat dan tampilan statis saat reduced motion. Batasi perubahan pada integrasi bila ada masalah nyata dan jelaskan alasannya. Periksa juga `front/app/loading.tsx`, `front/app/(community)/acara/loading.tsx`, layout grup dan pemuat global.

Uji masuk langsung ke `/`, refresh, cache cepat, respons lambat, kegagalan data, membuka `/#agenda`, pindah ke Acara dan kembali. Pastikan tidak ada dua loader berurutan, hero lama berkedip, status ganda, layar kosong berkepanjangan, scroll terkunci, atau overlay yang menutupi konten siap pakai.

## Arah produk dan desain

Beranda memperkenalkan komunitas pengembangan diri di Bandung. Public Speaking, Content Creation dan Personal Branding mendapat bobot setara. Open Mic hanya satu format latihan. Logo mikrofon pada loader tetap milik brand. Jangan menjadikannya tema setiap bagian. Pengunjung yang datang untuk mencari agenda harus bisa membuka Acara tanpa menggulir.

Gunakan hanya empat acuan visual berikut. Adaptasi prinsip yang relevan, jangan menyalin aset atau seluruh halaman.

- [Sums Lab](https://sumslab.com/) untuk skala tulisan, ruang kosong dan alur fotografi ketika digulir.
- [Babs Vakwerkhuis](https://babsvakwerkhuis.nl/) untuk kedekatan antarmanusia dalam foto dan pilihan berdasarkan minat.
- [PixelForce](https://pixelforce.com/) untuk kejelasan navigasi, hierarki dan tindakan utama.
- [Reytera](https://reytera.it/) untuk perubahan adegan saat pengunjung memilih pilar.

Pakai Plus Jakarta Sans sebagai font utama, Archivo Black secara terbatas. Ikuti spesifikasi warna dan jarak di dokumen desain. Gunakan tulisan gelap, latar kertas hangat, emas secukupnya, dan warna natural foto. Pertahankan tema gelap. Terapkan aturan visual lokal agar halaman lain tidak ikut berubah.

Hindari eyebrow, penomoran dekoratif, ikon tanpa fungsi, emoji, slogan generik, statistik tanpa konteks, penekanan satu kata berulang, marquee, efek glow, dan kartu seragam untuk setiap paragraf. Hand-drawn berarti ilustrasi adegan SVG bergaris organik. Jangan memakai font handwriting atau memaksakan coretan pada foto. Pakai bahasa Indonesia yang akrab dan konkret sesuai draf desain. Jangan mengarang kutipan, harga, jadwal, profil, atau manfaat.

## Urutan halaman yang harus dihasilkan

1. **Header dan hero.** Tampilkan navigasi sejak awal, termasuk akses akun. Susun satu H1 “Panggung Kreator”, deskripsi komunitas di Bandung, “Lihat kegiatan” dan panorama interaksi kelompok. Hindari pola dua kolom dengan mockup produk. Jika agenda kosong atau gagal, gunakan “Kenali kegiatan kami” menuju bentuk kegiatan.
2. **Kehidupan komunitas.** Lanjutkan suasana panorama ke cerita pendek dan dokumentasi yang sesuai. Pertahankan akses galeri. Gunakan satu momen pergantian fokus saat scroll tanpa mengunci layar.
3. **Tiga pilar.** Judul “Apa yang ingin kamu pelajari?”. Tampilkan tiga pilihan setara dengan penjelasan dan satu bidang adegan SVG di desktop. Di mobile tempatkan adegan di bawah pilihan aktif. Siapkan adegan diskusi, menyiapkan video dan memperkenalkan karya. Jika materi belum siap, buat teks tetap berfungsi dan laporkan kekurangannya.
4. **Kegiatan kami.** Jelaskan format aktual menggunakan baris editorial. Mulai dengan daftar statis agar interaksi sebelumnya tidak diulang. Gunakan dokumentasi yang sesuai jika tersedia.
5. **Agenda terdekat.** Pertahankan satu sorotan atau maksimal tiga baris terurut menurut waktu. Bedakan kosong, gagal, rutin, kuota penuh, ditutup dan biaya belum diketahui. Tautan detail harus menuju acara yang dipilih.
6. **Cerita anggota.** Gunakan cerita berizin dan profil publik yang relevan. Jika belum tersedia, lewati bagian ini tanpa ruang kosong. Pertahankan akses Talent.
7. **Cara bergabung dan FAQ.** Bedakan “Lihat pilihan keanggotaan” ke `/registration` dan “Cari acara” ke `/acara`. Hindari janji bahwa semua acara otomatis memberi membership.
8. **Footer dan kolaborasi.** Pertahankan kontak resmi, direktori, dan jalur `/kolaborasi`. Tampilkan contoh kerja sama bila ada materi sah. Jangan menambahkan promosi gamifikasi atau produk yang belum tersedia.

## Titik teknis dan verifikasi

- Telusuri `front/app/(community)/`, `front/components/community/{Header,Footer,CommunityMain}.tsx` dan `front/components/community/home/`. Periksa penggunaan ulang sebelum mengubah nama atau menghapus komponen. Jaga tautan lama, offset header, metadata, JSON-LD, dan konten server. Lepas ChapterDock dari beranda setelah memastikan tujuan tautannya tetap tersedia.
- Periksa `front/lib/events/public-catalog.ts`, `agenda-layout.ts` dan tes di `front/lib/events/__tests__/`. Pertahankan kontrak array bagi konsumen lama. Pastikan kegagalan pembacaan tiket tidak menghasilkan harga gratis. Isolasi error agenda dari galeri dan mitra. Cek batas hari WIB.
- Kerjakan layout statis dahulu. Gunakan CSS dan SVG sebelum menambah JS. Perhatikan `front/components/ui/SmoothScroll.tsx`. Hindari pengendali scroll ganda. Prioritaskan dua interaksi utama pada cerita foto dan ilustrasi pilar. Dukung keyboard, sentuhan dan reduced motion.
- Ukur sebelum dan sesudah pada 360, 768 dan 1440 px. Uji pengguna tamu dan masuk jika tersedia, tema terang dan gelap, zoom 200%, navigasi keyboard, judul panjang, dan kondisi data pada matriks RB-05. Periksa halaman lain yang berbagi header, footer serta loading. Jangan mengklaim hasil lapangan berdasarkan tes lokal.
- Jalankan dari `front/` masing-masing `npm test`, `npm run lint`, `npx tsc --noEmit`, dan `npm run build`. Catat kegagalan awal yang sudah ada secara terpisah. Jangan menandai pekerjaan lulus tanpa bukti.

## Laporan yang diminta

Berikan ringkasan perubahan per paket, daftar file yang berubah, bukti tampilan desktop/mobile, hasil setiap pengujian dan catatan khusus tentang terpeliharanya HomeLoading. Sebutkan materi yang masih perlu izin, kondisi yang belum bisa diuji dan risiko tersisa. Perbarui checklist plan sesuai hasil nyata. Akhiri setelah verifikasi lokal, tanpa rilis produksi.
