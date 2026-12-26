# Rencana implementasi redesign beranda komunitas

[Prompt implementasi untuk AI lain](2026-12-25-01-prompt-redesign-beranda-komunitas.md) · Pembaruan setelah audit awal: pertahankan loading buatan pemilik di beranda. Animasi logo yang ada menggantikan usulan intro terpisah dalam panduan desain.

| Metadata | Keterangan |
|---|---|
| Tanggal dan urutan | 25 Desember 2026 · 01 |
| Status | Implementasi lokal RB-01 sampai RB-06 selesai & verifikasi lokal RB-07 berjalan (menunggu data lapangan, wawancara cerita anggota berizin, dan beberapa penyelarasan akhir dari review browser). |
| Lingkup | Rute komunitas `/`, penyajian data publik, dan perilaku komponen bersama saat berada di beranda |
| Prasyarat | Periksa keadaan cabang dan sumber konten pada RB-01. Data AC-01 dan kesiapan WA-02 perlu diverifikasi sebelum rilis penuh sesuai [rencana Fase 3](../2026-12-23/2026-12-23-03-acara-pembayaran-beranda.md). |
| Acuan | [Desain beranda](../../design/beranda-komunitas.md) · [Panduan web §4.1](../../design/design-web.md) · [Roadmap UX-01 dan UX-02](../2026-12-23/2026-12-23-01-ekosistem-komunitas.md) |

**Tujuan.** Pengunjung baru memahami bahwa Panggung Kreator adalah komunitas pengembangan diri di Bandung, mengenali ketiga pilar, lalu dapat memilih kegiatan atau mempelajari keanggotaan. Pengunjung yang sudah tahu tujuannya bisa membuka Acara sejak layar pertama.

**Arsitektur.** Pertahankan halaman server Next.js App Router untuk konten, metadata, dan data publik. Batasi komponen klien pada kontrol interaktif. Gunakan TypeScript, CSS Modules, Tailwind, klien Supabase server dan Vitest yang sudah ada. Mulai animasi dengan CSS dan SVG. Tidak perlu memasang dependensi baru.

**Batas.** Rencana ini merinci pekerjaan UX-01 dan UX-02. Tidak mencakup perubahan database, hak akses, admin, harga, pembayaran, registrasi, logika tiket, gamifikasi, atau migrasi domain. Gunakan panduan desain untuk naskah dan referensi tiap bagian. Durasi, potongan foto, dan pemilihan aset masih perlu diuji.

## Keputusan saat menyelaraskan dua rencana

