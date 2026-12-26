# Talent komersial, latihan member, migrasi domain dan bukti bisnis

| Atribut | Nilai |
|---|---|
| **Tanggal** | 2026-12-23 |
| **Urutan** | `04` — Spesifikasi **Fase 4–5 & Jalur Paralel** (TA-01–02, GA-01–02, DM-01–02) |
| **Prasyarat** | **TA-01:** validasi absensi & consent · **GA-01:** akses member · **DM-01–02:** paralel, rilis terpisah dari redesign (`UX-01–02`) |
| **Status** | Draf, belum diimplementasikan |
| **Navigasi** | [Plan umum](../IMPLEMENTATION-PLAN.md) · ← [`03` Acara, pembayaran & beranda](2026-12-23-03-acara-pembayaran-beranda.md) · [Roadmap & status](2026-12-23-01-ekosistem-komunitas.md) · [Simulasi workflow Talent](2026-12-23-04-workflow-talent.html) |

## TA-01 · Bedakan member, talent dan klien (Fase 4)

**Koreksi audit sidebar · 23 Desember 2026.** Pemeriksaan baca-saja Supabase produksi: grup dan item aktif dari privilege_groups dan privilege_items menurut sort_order. [Layout admin](../../../front/app/(admin)/admin/layout.tsx) menambahkan Dashboard, mengganti Confirmation menjadi Payment dan menyaring hak can_view operator. Ini konfigurasi umum, bukan tampilan akun tertentu. Menu statis hanya cadangan.

| Grup | Item setelah penyesuaian label di kode |
|---|---|
| DATA CENTER | Member, Payment, Affiliate Payout |
| AKADEMI | Packages, Voucher, Mentoring, Resources |
| KOMUNITAS | Event, Venue, Partner, Feedback |
| ANALYTICS | Revenue |
| SYSTEM | Admin Users, Activity Logs |

**Usulan pilot — tanpa entri sidebar baru.** [Coba workflow interaktif](2026-12-23-04-workflow-talent.html). Pilih Data Center → Member, lalu gunakan dua tab. Ini rancangan, bukan fitur yang sudah aktif.

- **Data Member:** pertahankan [halaman dan modal yang ada](../../../front/app/(admin)/admin/members/MembersClient.tsx) untuk identitas, kontak, status akun dan jawaban onboarding. Tidak menambah bagian panjang di modal ini.
- **Publikasi Talent:** hanya profil yang mengikuti publikasi, bukan salinan seluruh member. Tampilkan satu baris: nama panggung dan layanan | demo utama | hadir 90 hari | status dan alasan | aksi. Contoh: Rani · MC | 1 demo | 5 hadir | Menunggu | Tinjau. Buka pratinjau singkat sesuai tampilan publik, bukan modal biodata. Jika perlu, tautkan ke akun asal sesuai hak akses. Kontak, pembayaran dan rekap onboarding tidak ditampilkan.
- **Pengaturan** di tab Publikasi Talent berisi dua sakelar global independen, bawaan OFF. Batasi aksi dan pembacaan data di server, jangan mewariskan izin pengaturan dari izin melihat Member. Simpan waktu, pelaku, nilai lama dan baru.
- **Alur:** member melengkapi karya dan izin di profil pribadi → sistem memeriksa kelayakan → bila approval OFF langsung tayang, bila ON admin meninjau → pengunjung melihat profil di /talent. Tanpa izin, profil tidak tampil publik. Jika karya kurang, berikan arahan ke member, bukan tugas approval admin. Jeda publikasi tidak menonaktifkan akun.
- **Batas fase:** baru pertimbangkan modul terpisah saat tim menangani permintaan klien, jadwal dan transaksi. Objek kerja saat itu adalah booking, bukan biodata. Lokasi modul masa depan belum diputuskan.

| Sakelar | OFF (awal) | ON |
|---|---|---|
| Wajib persetujuan admin | Profil yang memenuhi syarat dan diizinkan pemilik langsung terbit | Pengajuan baru masuk filter Menunggu di tab Publikasi Talent. Admin meninjau dari pratinjau |
| Komisi booking | Tanpa potongan atau pembagian pendapatan | Aturan komisi berlaku untuk kesepakatan baru saja; memerlukan modul booking dan tarif valid |

Sakelar komisi ditampilkan nonaktif dengan penjelasan selama modul booking belum tersedia. Tidak ada ketergantungan antara kedua sakelar. Saat keduanya tersedia, uji empat kombinasi, termasuk komisi ON dengan approval OFF. Pastikan nilai bertahan setelah muat ulang.

