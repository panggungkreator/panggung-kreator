# Beranda Panggung Kreator

**Draf desain dan naskah · 25 Desember 2026 · Web komunitas, rute `/`**

Dokumen ini merangkum hasil diskusi untuk peninjauan desain. Belum ada perubahan aplikasi. Ruang lingkupnya hanya beranda. Lihat [panduan web](design-web.md) untuk halaman lain dan [PRD](../product/PRD.md) untuk konteks produk.

## Cerita yang ingin disampaikan

Seseorang mendengar nama Panggung Kreator dari teman atau melihat unggahan kegiatan. Saat membuka beranda, ia ingin tahu siapa yang akan ditemui, apa yang bisa dicoba, dan kapan bisa datang. Pengunjung yang sudah punya tujuan bisa langsung membuka **Acara** tanpa mengikuti seluruh cerita.

Panggung Kreator adalah komunitas pengembangan diri di Bandung. Public Speaking, Content Creation, dan Personal Branding mendapat ruang yang setara. Open Mic adalah salah satu cara berlatih berbicara. Pilih dokumentasi yang juga memperlihatkan orang bertukar ide, menyiapkan karya, atau menyimak masukan.

| Pertanyaan pengunjung | Bagian yang menjawab | Hubungan dengan bagian berikutnya |
|---|---|---|
| Komunitas apa ini? | [Pengenalan](#pengenalan) | Foto pembuka mengantar ke suasana pertemuan. |
| Kalau datang, aku akan bertemu siapa? | [Kehidupan komunitas](#kehidupan-komunitas) | Contoh interaksi memperlihatkan kemampuan yang bisa dilatih. |
| Aku ingin belajar apa? | [Tiga pilar](#tiga-pilar) | Pilihan minat mengarah ke contoh kegiatan. |
| Latihannya seperti apa? | [Bentuk kegiatan](#bentuk-kegiatan) | Setelah memahami formatnya, pengunjung bisa memilih jadwal. |
| Kapan aku bisa ikut? | [Agenda terdekat](#agenda-terdekat) | Pengunjung bisa langsung melihat detail atau membaca pengalaman anggota. |
| Bagaimana pengalaman orang lain? | [Cerita anggota](#cerita-anggota) | Pengalaman nyata memberi konteks untuk pertanyaan sebelum bergabung. |
| Apa yang harus aku siapkan? | [Cara bergabung dan FAQ](#cara-bergabung-dan-faq) | Tersedia jalur pendaftaran, agenda, dan kontak. |
| Bagaimana kalau ingin bekerja sama? | [Footer dan kolaborasi](#footer-dan-kolaborasi) | Arahkan ke halaman kerja sama dan kanal resmi. |

Nama bagian di dokumen membantu tim menelusuri rancangan. Di layar, tampilkan hanya judul dan naskah yang diperlukan. Teks dalam kurung siku adalah petunjuk pengisian data. Jangan tampilkan placeholder kepada pengunjung.

## Arah visual

Gunakan pendekatan editorial dengan foto dan tulisan yang memberi gambaran kehidupan komunitas. Biarkan skala judul, jarak, dan urutan baca membentuk hierarki. Hindari label kecil di atas judul (*eyebrow*), nomor bab dekoratif, ikon generik, deretan slogan berjalan, dan pembungkus kartu untuk setiap paragraf. Gunakan ikon hanya untuk tindakan yang memang terbantu olehnya, misalnya membuka menu atau memperluas jawaban.

### Referensi yang diadaptasi

| Sumber | Yang dipakai | Batas adaptasi |
|---|---|---|
| [Sums Lab](https://sumslab.com/) | Perbedaan skala tulisan, letak judul asimetris, perubahan fokus ketika halaman digulir | Pertahankan urutan baca alami. Pengunjung bebas melewati cerita. |
| [Babs Vakwerkhuis](https://babsvakwerkhuis.nl/) | Kedekatan antarmanusia dalam foto, pilihan aktivitas berdasarkan kebutuhan, navigasi yang meringkas saat digulir | Hindari menumpuk stiker, bayangan tebal, dan bentuk bergelombang di setiap bagian. |
| [PixelForce](https://pixelforce.com/) | Tujuan tombol mudah dikenali, navigasi konsisten, pengelompokan informasi | Hindari hero dua kolom berisi promosi dan tumpukan produk. |
| [Reytera](https://reytera.it/) | Satu objek atau adegan yang berubah untuk menjelaskan pilihan | Terapkan pada ilustrasi pilar. Tidak perlu pengalaman 3D atau animasi panjang sebelum konten terbaca. |

Referensi ditinjau pada desktop. Layout mobile dan durasi gerak di bawah adalah usulan untuk diuji saat prototyping.

### Tipografi, warna, dan ruang

| Elemen | Rekomendasi awal |
|---|---|
| Judul utama | Plus Jakarta Sans 800, 72–104 px desktop dan 40–56 px mobile. Coba Archivo Black untuk nama komunitas bila bentuk huruf tetap terbaca dalam dua baris. |
| Judul bagian | Plus Jakarta Sans 700–800, 36–48 px desktop dan 26–34 px mobile. Gunakan kapitalisasi kalimat. |
| Isi dan navigasi | Plus Jakarta Sans 400–500 untuk isi, 600–700 untuk navigasi dan tombol. Isi 16–18 px, tinggi baris sekitar 1,5. Batasi paragraf sekitar 60–70 karakter per baris di desktop. |
| Warna | Tinta `#111110`, teks pendukung `#575752`, kertas `#F1F0EB`, putih hangat `#F8F7F3`, putih `#FFFFFF`. Foto mempertahankan warna alami. |
| Aksen | Emas `#E2BC32` dengan teks gelap untuk tindakan utama atau pilihan aktif. Kuning muda `#FFF1B8` untuk bidang ilustrasi bila diperlukan. Latar gelap `#161615` hanya bila mendukung foto atau cerita. |
| Grid | Awali dengan 12 kolom di desktop dan 4 di mobile. Tepi mobile 20 px, jarak vertikal antarbagian 56–80 px di mobile dan 88–128 px di desktop. Sesuaikan ketika dua bagian berbagi foto. |
| Sudut | Bidang halaman dan panorama 0 px. Foto kecil 0–12 px, tombol 8–12 px, kartu agenda 12–16 px jika perlu, panel interaktif 16–20 px. |

**Ilustrasi garis tangan** berarti adegan SVG dengan garis organik, ujung membulat, dan tinta gelap. Gunakan aksen emas seperlunya. Jangan gunakan font tulisan tangan. Foto menunjukkan kejadian nyata, sedangkan ilustrasi membantu menjelaskan suatu aktivitas. Keduanya boleh tampil di bagian berbeda tanpa transisi yang memaksa satu media berubah menjadi media lain.

## Pembuka dan navigasi

**Referensi.** Ambil kesinambungan objek dari Reytera untuk intro. Navigasi mengikuti kejelasan PixelForce dan perubahan ukuran header Babs saat digulir.

**Desktop.** Tempatkan logo asli di kiri, tautan utama di tengah dan akses akun di kanan. Ketika pengunjung menggulir, rapatkan ruang vertikal header. Pertahankan akses langsung ke Acara. Hindari navigasi bab tambahan yang mengulang menu.

**Mobile.** Tampilkan logo, tautan Acara dan tombol Menu. Di dalam menu, pertahankan semua tujuan termasuk akses akun. Kembalikan fokus ke tombol Menu saat ditutup.

**Naskah dan tujuan.** Gunakan label yang sudah dikenal pengunjung.

| Label | Tujuan |
|---|---|
| Komunitas | `/tentang` |
| Acara | `/acara` |
| Talent | `/talent` |
| Kerja Sama | `/kolaborasi` |
| Membership | `/registration` |
| Masuk atau Profil saya | `/login` atau `/myprofile` sesuai sesi |

**Gerak dan loading.** Saat kunjungan pertama, tampilkan latar halaman dan bentuk asli logo. Jika aset memungkinkan, munculkan bentuk logo selama 200–600 ms, diikuti nama Panggung Kreator hingga 900 ms. Beralih ke hero dalam sekitar 300 ms. Jika logo hanya tersedia sebagai gambar utuh, cukup gunakan transisi opasitas. Gunakan nama brand saja, tanpa slogan pembuka atau persentase fiktif.

Tampilkan paling banyak sekali per sesi. Segera akhiri saat pengguna berinteraksi. Jangan menahan halaman yang sudah siap. Lewati intro untuk tautan langsung ke bagian tertentu dan preferensi pengurangan gerak. Saat data agenda dimuat, sisakan tempat sesuai bentuk daftar. Kegagalan memuat agenda tidak menghalangi bagian lain.

## Pengenalan

**Tujuan dan referensi.** Kenalkan nama, lokasi, dan kegiatan komunitas dalam satu pandangan. Gunakan skala judul Sums Lab dan kedekatan fotografi Babs.

**Desktop.** Letakkan nama komunitas selebar bidang editorial. Coba dua baris dengan kata “Kreator” sedikit menjorok. Deskripsi singkat dan tautan kegiatan berada di bawahnya. Mulai tampilkan bagian atas foto panorama dalam layar pertama. Pilih satu adegan yang menunjukkan interaksi kelompok. Biarkan foto membuka cerita di bagian berikutnya.

**Mobile.** Susun nama, deskripsi, tautan, lalu foto. Lepaskan inden apabila judul terpotong. Siapkan potongan gambar khusus yang mempertahankan wajah serta arah pandang peserta. Hindari teks di atas wajah.

**Gerak.** Munculkan judul per baris sekali selama 350–500 ms. Foto bisa melebar perlahan hingga tepi bidang ketika digulir. Di mobile tampilkan foto langsung pada ukuran akhir. Bila foto yang sesuai belum tersedia, pertahankan komposisi tipografis dan lanjutkan ke narasi.

**Draf naskah**

> # Panggung Kreator
>
> Komunitas pengembangan diri di Bandung untuk kamu yang ingin belajar berbicara di depan orang, membuat konten, dan membangun personal branding.

**Lihat kegiatan** menuju agenda di beranda. Bila agenda kosong, arahkan ke bagian bentuk kegiatan dan gunakan **Kenali kegiatan kami**.

## Kehidupan komunitas

**Tujuan dan referensi.** Tunjukkan apa yang terjadi ketika orang berkumpul. Ambil ritme paragraf Sums Lab dan pemilihan foto Babs.

**Desktop.** Lanjutkan panorama hero dengan satu paragraf lebar. Setelahnya, letakkan foto suasana kelompok dan satu detail interaksi pada ketinggian berbeda. Satu foto yang bercerita cukup jika foto kedua hanya mengulang adegan. Gunakan judul album dan tanggal asli sebagai keterangan bila membantu pembaca mengenali kegiatan.

**Mobile.** Selang-selingkan paragraf dan foto sesuai urutan cerita. Pertahankan keterangan tepat di bawah foto. Tautan galeri berada setelah dokumentasi.

**Gerak.** Ini momen animasi utama pertama. Alihkan perhatian dari paragraf ke foto saat halaman digulir. Gunakan perubahan opasitas ringan pada gambar, dengan teks tetap terbaca penuh. Hindari mengunci scroll atau menunggu tiap kata muncul. Di mobile cukup gunakan pergantian konten alami.

**Draf naskah tanpa judul tambahan**

> Di satu pertemuan, kamu bisa mendengarkan teman membawakan cerita. Saat giliranmu mencoba, kamu bisa bertanya bagian mana yang paling mereka ingat.
>
> Kalau kamu sedang menyiapkan konten, bawa idemu. Coba ceritakan dulu ke teman di sebelahmu sebelum mulai merekam.

Sesuaikan narasi dengan kegiatan yang didokumentasikan. Gunakan **Lihat galeri** menuju `/galeri`. Pertanyaan tentang minat belajar membuka bagian berikutnya.

## Tiga pilar

**Tujuan dan referensi.** Bantu pengunjung memilih minat. Adaptasi pilihan kebutuhan Babs dan hubungan antara objek dan penjelasan di Reytera.

**Desktop.** Letakkan judul di atas daftar tiga pilihan di kiri dan satu bidang ilustrasi di kanan. Buka satu penjelasan saat pertama dimuat. Ketiga nama pilar selalu terlihat dan memiliki bobot setara. Tandai pilihan aktif dengan ketebalan teks serta garis, sehingga status tetap jelas tanpa warna.

**Mobile.** Gunakan daftar yang bisa dibuka. Tempatkan penjelasan dan ilustrasi tepat di bawah pilihan aktif. Jangan meminta pengguna menggulir kembali ke atas untuk melihat hasil pilihannya.

**Gerak.** Ini momen animasi utama kedua. Ketika pengunjung memilih pilar, tampilkan teks segera. Gambar garis utama adegan selama 450–700 ms. Saat pengguna berganti pilihan dengan cepat, hentikan animasi sebelumnya. Bila ilustrasi belum tersedia, pertahankan daftar dengan penjelasan lengkap.

**Judul** — Apa yang ingin kamu pelajari?

| Pilihan | Draf penjelasan | Adegan SVG |
|---|---|---|
| Public Speaking | Coba buka presentasi dengan cerita pendek. Minta temanmu menceritakan kembali gagasan yang mereka tangkap. | Seseorang menjelaskan ide kepada kelompok kecil. Seorang teman menanggapi. |
| Content Creation | Punya ide video tapi bingung mulai dari mana? Susun adegan pembuka, lalu coba rekam dengan ponselmu. | Dua orang melihat sketsa adegan dan mengatur posisi kamera. |
| Personal Branding | Pilih satu karya yang ingin kamu kenalkan. Ceritakan peranmu di balik karya itu dan alasan kamu membuatnya. | Seorang anggota memperlihatkan hasil karya kepada teman yang sedang menyimak. |

Gunakan **Lihat bentuk kegiatannya** menuju bagian berikut. Hanya arahkan ke kegiatan spesifik bila kaitannya sudah diketahui. Jangan menyiratkan bahwa semua pilar selalu memiliki jadwal aktif.

## Bentuk kegiatan

**Tujuan dan referensi.** Jelaskan perbedaan pengalaman di tiap format. Gunakan pengelompokan informasi PixelForce dan interaksi pilihan Babs.

**Desktop.** Gunakan daftar nama kegiatan yang dipisahkan garis halus. Sediakan satu bidang foto bersama di samping daftar. Pilihan aktif membuka penjelasan singkat dan memperlihatkan dokumentasi yang sesuai. Beri ruang setara untuk setiap format. Jika hanya ada satu format, tampilkan langsung tanpa pemilih.

**Mobile.** Buka penjelasan dan foto di bawah nama kegiatan. Pastikan seluruh informasi dapat dijangkau dengan ketukan dan keyboard. Tanpa foto yang relevan, gunakan teks saja.

**Gerak.** Ganti foto dengan transisi opasitas 200–300 ms. Hover boleh memberi pratinjau tambahan. Klik atau ketuk menetapkan pilihan. Jika dua daftar interaktif berturut-turut terasa repetitif, pertahankan interaksi di pilar dan tampilkan seluruh deskripsi kegiatan secara statis.

**Judul** — Kegiatan kami

Pilih hanya format yang benar-benar diselenggarakan. Contoh ini menjelaskan format, bukan jadwal atau janji fasilitas.

| Format | Draf naskah |
|---|---|
| Sharing Session | Dengarkan pengalaman anggota lain dan tanyakan hal yang ingin kamu coba sendiri. |
| Workshop | Bawa topik yang ingin kamu kerjakan. Cek detail workshop untuk melihat tugas praktik dan perlengkapan yang dibutuhkan. |
| Open Mic | Coba bawakan cerita di depan teman-teman komunitas. Kalau baru pertama datang, kamu bisa menyimak dulu. |
| Kelas dan webinar | Pilih topik yang ingin kamu dalami. Di halaman acara, kamu bisa melihat siapa yang mengajar dan bagaimana kelas berlangsung. |
| Kolaborasi | Kenali proyek yang dikerjakan anggota bersama komunitas atau mitra lain. |

Tempatkan **Lihat jadwal** setelah daftar bila ada agenda. Jika agenda langsung terlihat di bawah daftar, gunakan judul agenda sebagai penghubung dan hilangkan tombol berulang.

## Agenda terdekat

**Tujuan dan referensi.** Bantu pengunjung menilai waktu, tempat, biaya, dan akses pendaftaran. Ikuti hierarki informasi dan tindakan utama PixelForce.

**Desktop.** Satu agenda dapat memakai poster di samping rincian. Untuk dua atau tiga acara, gunakan baris dengan tanggal di kiri, judul serta lokasi di tengah, harga dan tautan di kanan. Jika lebih banyak, prioritaskan tiga jadwal terdekat dan tautkan ke `/acara`. Urutkan sesuai waktu mulai. Pisahkan agenda mendatang dari dokumentasi acara lampau.

**Mobile.** Dahulukan tanggal dan jam beserta zona waktu, lalu judul, lokasi atau format daring, biaya, dan status. Jangan menyimpan informasi penting hanya dalam poster. Buat tautan detail mudah dijangkau tanpa hover.

**Gerak.** Pertahankan posisi teks ketika poster selesai dimuat. Cukup beri perubahan warna atau garis bawah saat tautan mendapat fokus. Hindari carousel otomatis untuk jadwal.

**Judul** — Agenda terdekat

> [Hari dan tanggal] · [Jam dan zona waktu]
>
> **[Nama acara]**
>
> [Venue dan kota atau format daring] · [Informasi biaya yang terverifikasi]
>
> Lihat detail acara

| Kondisi | Isi dan tindakan |
|---|---|
| Pendaftaran terbuka | **Lihat detail acara** menuju halaman acara yang dipilih. Gunakan **Daftar** hanya jika tautan langsung membuka pendaftaran. |
| Harga bervariasi | Tampilkan harga awal bila tersedia atau **Lihat pilihan tiket**. Jangan menganggap harga kosong berarti gratis. |
| Kuota habis atau pendaftaran berakhir | Tulis **Kuota penuh** atau **Pendaftaran ditutup** sesuai data. Pertahankan akses informasi acara. |
| Tidak ada jadwal yang diumumkan | “Jadwal berikutnya belum diumumkan.” Tawarkan **Lihat kegiatan sebelumnya** menuju galeri bila tersedia. Hilangkan ajakan daftar untuk acara kosong. |
| Data gagal dimuat | “Jadwal belum bisa ditampilkan.” Tawarkan **Coba lagi** jika ada mekanisme memuat ulang atau **Buka halaman acara**. |

Bagian ini sudah cukup untuk memuat webinar atau workshop yang aktif. Tambahkan informasi pembicara dan manfaat di halaman detail. Hindari mengulang acara yang sama dalam blok promosi terpisah.

## Cerita anggota

**Tujuan dan referensi.** Beri ruang untuk suara anggota setelah pengunjung melihat pilihan aktivitas. Adaptasi kedekatan foto Babs dengan ruang baca editorial Sums Lab.

**Desktop.** Pasangkan satu portrait dengan cerita singkat. Utamakan pengalaman spesifik, misalnya saat seseorang menerima masukan untuk video pertamanya. Tampilkan nama sesuai izin publikasi. Jika lebih dari satu cerita, beri kontrol **Cerita sebelumnya** dan **Cerita berikutnya**.

**Mobile.** Letakkan nama dan konteks dekat dengan foto, disusul kutipan. Jika anggota memilih tanpa foto, gunakan komposisi teks. Hindari foto orang lain sebagai pengganti.

**Gerak.** Cerita berganti hanya bila diminta. Gunakan transisi singkat sekitar 200 ms dan pertahankan fokus kontrol. Satu cerita tidak membutuhkan kontrol geser.

**Judul** — Cerita anggota

> [Kutipan asli tentang satu pengalaman yang diingat anggota.]
>
> [Nama yang disetujui], [konteks kegiatan atau karya]

Gunakan **Baca cerita lengkap** hanya bila ada halaman tujuan. Untuk anggota yang memiliki portofolio publik, **Lihat karya [nama]** dapat menuju profilnya. Jangan menganggap semua anggota terdaftar sebagai talent.

**Bahan wawancara.** Tanyakan “Apa yang kamu coba saat pertama datang?” dan “Masukan mana yang akhirnya kamu pakai?” Minta persetujuan atas kutipan dan foto sebelum diterbitkan. Jika bahan belum ada, lewati bagian ini dan sambungkan agenda ke cara bergabung. Jangan mengarang testimoni atau angka pencapaian.

## Cara bergabung dan FAQ

**Tujuan dan referensi.** Bedakan orang yang ingin ikut satu kegiatan dan orang yang ingin menjadi anggota. Gunakan bahasa yang akrab seperti Babs dengan pilihan tindakan yang jelas seperti PixelForce.

**Desktop.** Tempatkan penjelasan singkat dan satu tombol utama di sisi kiri. Susun pertanyaan di kanan dengan pemisah tipis. Harga dan pilihan paket lengkap tetap berada di halaman pendaftaran.

**Mobile.** Tampilkan pengantar dan tindakan terlebih dahulu, lalu daftar pertanyaan. Seluruh baris pertanyaan dapat diketuk. Jika memakai tanda tambah atau kurang, perlakukan sebagai petunjuk buka dan tutup, bukan ornamen.

**Gerak.** Buka jawaban selama 180–250 ms tanpa menggeser fokus. Sediakan status terbuka dan tertutup yang terbaca oleh pembaca layar.

**Draf naskah**

> **Mau ikut kegiatan kami?**
>
> Pilih acara yang kamu minati dan cek syarat pesertanya. Kalau ingin bergabung sebagai anggota, kamu bisa melihat pilihan keanggotaan dan biayanya sebelum mendaftar.

Tombol **Lihat pilihan keanggotaan** menuju `/registration`. Tautan pendamping **Cari acara** menuju `/acara`. Saat pendaftaran anggota ditutup, prioritaskan **Cari acara** dan tampilkan status yang benar.

| Pertanyaan | Draf jawaban |
|---|---|
| Aku masih pemula. Mulai dari mana? | Pilih topik yang ingin kamu coba. Di detail acara, cek apakah ada pengalaman atau persiapan khusus yang dibutuhkan. |
| Harus jadi anggota dulu? | Syarat peserta mengikuti masing-masing acara. Untuk kelas yang menerima tamu, kamu bisa mendaftar langsung lewat halaman kelas. |
| Kalau datang ke Open Mic, harus langsung tampil? | Kamu bisa datang untuk menyimak dulu. Kalau ingin mencoba tampil, tanyakan cara mengambil giliran kepada panitia. |
| Di mana kegiatannya berlangsung? | Cek lokasi di halaman acara yang kamu pilih. Untuk kelas daring, ikuti petunjuk akses pada konfirmasi pendaftaran. |
| Berapa biaya keanggotaan? | Kamu bisa melihat harga dan manfaat setiap pilihan di halaman pendaftaran anggota. |

Periksa jawaban terhadap ketentuan acara yang berlaku sebelum tayang. Jika ada paket yang menyertakan keanggotaan, jelaskan pada detail paket dan saat pendaftaran. Arahkan persoalan tiket, pembayaran, dan akses grup ke bantuan yang relevan agar FAQ beranda tetap singkat.

## Footer dan kolaborasi

**Tujuan dan referensi.** Sediakan jalur untuk mitra dan kontak komunitas. Ambil pengelompokan tautan yang jelas dari PixelForce.

**Desktop.** Tempatkan identitas komunitas dan kontak di satu sisi, tautan eksplorasi serta jalur mitra di sisi lain. Jika ada proyek nyata yang siap ditampilkan, sisipkan satu contoh tepat sebelum footer dengan nama mitra dan bentuk kerja sama.

**Mobile.** Urutkan identitas, kontak, tautan utama, kerja sama, dan kebijakan. Gunakan nama kanal resmi sebagai tautan. Jangan membuat deretan ikon sosial tanpa keterangan.

**Gerak.** Footer statis. Beri garis bawah saat tautan mendapat fokus atau diarahkan kursor. Hindari deretan logo berjalan.

**Draf naskah**

> **Panggung Kreator**
>
> Komunitas pengembangan diri di Bandung.
>
> Ingin mengadakan kegiatan bersama Panggung Kreator?
>
> Lihat pilihan kerja sama

Tautkan **Lihat pilihan kerja sama** ke `/kolaborasi`. Ambil kontak dan kanal dari informasi resmi terbaru. Gunakan **1 Stage, 1 Progress** sekali di dekat identitas jika masih dibutuhkan. Hilangkan blok mitra jika materi belum tersedia.

## Pemetaan terhadap beranda saat ini

Pemetaan ini membantu peninjauan [susunan halaman](../../front/app/%28community%29/page.tsx) dan [komponen beranda](../../front/components/community/home/). Nama komponen menjelaskan sumber yang perlu diperiksa saat desain diterapkan kelak.

| Bagian yang ada | Perlakuan dalam usulan |
|---|---|
| HeroSplitSection | Susun ulang menjadi nama komunitas, deskripsi, akses kegiatan, dan panorama. |
| StorySection dan PortfolioGallerySection | Hubungkan narasi dengan album aktual. Pertahankan akses ke galeri dan hindari pengulangan foto yang sama. |
| Tiga pilar dan bentuk kegiatan | Bedakan kemampuan yang dipelajari dengan format latihan. Jadikan pilihan pilar interaksi utama. |
| AdaptiveAgendaSection | Pertahankan perilaku sesuai jumlah acara. Bedakan kondisi kosong, gagal, dan pendaftaran ditutup. |
| TalentSection | Hubungkan cerita dengan portofolio jika relevan. Akses direktori tetap tersedia melalui navigasi. |
| MembershipSection dan HomeFaqSection | Tempatkan menjelang akhir. Pertahankan akses pendaftaran dari navigasi. |
| CollaborationShowcase | Tampilkan dekat footer jika ada bukti kerja sama yang siap tayang. |
| ChapterDock | Lepaskan dari rancangan awal. Gunakan navigasi utama untuk akses langsung. |

## Pemeriksaan sebelum desain disetujui

- Minta pengunjung baru menjelaskan apa yang dilakukan komunitas setelah melihat layar pertama. Periksa apakah mereka mengenali minat selain public speaking.
- Uji jalur langsung menuju jadwal dan jalur membaca cerita hingga pendaftaran. Pastikan tombol keanggotaan dan pendaftaran acara mengarah ke tujuan yang berbeda.
- Tinjau desktop dan mobile dengan judul acara panjang, foto vertikal, satu agenda, banyak agenda, serta kondisi tanpa agenda dan tanpa testimoni.
- Pastikan semua teks terbaca tanpa animasi. Saat pengguna mengurangi gerak, lewati intro, tampilkan SVG lengkap, matikan gerak berbasis scroll, dan ubah pilihan secara langsung.
- Uji keyboard, fokus yang terlihat, urutan baca, kontras warna dan potongan foto. Beri deskripsi untuk foto yang menyampaikan informasi. Ilustrasi yang hanya mengulang teks tidak perlu dibacakan lagi.
- Konfirmasi izin foto, kutipan, jadwal, biaya, syarat peserta, dan kanal resmi. Hapus seluruh placeholder sebelum publikasi.
- Jangan menampilkan peta Stage, skor latihan, promosi produk mendatang, atau fitur yang belum tersedia. Tinjau ulang ketika pengalaman itu sudah dapat digunakan anggota.