| Perbedaan | Keputusan untuk beranda |
|---|---|
| Rencana 23 Desember menonjolkan perjalanan pembicara dan menaruh membership sebelum agenda | Ikuti desain 25 Desember. Mulai dengan interaksi kelompok. Tampilkan tiga pilar setara, lalu kegiatan dan agenda sebelum ajakan bergabung. Open Mic tetap salah satu format. |
| UX-01 memakai dua kartu dan grid untuk beberapa acara | Pertahankan hasil pemilihan acara dan batas tiga item. Ubah presentasi dua atau tiga acara menjadi baris sesuai desain baru. |
| UX-02 menampilkan talent dan mitra dalam blok khusus | Pertahankan akses direktori dan kerja sama. Gunakan profil hanya bila terkait cerita berizin. Letakkan contoh kolaborasi dekat footer bila tersedia. |
| Panduan lama memakai sudut siku, label bab, dan huruf kapital dominan | Terapkan pengecualian beranda pada [panduan visual](../../design/beranda-komunitas.md#arah-visual). Jangan menyebarkan aturan ini ke seluruh grup rute. |

## Hasil pemeriksaan lokal

Pemeriksaan ini membaca working tree 25 Desember, termasuk berkas baru yang belum dilacak Git. Keberadaan kode lokal tidak membuktikan bahwa fitur telah aktif di produksi. Semua jalur teknis di bawah relatif terhadap `front/`.

| Titik pemeriksaan | Kondisi yang ditemukan | Implikasi |
|---|---|---|
| `app/(community)/page.tsx` | Server page, deklarasi revalidasi 300 detik, metadata dan JSON-LD WebSite serta Organization. Urutannya hero, cerita, galeri, membership, agenda, mitra, talent, FAQ, ChapterDock. | Ubah urutan di satu tempat. Pertahankan SEO dan periksa perilaku cache aktual setelah perubahan. |
| `app/(community)/loading.tsx`, `layout.tsx`, `components/community/CommunityMain.tsx` | Loading grup merender HeroSplitSection. Beranda memakai padding atas nol, halaman lain 76 px. | Ganti fallback grup dengan tampilan netral. Cegah hero ganda dan judul tertutup header yang baru. |
| `components/community/Header.tsx`, `Footer.tsx` | Header beranda bergantung pada setengah tinggi hero, fokus dan menu mobile. Kedua komponen dipakai lintas halaman. | Tampilkan akses Acara sejak awal. Uji menu, sesi dan halaman lain setelah perubahan. |
| `components/community/home/` | Sudah ada komponen khusus beranda, `home.module.css`, `ScrollReveal.tsx` dan `ChapterDock.tsx`. Folder ini belum dilacak saat audit. | Mulai dari komponen aktual. Jangan mengandalkan daftar komponen lama atau menimpa pekerjaan lokal. |
| `app/(community)/page.tsx` dan `lib/events/public-catalog.ts` | Halaman menunggu beberapa sumber dalam satu Promise.all. Katalog mengembalikan daftar kosong saat sebagian error. Error pembacaan tiket juga perlu diperiksa. | Kegagalan dan data kosong perlu dibedakan. Foto, FAQ, dan pengenalan tetap tersedia jika agenda gagal. |
| `lib/events/agenda-layout.ts`, `AdaptiveAgendaSection.tsx` | Mode empty, spotlight, pair, grid sudah ada. Fallback rutin mengambil satu acara terbit terdekat dan tombolnya menuju `/registration`. | Gunakan helper yang ada. Verifikasi format rutin dan tujuan tombol agar pendaftaran member tidak disalahartikan sebagai tiket. |
| `PortfolioGallerySection.tsx`, `TalentSection.tsx`, `CollaborationShowcase.tsx` | Tersedia album, mitra dan ringkasan member berbayar dengan username. Halaman juga meminta dua hitungan dan harga paket aktif. | Status bayar tidak membuktikan izin publikasi. Periksa kebutuhan tiap query sesudah penyusunan ulang. |
| `components/ui/SmoothScroll.tsx` | Lenis dan GSAP sudah tersedia, termasuk pemeriksaan reduced motion. | Gunakan mekanisme yang ada. Jangan membuat pengendali scroll kedua. |

## Urutan pekerjaan

| Paket | Hasil yang bisa ditinjau | Bergantung pada | Status |
|---|---|---|---|
| RB-01 | Bukti kondisi awal dan daftar materi | Desain 25 Desember | Selesai |
| RB-02 | Agenda dan sumber beranda tahan kegagalan | RB-01 | Selesai |
| RB-03 | Navigasi, hero dan cerita komunitas | RB-01 | Selesai (dengan catatan header scroll-reveal lokal) |
| RB-04 | Pilihan pilar dan bentuk kegiatan | RB-03 | Selesai |
| RB-05 | Agenda, cerita anggota, keanggotaan, FAQ dan footer terintegrasi | RB-02, RB-04 | Selesai (tanpa cerita anggota karena belum ada kutipan berizin) |
| RB-06 | Intro dan gerak yang dapat dilewati | RB-05 | Selesai (`HomeLoading` dipertahankan utuh) |
| RB-07 | Bukti regresi dan evaluasi kesiapan rilis | RB-06 | Sebagian selesai (uji lokal lulus; menunggu uji lapangan/pengguna baru & izin materi) |

RB-02 dan RB-03 bisa disiapkan terpisah setelah kondisi awal tercatat. Pisahkan perubahan sumber data dan urutan tampilan di `page.tsx` agar mudah ditinjau. Kerjakan versi statis yang dapat digunakan sebelum menambah animasi.

### RB-01 · Tetapkan kondisi awal dan materi

- [x] Catat cabang, commit acuan, status Git termasuk berkas belum dilacak, dan perubahan yang harus dipertahankan. Periksa kembali instruksi `front/AGENTS.md` saat mulai implementasi. Jangan mereset berkas pengguna.
- [x] Rekam beranda saat ini di 360, 768 dan 1440 px, tema terang dan gelap, pengunjung dan pengguna masuk. Catat urutan fokus, akses Acara, posisi header, dan tampilan saat navigasi lambat. Simpan hasil awal lint, tes dan build untuk membedakan kegagalan lama.
- [x] Inventarisasi semua tautan ke `#hero-section`, `#cerita`, `#portofolio-komunitas`, `#agenda`, `#membership`, `#kerja-sama`, `#talent` dan `#faq`, termasuk dari halaman lain. Catat sasaran pengganti untuk bagian yang digabung.
- [x] Susun daftar materi dengan sumber, izin tayang, teks alternatif, crop desktop/mobile dan pengganti jika kosong. Tinjau `public/assets/landing-page/` serta album publik. Pilih panorama interaksi kelompok dan foto pendamping dengan aktivitas berbeda.
- [x] Siapkan tiga adegan SVG sesuai [panduan pilar](../../design/beranda-komunitas.md#tiga-pilar). Konfirmasi format kegiatan aktual, aturan peserta, kutipan berizin, tautan profil dan kontak mitra. Beri tanda pada materi yang masih menunggu persetujuan.

**Lulus bila** kondisi awal dapat direproduksi dan setiap bahan punya sumber atau fallback yang jelas. Foto yang belum layak tidak menghambat prototipe tipografis. Cerita tanpa izin tidak ikut tampil.

### RB-02 · Pisahkan hasil kosong dari kegagalan data

**Berkas** — `lib/events/public-catalog.ts`, `lib/events/agenda-layout.ts`, tes terkait di `lib/events/__tests__/` dan bagian pemuatan data `app/(community)/page.tsx`. Bila perlu, pisahkan agregasi khusus beranda ke `lib/events/home-agenda.ts` beserta tesnya.

- [x] Tambahkan kasus gagal dahulu pada `public-catalog.test.ts` dan `agenda-layout.test.ts`. Pastikan pengujian membedakan respons kosong yang sah, error pengaturan acara, tiket gagal dibaca, dan kegagalan koneksi.
- [x] Sediakan pembacaan katalog yang membawa status untuk beranda. Pertahankan kontrak array `listPublicEvents()` bagi konsumen lama. Jangan menyimpulkan acara gratis, penuh, atau ditutup dari data tiket yang gagal dibaca.
- [x] Periksa error yang dikembalikan klien Supabase sekaligus promise yang ditolak. Isolasi kegagalan album, mitra dan agenda. Jangan kirim pesan internal database ke browser.
- [x] Pertahankan filter publik terbit dan tanggal mulai hari ini menurut WIB. Pastikan urutan stabil untuk beberapa acara pada hari yang sama dengan jam mulai bila tersedia. Gunakan status pendaftaran dari katalog, tanpa menghitung ulang aturan pembayaran di beranda.
- [x] Verifikasi kriteria kegiatan rutin terhadap tipe acara sebenarnya. Pakai fallback hanya ketika katalog sukses dan kosong, serta acara rutin terbukti publik dan mendatang. Jika tidak dapat dibuktikan, arahkan ke daftar acara atau galeri.
- [x] Jalankan tes terarah dari `front/` dengan `npm test -- lib/events/__tests__/agenda-layout.test.ts lib/events/__tests__/public-catalog.test.ts` dan tes helper baru jika dibuat. Periksa juga daftar dan detail acara.

**Lulus bila** kegagalan katalog menghasilkan pesan gagal, katalog sah tanpa agenda menghasilkan keadaan kosong yang tepat, dan konsumen lama tetap berfungsi. Uji dengan data lokal atau fixture tanpa menulis ke produksi.

### RB-03 · Buka akses ke komunitas sejak layar pertama

**Berkas** — `app/(community)/page.tsx`, `loading.tsx` dan `layout.tsx` di grup yang sama, `components/community/Header.tsx`, `CommunityMain.tsx`, serta `home/HeroSplitSection.tsx`, `StorySection.tsx`, `PortfolioGallerySection.tsx` dan `home.module.css` di bawah `components/community/`.

- [x] Rekam masalah awal dengan membuka beranda tanpa scroll dan membuka rute anak saat koneksi lambat. Pastikan pengujian berikutnya dapat mendeteksi tautan Acara tersembunyi atau hero beranda di rute lain.
- [x] Pertahankan `Suspense` yang membungkus `HomeContent` dengan `HomeLoading` di `app/(community)/page.tsx`. Periksa fallback grup `loading.tsx` yang masih memanggil hero lama. Jika masih ada, lepaskan ketergantungan itu tanpa membuat layar loading kedua. Periksa fallback global dan rute anak secara terpisah.
- [ ] Lepaskan syarat setengah tinggi hero untuk menampilkan menu. Pertahankan login, profil, dan tujuan navigasi yang ada. Sesuaikan jarak atas beranda dan offset tautan jangkar. Verifikasi menu mobile menutup dengan Escape dan fokus kembali ke pemicu. *(Catatan 26 Des: perubahan lokal pemilik di `Header.tsx` kembali memakai perilaku scroll-reveal > 50% hero; fokus keyboard & Escape sudah diperbaiki, namun tampilan header di `y = 0` masih menunggu keputusan pemilik.)*
- [x] Terapkan variabel khusus beranda pada pembungkus lokal. Gunakan grid 12/4 kolom, tepi mobile 20 px, ukuran dan palet [panduan visual](../../design/beranda-komunitas.md#tipografi-warna-dan-ruang). Gunakan font yang sudah dimuat. Pertahankan tema gelap tanpa mengubah token global halaman lain.
- [x] Ganti komposisi split dengan satu H1, deskripsi, tautan kegiatan dan visual kelompok. Jika mengganti nama komponen, periksa seluruh import dahulu. Siapkan ukuran gambar responsif dan prioritaskan hanya gambar pembuka yang terlihat. *(Catatan: copy H1 lokal pemilik memakai "Temukan panggungmu, bangun kepercayaan diri lewat praktik nyata.")*
- [x] Gabungkan narasi dan pilihan album dengan komposisi kehidupan komunitas. Pertahankan akses `/galeri`. Jika foto tidak layak, tampilkan narasi saja. Lepas ChapterDock dari beranda setelah tujuan tautan lama tersedia.

**Lulus bila** tanpa scroll di 360 px pengguna dapat membuka Acara, satu judul utama terbaca, foto tidak menutupi teks, dan rute anak tidak mewarisi hero atau intro. HTML awal tetap mengandung pengenalan, metadata dan JSON-LD.

### RB-04 · Hubungkan minat dengan aktivitas

**Berkas usulan** — `components/community/home/PillarsSection.tsx`, `ActivitiesSection.tsx`, `home.module.css`, aset SVG orisinal di `public/assets/community/pillars/`, serta penyusunan di `app/(community)/page.tsx`.

- [x] Buat versi teks [tiga pilar](../../design/beranda-komunitas.md#tiga-pilar) dan [bentuk kegiatan](../../design/beranda-komunitas.md#bentuk-kegiatan) terlebih dahulu. Gunakan naskah panduan yang sudah diperiksa terhadap aktivitas nyata.
- [x] Di desktop tampilkan pilihan di kiri dengan satu adegan SVG di kanan. Di mobile tempatkan penjelasan dan gambar di bawah pilihan aktif. Sediakan kontrol keyboard dan status terbuka yang jelas. Pastikan isi tetap dapat dibaca jika animasi gagal.
- [x] Ilustrasikan percakapan kelompok, persiapan video, dan penjelasan karya. Tanpa aset gunakan teks. Hindari font tulisan tangan, ikon pengganti dan lapisan dekoratif di atas dokumentasi.
- [x] Gunakan daftar kegiatan statis sebagai awal agar interaksi pilar tidak diulang. Tambahkan foto terpilih bila relevan. Jika satu format saja terverifikasi, langsung tampilkan format itu. Jangan menjanjikan agenda per pilar bila relasinya belum ada.
- [x] Uji perpindahan pilihan dengan Tab, Enter, Space dan sentuhan. Periksa urutan baca setelah perubahan lebar, SVG kosong dan nama pilar panjang.

**Lulus bila** ketiga pilar mudah ditemukan serta dapat digunakan tanpa hover. Pengunjung bisa membedakan kemampuan yang dilatih, bentuk kegiatan, dan acara yang benar-benar dijadwalkan.

### RB-05 · Sambungkan agenda, cerita anggota dan akses bergabung

**Berkas** — `app/(community)/page.tsx`, `components/community/Footer.tsx`, serta komponen di `components/community/home/` berikut.

- [x] Verifikasi setiap kondisi tabel di bawah pada `AdaptiveAgendaSection.tsx`. Pertahankan `resolveAgendaComposition` untuk memilih item. Atur tautan hero menuju `#agenda` saat ada jadwal, atau `#program`/`#kegiatan` saat kosong maupun gagal.
- [x] Sajikan tanggal, jam, zona waktu, format, lokasi, harga dan status sebagai teks sesuai [panduan agenda](../../design/beranda-komunitas.md#agenda-terdekat). Gunakan `/acara/[slug]` untuk detail acara yang tersedia. Jangan arahkan tombol acara rutin ke checkout anggota tanpa penjelasan.
- [x] Evaluasi `TalentSection.tsx` untuk tautan profil publik. Tambahkan `MemberStorySection.tsx` hanya bila ada cerita yang disetujui. Gunakan satu kutipan asli beserta nama publik dan konteks. Jangan mengambil bio sebagai kutipan. Tanpa cerita lanjutkan ke FAQ dan pertahankan tautan `/talent`. *(Dilewati tanpa testimoni palsu karena belum ada kutipan berizin.)*
- [x] Gabungkan `MembershipSection.tsx` dan `HomeFaqSection.tsx` dalam satu bagian sesuai [draf FAQ](../../design/beranda-komunitas.md#cara-bergabung-dan-faq). Bedakan “Lihat pilihan keanggotaan” ke `/registration` dan “Cari acara” ke `/acara`. Ikuti status pendaftaran aktual. Jika tidak diketahui, hindari janji pendaftaran sedang dibuka.
- [x] Tempatkan `CollaborationShowcase.tsx` sebelum footer bila ada materi yang layak. Data logo dan kategori saja tidak cukup untuk menulis studi kasus. Pertahankan kontak resmi dan tautan `/kolaborasi` saat blok mitra kosong.
- [x] Hapus dari pemuatan beranda hanya query yang terbukti tidak lagi dipakai, termasuk kandidat hitungan anggota/acara, harga awal paket, dan daftar talent. Periksa ulang dependensi dan tautan lama sebelum menghapus berkas. Jangan mengubah sumber data halaman lain.

| Kasus uji | Hasil di beranda |
|---|---|
| 0 acara, rutin valid | Satu informasi kegiatan rutin tanpa tombol penjualan kelas fiktif |
| 0 acara, tanpa rutin | “Jadwal berikutnya belum diumumkan.” Tautan galeri jika tersedia |
| 1 acara | Satu sorotan tanpa carousel, poster opsional, detail tetap terlihat di ponsel |
| 2 atau 3 acara | Dua atau tiga baris sesuai urutan waktu. Setiap tautan menuju acara yang tepat |
| 4 atau lebih | Tiga terdekat dan “Semua agenda” ke `/acara` |
| Penuh, ditutup, biaya belum diketahui | Status mengikuti data. Informasi tetap bisa dibuka tanpa tombol daftar yang menyesatkan |
| Katalog gagal | “Jadwal belum bisa ditampilkan.” Tautan “Buka halaman acara”. Tidak menampilkan fallback rutin sebagai hasil sukses |
| Foto, cerita, atau mitra hilang | Bagian lain tetap utuh tanpa ruang kosong, tautan buntu, atau profil pengganti |

**Lulus bila** semua kasus dapat direproduksi dan urutan akhir cocok dengan [alur desain](../../design/beranda-komunitas.md#cerita-yang-ingin-disampaikan). Uji juga pergantian hari WIB, judul panjang, dan acara bertanggal sama. Jangan melakukan transaksi nyata.

### RB-06 · Tambahkan gerak setelah alur statis lulus

**Berkas** — `components/community/home/ScrollReveal.tsx`, `home.module.css`, komponen hero, cerita, pilar dan FAQ. Periksa `app/(community)/HomeLoading.tsx`, `app/(community)/home-loading.module.css`, `components/ui/SmoothScroll.tsx` dan pemuat halaman global.

- [x] Uji lebih dahulu tanpa animasi dan dengan preferensi pengurangan gerak. Hapus ketergantungan konten penting pada status tersembunyi awal. Pastikan navigasi jangkar tetap berfungsi.
- [x] Gunakan animasi logo yang sudah ada hanya selama beranda benar-benar menunggu data. Pertahankan SVG, indikator gelombang, teks status dan reduced motion. Jangan buat intro tambahan, timer minimum atau aturan sekali per sesi untuk loading data. Uji respons cepat, lambat, gagal, navigasi kembali dan hash.
- [x] Uji reveal judul dan visual hero tanpa perubahan tinggi layout. Di mobile tampilkan visual pada ukuran akhir.
- [x] Batasi gerak utama pada cerita dan pilar dengan pergantian slide bersih (`visibility: hidden` untuk slide nonaktif) serta dukungan `prefers-reduced-motion: reduce`.
- [x] Gunakan pergantian FAQ halus dan bersihkan listener/animasi saat keluar halaman. Pastikan tidak ada intro ganda saat navigasi bolak-balik.

**Lulus bila** scroll, klik pertama, navigasi keyboard dan pembukaan hash tetap lancar. Tidak ada hero lama yang berkedip, overlay tertinggal, atau intro kedua. Jika terjadi regresi, perbaiki batas loading dan kurangi gerak tambahan di konten terlebih dahulu.

### RB-07 · Verifikasi dan persiapan rilis

- [x] Jalankan dari `front/` secara terpisah, catat hasil dan bandingkan dengan RB-01. Gunakan `npm test`, `npm run lint`, `npx tsc --noEmit` dan `npm run build`. Periksa [panduan pengujian](../../testing/TESTING-GUIDE.md). *(Catatan: `npm test` 78/78 lulus, `tsc --noEmit` 0 error, `npm run build` lulus 45 rute, ESLint berkas terdampak 0 error/0 warning; `npm run lint` global masih memiliki 873 temuan lama di berkas luar lingkup beranda.)*
- [x] Uji hasil build pada 360, 768 dan 1440 px, mode terang dan gelap, pengguna tamu. Periksa urutan fokus, kontras, teks alternatif, menu dan FAQ. Pastikan tidak ada overflow horizontal. *(Uji akun login nyata & zoom 200% mendalam belum diuji dengan sesi produksi.)*
- [x] Ulangi matriks RB-05 (unit test `home-agenda.test.ts` & `public-catalog.test.ts` serta verifikasi live `/`) dan perpindahan lewat `/tentang`, `/galeri`, `/acara`, `/talent`, `/kolaborasi`, kembali ke `/`, serta `/#agenda`.
- [x] Periksa satu H1, canonical, metadata sosial, JSON-LD, dan HTML yang terbaca tanpa animasi. Catat bahwa rute `/` saat ini dirender dinamis (`ƒ /`) karena pembacaan cookie Supabase pada server client.
- [ ] Bandingkan minimal tiga pengukuran lab per versi pada kondisi perangkat, jaringan, data dan cache setara. Catat median, gambar terbesar dan pergeseran layout. Target lapangan p75 seluler mengikuti Fase 3, LCP ≤2,5 detik, INP ≤200 ms, CLS ≤0,1. Tandai hasil lab terpisah dari data lapangan yang belum tersedia. *(Belum dijalankan pengukuran Lighthouse/Core Web Vitals lab 3x per versi maupun data lapangan.)*
- [ ] Minta pengunjung baru menyebutkan aktivitas selain Open Mic, menemukan agenda, dan menjelaskan perbedaan ikut acara dengan menjadi anggota. Catat bagian yang membingungkan dan perbaiki sebelum rilis. *(Menunggu sesi uji pengguna eksternal.)*
- [ ] Tinjau izin konten, konfirmasi kesiapan AC-01 dan WA-02, catat bukti uji dan risiko tersisa. Perbarui status UX-01/UX-02 serta referensi komponen di panduan web hanya sesuai hasil nyata. Jangan gabungkan rilis dengan DM-02. *(Menunggu konfirmasi pemilik untuk izin materi, cerita anggota, dan keputusan header `y=0`.)*

**Lulus bila** pengujian teknis dan alur utama berhasil, temuan kritis ditutup, serta kesiapan rilis tercatat. Hasil yang masih menunggu data lapangan tetap ditandai menunggu.

## Pelacakan dan pemulihan

Saat implementasi, catat per paket tanggal, referensi perubahan, bukti uji sebelum dan sesudah, serta kendala. Tandai selesai hanya setelah kriteria paket terpenuhi. Pisahkan perubahan visual, sumber data dan gerak agar bisa dipulihkan sendiri-sendiri.

Jika tautan Acara atau pendaftaran rusak, informasi harga keliru, profil tanpa izin muncul, atau halaman lain terdampak, tahan rilis. Bila sudah tayang, pulihkan versi beranda terakhir yang terverifikasi lewat mekanisme deployment proyek. Periksa ulang rute terdampak dan data agenda. Jangan memulihkan database untuk perubahan tampilan ini.