**Kelayakan usulan:** member aktif, izin publikasi dari pemilik, data wajib lengkap dan minimal satu karya. Izin pemilik selalu diperlukan, berbeda dari persetujuan admin. Jangan otomatis menerbitkan profil lama hanya karena memiliki username. Kehadiran menentukan urutan, bukan syarat minimum pada pilot.

1. Tandai acara yang benar-benar kegiatan mingguan. Jangan menghitung semua workshop, acara batal, pendaftaran tanpa hadir atau duplikat. Hitung jumlah ID acara unik per member berdasarkan tanggal acara WIB.
2. Terapkan filter layanan klien lalu urutkan frekuensi hadir menurun dalam 90 hari terakhir (usulan), kehadiran terbaru, kemudian ID stabil. Contoh: Rani hadir 5 kali mengungguli Dika 3 kali. Frekuensi bukan nilai kemampuan bicara.
3. Agregasi dan paginasi di server. Gunakan daftar kolom publik eksplisit pada daftar maupun detail. Batasi pembacaan data sumber menurut peran. Jangan menampilkan nomor WA, email, nominal, riwayat hadir atau catatan admin kepada publik.
4. Uji profil anonim, URL langsung, duplikasi check-in, penarikan izin, koreksi absensi dan pergantian periode. Admin dapat melihat alasan profil tidak muncul.

**Media:** gunakan kembali [API portfolio](../../../front/app/api/member/portfolio/route.ts) dan pengalaman yang ada setelah audit izin. Catat pemilik, jenis media, sumber, judul, urutan, thumbnail, ukuran, izin karya, status moderasi dan tanggal penarikan. Awali dengan foto terkompresi dan tautan demo YouTube/Vimeo yang disetujui. Tautan unlisted bukan penyimpanan privat. Jangan ambil rekaman latihan tanpa izin baru.

Simpan berkas asli secara privat, layani turunan yang sudah disetujui. Validasi tipe, ukuran, kepemilikan dan hak penggunaan; hapus metadata lokasi. Usulan pilot: satu foto utama, enam foto karya, tiga tautan demo per talent. Uji penggantian, penghapusan turunan dan cache. Sebelum unggah video langsung, ukur GB tersimpan, menit tonton, biaya transcode dan bandwidth per talent aktif. Tetapkan batas biaya serta retensi berkas ditolak dan tidak terpakai.

### Persetujuan opsional di pratinjau publikasi

Saat ON, tampilkan filter Menunggu dan aksi Setujui, Minta revisi atau Tolak beserta alasan. Catat keputusan dan beri tahu pemilik. Saat OFF, sembunyikan antrean dan aksi persetujuan. Jeda publikasi dan penarikan izin tetap tersedia pada kedua mode.

Usulan transisi: OFF → ON mempertahankan profil yang sudah terbit; pengajuan baru atau perubahan substantif perlu ditinjau sebelum versi baru tayang. ON → OFF tampilkan jumlah pengajuan tertunda dan minta konfirmasi sebelum menerbitkan yang memenuhi syarat. Jangan menerbitkan otomatis profil ditolak, perlu revisi, dijeda atau tanpa izin.

**Lulus:** profil layak langsung terbit saat OFF; saat ON pengajuan baru tidak tampil hingga disetujui admin. Member tidak bisa menyetujui diri sendiri. Jeda atau penarikan izin menghapus tampilan publik termasuk URL detail.

## TA-02 · Booking gratis dahulu, komisi kemudian

**Booking (usulan lanjutan).** Catat organisasi, kontak, jenis kebutuhan, waktu, lokasi, durasi, audiens, anggaran dan izin dihubungi. Alur: brief → kualifikasi → shortlist → konfirmasi talent dan klien → jadwal disepakati → pekerjaan selesai → tutup. Catat PIC, waktu dan alasan batal/ditolak. Cegah bentrok jadwal.

**Pilot tanpa komisi:** layanan perantara Panggung Kreator gratis. Honor talent bila ada disepakati langsung dengan klien, bukan pendapatan komunitas. Tidak ada potongan, tagihan jasa, pembagian saldo atau kewajiban mencatat pelunasan melalui platform. Uji satu booking selesai dan satu batal tanpa entri komisi.

**Member → Publikasi Talent → Pengaturan → Komisi booking.** Admin yang diberi izin dapat mengaktifkan atau mematikan komisi langsung. Sebelum ON, wajib isi dasar hitung, tarif dan tanggal efektif. Kunci versi aturan pada penawaran yang disetujui kedua pihak. Perubahan atau penonaktifan tidak mengubah kesepakatan lama.

- Saat aktif, tambahkan penawaran → kontrak/DP → pelunasan → persetujuan pembagian → pembayaran talent → rekonsiliasi. Pisahkan ledger dari referral membership. Catat nilai kontrak, pajak, biaya, pengembalian, bagian talent dan jasa komunitas.
- Uji aktivasi dan penonaktifan tanpa perubahan retroaktif, akses tanpa izin ditolak, pembatalan dan pembayaran ulang tanpa duplikasi. Tarif belum ditetapkan.

## GA-01 · Teleprompter sebagai latihan pertama (Fase 5)

Ambil mekanisme [blueprint](../../product/BLUEPRINT-PANGKRE.md), bukan seluruh produk pendidikan. [CuePrompter](https://cueprompter.com/) adalah referensi fungsi. Rekomendasi pilot: latihan penuh untuk member; demo publik tanpa simpan dapat diuji kemudian sebagai kanal akuisisi. Tidak perlu paket langganan belajar baru.

**Contoh:** pilih “Perkenalan 60 detik” → tulis atau tempel naskah → atur durasi → latihan → refleksi → coba di Open Mic. Sediakan mode bebas dan contoh pembuka MC, pitching ide, storytelling.

- Kontrol ukuran huruf, lebar kolom, jarak baris, kontras, kecepatan, mirror, hitung mundur, fullscreen, mulai/jeda, ulang dan lompat paragraf. Estimasi durasi = jumlah kata ÷ target kata per menit. Bedakan estimasi dan waktu aktual.
- Pratinjau HP potret/lanskap, tombol sentuh dan keyboard. Kecepatan bisa diubah saat berjalan tanpa melompat. Bila fullscreen tidak tersedia, gunakan mode fokus. Tidak memerlukan mikrofon atau kamera.
- Naskah privat; mulai dengan penyimpanan lokal opsional dan tombol hapus. Jelaskan bahwa data tidak ikut pindah domain. Simpan riwayat minimal bila disetujui: jenis latihan, durasi, waktu selesai dan refleksi, bukan isi naskah di analitik.
- **Lulus:** selesaikan dua sesi dengan pengaturan berbeda, jeda/lanjut dan rotasi layar tanpa kehilangan posisi. Keluar sebelum selesai tidak menambah progres. Pengiriman ulang tidak menggandakan sesi.

## GA-02 · Dari latihan ke panggung

| Stage adaptasi | Latihan yang bisa dicoba | Bukti perkembangan |
|---|---|---|
| Kelancaran | Perkenalan 60 detik | Cek mandiri: selesai tanpa mengulang dari awal |
| Vokal | Baca satu paragraf dengan dua intonasi | Catatan perbedaan yang dirasakan |
| Storytelling | Cerita pengalaman pertama di panggung | Pembuka, konflik dan penutup terisi |
| Ekspresi | Bawakan pesan dengan dua karakter | Refleksi pilihan ekspresi |
| Interaksi | Latihan memberi pertanyaan ke audiens | Coba di acara dan catat respons |
| Persuasi | Pitch program dalam 90 detik | Umpan balik rekan atau mentor bila tersedia |

Mulai dengan satu siklus: latihan mandiri → refleksi → tampil terverifikasi MC → tentukan fokus berikutnya. Badge “Berani Tampil” memerlukan bukti tampil, bukan sekadar hadir. “Konsisten” dapat diuji dengan latihan pada tiga minggu berbeda dalam empat minggu, bukan login harian. Sediakan jalur mandiri bagi member luar kota tanpa mengklaim bukti tampil. Tidak ada poin dari pembelian.

Pisahkan progres penyelesaian dari nilai kompetensi mentor. Jangan memakai poin sebagai penentu booking. Uji sesi duplikat, koreksi bukti tampil dan member tanpa akses acara. Rekaman, asesmen mentor, akun pelajar serta izin wali tetap mengikuti [kajian aplikasi latihan terpisah](../2026-12-22/nama-dan-arsitektur-pangkre.md).

## DM-01 dan DM-02 · panggungkreator.com (Jalur Paralel)

**Persiapan paralel, rilis terpisah.** Belum ada tanggal tetap. Pilih host kanonis apex atau www setelah inventaris; jangan mematikan domain lama. Usulan pertahankan domain dan redirect setidaknya 12 bulan, idealnya lebih lama untuk QR dan tautan lama.

| Tahap | Checklist dan bukti |
|---|---|
| Inventaris | Konfirmasi registrar, DNS, TLS, apex/www, admin, akademi dan host lain yang benar-benar aktif. Catat URL lama → baru, env, link absolut, email, QR, referral, cache, analitik dan pemilik tiap integrasi. Simpan baseline trafik organik serta halaman terindeks. |
| Persiapan | Pusatkan konfigurasi host. Pasang DNS/TLS dan allowlist untuk kedua domain. Tinjau Supabase Site URL, redirect login/reset, OAuth provider, cookie domain, CORS dan origin tepercaya. Cookie antar-domain tidak berpindah; siapkan login ulang. Bila domain pengirim email berubah, validasi SPF/DKIM/DMARC dan MX. |
| Uji sebelum pindah | Verifikasi kedua properti Search Console. Uji login semua peran, tautan email lama, tiket, QR, referral, Mayar return dan webhook dengan transaksi uji. Pertahankan penerima webhook lama selama transisi, jangan mengandalkan redirect POST. Pastikan deduplikasi lintas host. |
| Cutover | Bekukan perubahan besar. Untuk halaman publik pasang redirect permanen satu langkah dengan path dan parameter relevan. Perlakukan callback, tautan bertoken dan endpoint API secara khusus. Perbarui canonical, metadata sosial, structured data, robots, sitemap dan link internal. Kirim sitemap baru dan Change of Address bila memenuhi syarat. |
| Observasi | Uji URL populer, status 404, loop, login dan pembayaran saat rilis, hari berikutnya, minggu pertama lalu mingguan. Bandingkan klik, impresi dan indeks per host; jangan menjanjikan ranking tetap. |
| Pemulihan | Jika login utama gagal, webhook tidak diterima atau terjadi salah host, hentikan perpindahan. Pulihkan konfigurasi host dan routing sebelumnya, hindari redirect balik yang membuat loop, pertahankan kedua penerima pembayaran dan rekonsiliasi transaksi tertunda. Uji prosedur sebelum rilis. |

## Bukti untuk pitch deck

### Contoh pencatatan laporan acara dan membership (usulan, bukan menu aktif)

**Simulasi, bukan data produksi.** Pilih periode WIB, kelas, moda dan checkbox membership saat pendaftaran. Contoh kelas K-01, kuota 30, tiket Rp75.000, checkbox aktif. Klik angka agregat untuk melihat daftar bukti sesuai hak akses. Sumber utama adalah status bisnis di server, bukan klik tombol.

| Waktu WIB (contoh) | ID peserta / pesanan | Peristiwa yang disimpan | Sumber |
|---|---|---|---|
| 2 Jan 09.00 | P01 / O01 | Pendaftaran dikirim; nonmember, termasuk membership | Form tersimpan |
| 2 Jan 09.04 | P01 / O01 | Pembayaran Rp75.000 terverifikasi | Settlement Mayar |
| 2 Jan 09.04 | P01 / O01 | Tiket dikonfirmasi | Sistem tiket |
| 2 Jan 09.05 | P01 / O01 | Membership baru aktif, sumber kelas K-01 | Aktivasi akun |
| 2 Jan 09.06 | P01 / O01 | Undangan WA terkirim, belum membuktikan join | Status penyedia |
| 9 Jan 10.00 | P01 / O01 | Hadir | Check-in valid |

Catat ID peristiwa unik, waktu, ID kelas, pendaftaran, peserta pseudonim, pesanan bila ada, status member **sebelum** daftar, checkbox saat checkout, sumber dan nominal bila relevan. Gunakan kunci deduplikasi per tindakan bisnis agar webhook berulang tidak menambah angka. Pisahkan log akses terbatas dari laporan agregat. Untuk kunjungan anonim gunakan ID pengunjung yang diizinkan, bukan nomor WA.

**Ringkasan simulasi K-01 setelah acara:** 100 pengunjung unik terukur, 25 pendaftar unik, 20 tiket lunas dan terkonfirmasi, 16 hadir. Dari 20 peserta terkonfirmasi, 8 sudah member dan 12 nonmember. Sebanyak 11 aktivasi berhasil, 1 perlu ditindaklanjuti.

| Indikator | Perhitungan | Interpretasi |
|---|---|---|
| Konversi kunjungan ke pendaftaran | 25 / 100 = 25% | Minat menjadi pendaftaran |
| Penyelesaian pembayaran | 20 / 25 = 80% | Periksa 5 pesanan yang belum selesai |
| Keterisian | 20 / 30 = 66,7% | 10 kursi tidak terisi |
| Kehadiran | 16 / 20 = 80% | 4 peserta terkonfirmasi tidak hadir |
| Keberhasilan aktivasi otomatis | 11 / 12 = 91,7% | 1 kegagalan operasional, bukan penolakan peserta |
| Penerimaan tiket bruto | 20 × Rp75.000 = Rp1.500.000 | Sebelum biaya dan refund; jangan dihitung lagi sebagai penjualan membership |

Untuk kelas gratis, pembayaran tidak berlaku. Untuk kelas tanpa membership, aktivasi otomatis tidak berlaku. Laporkan “Tidak berlaku”, bukan 0%. Uji laporan dengan memutar ulang webhook, memeriksa satu aktivasi gagal dan mencocokkan total dengan daftar tiket serta pembayaran.

### Indikator lintas program

Hipotesis: acara mendatangkan peserta, membership mempertahankan kebiasaan latihan, dan agensi mengubah keterampilan menjadi pekerjaan berbayar. Uji tiap hubungan secara terpisah. Bangun pencatatan sejak AC-01, bukan setelah investor meminta data.

| Pertanyaan | Ukuran dan sumber | Waktu tinjau |
|---|---|---|
| Apakah ada permintaan? | Peserta unik terkonfirmasi ÷ pengunjung unik detail acara; kursi terisi ÷ kapasitas. Pisahkan gratis dan berbayar. Sumber: analitik dan pesanan | Per acara |
| Apakah mereka hadir dan kembali? | Hadir unik ÷ terkonfirmasi; peserta yang hadir kembali dalam 90 hari ÷ peserta pertama dengan observasi penuh 90 hari. Gunakan check-in valid | Bulanan |
| Apakah hak membership terpenuhi? | Aktivasi baru berhasil ÷ nonmember terkonfirmasi pada kelas dengan checkbox aktif. Pisahkan pembelian langsung; aktivasi otomatis bukan minat beli sukarela | Per kelas |
| Apakah onboarding berhasil? | Undangan terkirim terkonfirmasi ÷ pengiriman yang dicoba; laporkan tanpa izin, gagal dan join terverifikasi secara terpisah | Mingguan |
| Apakah member berlatih? | Member yang kembali menyelesaikan latihan pada hari 7–13 ÷ pengguna latihan pertama dengan observasi 14 hari. Pantau juga jumlah yang kemudian tampil | Mingguan |
| Apakah redesign membantu? | Klik CTA per section ÷ pengunjung yang melihat section; lanjutkan hingga aktivasi, tiket atau brief sah. Bandingkan periode dan sumber trafik sebanding | Sebelum/sesudah |
| Apakah pilot talent diminati? | Jumlah profil tayang dan permintaan masuk. Ukur waktu persetujuan hanya saat approval ON. Setelah booking tersedia, catat brief layak, booking dan pekerjaan selesai. Komisi OFF berarti tidak ada potongan | Bulanan |
| Setelah komisi aktif, apakah talent menghasilkan pendanaan? | Nilai kontrak, jasa diterima, biaya langsung, margin kontribusi dan hak talent terbayar. Sumber: ledger dan bukti pelunasan | Bulanan |

Gunakan ID internal, bukan nomor WA atau isi naskah, dalam analitik. Keluarkan data uji, deduplikasi pesanan dan laporkan refund. Untuk bundel, alokasikan pendapatan sekali saja. Tampilkan periode, ukuran sampel dan sumber; penyebut nol berarti belum ada data. Tetapkan target bisnis setelah pilot, bukan dari angka simulasi.

**Urutan narasi investor:** masalah yang dialami calon pembicara → demonstrasi perjalanan satu peserta berizin → bukti permintaan dan retensi → model pendapatan kelas, membership dan jasa agensi → biaya serta margin → hambatan yang dapat diselesaikan dengan pendanaan. Pisahkan capaian aktual, eksperimen dan proyeksi. Jangan memproyeksikan pendapatan berulang dari membership sebelum skema penagihannya mendukung.
