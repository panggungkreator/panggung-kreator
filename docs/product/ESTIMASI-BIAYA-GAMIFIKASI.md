# Anggaran gamifikasi Panggung Kreator

Riset 28 Desember 2026 untuk peluncuran Januari 2027. Acuan produk [GAMIFIKASI](GAMIFIKASI.md), [arsitektur](../plan/2026-12-22/arsitektur-sistem-pangkre.md) dan [simulasi rekaman](../plan/2026-12-22/nama-dan-arsitektur-pangkre.md).

**Keputusan awal yang disarankan** — beli domain satu tahun, uji 30 peserta serentak dengan komputer tim, lalu sewa VPS bulanan saat latihan dibuka sepanjang hari. Untuk kelas berbayar reguler, pilih D jika mulai dari nol atau C bila Vercel Pro sudah dibayar komunitas. Keduanya memakai layanan produksi yang sama jika hosting sudah tersedia.

## Uang yang perlu disiapkan

Pilihan A untuk satu kelas. B–E memakai beban yang sama, 100 peserta baru per bulan selama 12 bulan. Biaya bulanan di bawah tidak termasuk domain. Total tahunan sudah termasuk domain dan pertumbuhan penyimpanan. Harga layanan selain domain sebelum pajak tambahan, kurs kartu dan pemakaian di atas kuota. Angka tahunan dibulatkan ke rupiah.

| Pilihan | Biaya tetap per bulan | Bulan 1 | Bulan 12 | Tahun pertama |
|---|---:|---:|---:|---:|
| A · Uji 30 orang sekali | Rp0 | Rp0 | Rp0 | Rp181.166 |
| B · VPS + Supabase Free | Rp209.000 | Rp214.624 | Rp312.341 | Rp3.342.605 |
| C · VPS + Supabase Pro | Rp684.000 | Rp689.624 | Rp787.341 | Rp9.042.605 |
| D · C + Vercel Pro | Rp1.064.000 | Rp1.069.624 | Rp1.167.341 | Rp13.602.605 |
| E · D + Resend Pro | Rp1.444.000 | Rp1.449.624 | Rp1.547.341 | Rp18.162.605 |

- **A** memakai web yang sudah ditanggung, Supabase Free, R2 Free, Resend Free dan komputer tim. Sebanyak 30 × 253 MB = 7,59 GB. Saat komputer mati, validasi tertunda dan peserta bisa menunggu untuk lanjut. Jika memakai subdomain lama, tambahan tunai bisa Rp0. Listrik dan waktu tim tetap terpakai.
- **B dan C** menghitung biaya tambahan bila hosting komersial sudah tersedia. Alternatif hemat untuk B adalah menjalankan Next.js dan validator di VPS yang sama. Uji RAM dan CPU dulu karena keduanya bisa saling memperlambat dan ikut mati saat server bermasalah. Tim mengurus pembaruan keamanan, TLS, deployment dan pemulihan. Jika memakai Vercel Pro baru dengan Supabase Free, B menjadi Rp7.902.605 setahun.
- **C** menambah backup basis data harian dan mengurangi risiko proyek berhenti karena tidak aktif. Bila Supabase Pro dan hosting sudah dibayar serta kapasitas tersedia, tambahan tunainya kembali setara B.
- **D** memisahkan web dari pemrosesan media. Siapkan sekitar **Rp15,65 juta** untuk tahun pertama termasuk cadangan 15% atas estimasi. Jika seluruh berkas terus disimpan, tahun kedua sekitar Rp14,94 juta sebelum cadangan dengan tarif tetap dan domain Rp237 ribu. Satu VPS masih bisa gagal. Pantau antrean, siapkan prosedur restart dan uji pemulihan.
- **E** hanya diperlukan jika pengiriman email serentak melampaui batas gratis. Misalnya 100 email izin wali dan 100 email aktivasi pada hari yang sama. Bila cukup dengan notifikasi aplikasi dan email bertahap, hemat Rp4,56 juta per tahun dengan D.

## Komponen dan dasar harga

Kurs anggaran Rp19.000/US$, dibulatkan dari [JISDOR](https://www.bi.go.id/en/statistik/informasi-kurs/jisdor/default.aspx) 23 Desember 2026 sebesar Rp18.442. Cek tagihan aktual sebelum membeli karena paket aktif, pemakaian layanan komunitas dan pajak tiap akun belum diketahui.

| Komponen | Harga dan batas |
|---|---|
| [Hostinger .com](https://www.hostinger.com/id/domain) | Sesuai tangkapan layar panggungkreator.com, Rp159.900 + ICANN Rp3.313 + privasi Rp0 + pajak Rp17.953 = **Rp181.166** untuk 1 tahun. Perpanjangan dasar Rp209.900. Siapkan sekitar Rp237 ribu jika ICANN sama dan pajak 11%. Subdomain latihan tidak perlu registrasi kedua. |
| [Biznet Gio NEO Lite MS 4.2](https://www.biznetgio.com/product/neo-lite) | Rp209.000/bulan tanpa kupon, 2 vCPU, RAM 4 GB, SSD 60 GB. Dasar tabel B–E. Domain dan VPS pertama Rp390.166 sebelum pajak VPS dan biaya lain. |
| [Hostinger KVM 2](https://www.hostinger.com/id/hosting-vps) | 2 vCPU, RAM 8 GB, NVMe 100 GB. Rp155.900/bulan **dibayar Rp3.741.600 di muka untuk 24 bulan**. Dengan domain Rp3.922.766 sebelum pajak VPS. Perpanjangan Rp232.900/bulan untuk 24 bulan. |
| [Vercel](https://vercel.com/pricing) | Pro mulai US$20/bulan untuk satu pengguna berbayar. [Hobby hanya untuk penggunaan pribadi nonkomersial](https://vercel.com/legal/terms). Cek paket web sebelum memasukkan bootcamp berbayar. |
| [Supabase](https://supabase.com/pricing) | Free maksimal 2 proyek aktif, basis data 500 MB per proyek, egress 5 GB, bisa dijeda setelah seminggu tidak aktif. Siapkan backup mandiri. Pro US$25/bulan termasuk satu proyek, backup harian 7 hari. Proyek dev kedua di organisasi Pro mulai tambahan US$10 atau Rp190 ribu/bulan. |
| [Resend](https://resend.com/pricing) | Gratis 3.000 email/bulan, maksimal 100/hari termasuk penggunaan lain di akun yang sama. Pro US$20 untuk 50.000/bulan tanpa batas harian tersebut. |

Selama 24 bulan pertama Hostinger menghemat Rp1.274.400 dibanding Biznet harga normal jika dipakai penuh. Nilai prabayar baru terlampaui setelah 18 tagihan bulanan Biznet. Untuk D, mengganti Biznet dengan Hostinger menurunkan biaya rata-rata Rp53.100/bulan, tetapi kas keluar tahun pertama naik menjadi sekitar Rp14,84 juta karena VPS tahun kedua ikut dibayar. Cek promo dan pajak di checkout.

## Rekaman dan analisis

Satu peserta menuntaskan 6 Stage × (3 misi + 1 ujian) dan tes awal audio. Dengan 13 audio × 1 MB dan 12 video × 20 MB, total 253 MB. Asumsi seluruh angkatan sudah mengunggah sejak awal bulan dan masih bisa memutar rekaman setelah masa aktif habis. Tidak ada duplikat, salinan hasil konversi, backup media atau rekaman ulang dalam hitungan. Ukur ukuran video asli dari Android dan iPhone sebelum menetapkan batas.

[Cloudflare R2 Standard](https://developers.cloudflare.com/r2/pricing/) memberi 10 GB-bulan, 1 juta operasi tulis kelas A dan 10 juta operasi baca kelas B per bulan gratis, tanpa biaya transfer keluar R2. Tarif baru US$0,0185/GB-bulan mulai 1 Januari 2027 untuk pelanggan baru, dan 15 Maret 2027 untuk pelanggan lama yang memenuhi syarat. Tabel memakai tarif baru sepanjang tahun dan kuota gratis utuh.

| Skenario | GB tersimpan | R2 per bulan |
|---|---:|---:|
| 100 peserta sekali, semua rekaman | 25,3 | Rp5.624 |
| 600 peserta kumulatif | 151,8 | Rp49.913 |
| 1.200 peserta kumulatif | 303,6 | Rp103.341 |
| 2.400 peserta kumulatif | 607,2 | Rp210.197 |

Rumus bulanan = pembulatan ke atas dari maksimum(0, GB rata-rata − 10) × Rp351,50. Total bulan 1–12 sekitar Rp653.439. Satu angkatan 100 orang yang disimpan setahun hanya Rp67.488. Jika hanya menyimpan 6 ujian, [simulasi sebelumnya](../plan/2026-12-22/analisis-audio-video-pangkre.md) sekitar 6,97 GB per 100 orang. Tambahkan tes awal dan rekaman terbaru untuk perbandingan. Tetapkan masa simpan bersama tim sebelum menghapus riwayat.

- Unggah dan putar langsung melalui URL sementara R2 privat setelah pemeriksaan izin. Batasi akses ke peserta terkait, mentor penilai dan admin berwenang. Sediakan izin wali untuk peserta di bawah 18 tahun dan mekanisme hapus. Backup Supabase tidak mencadangkan objek R2. Anggarkan salinan terpisah bila diperlukan dan ikut hapus sesuai kebijakan.
- Skor, badge, streak, kode kelas dan antrean mentor memakai aplikasi dan Postgres. Validasi serta analisis dasar memakai CPU tanpa GPU atau konversi video penuh. Uji 30 unggahan bersamaan, waktu tunggu, RAM dan pemutaran di Safari iPhone serta Chrome Android sebelum mengunci kontrak.
- Mentor menentukan nilai. Transkripsi opsional bisa memakai whisper.cpp di komputer tim. Dengan izin pemrosesan eksternal, [Groq Whisper Turbo](https://console.groq.com/docs/model/whisper-large-v3-turbo) US$0,04/jam × 1.050 menit ujian ÷ 60 = **Rp13.300 per 100 peserta** sebelum pengulangan. Tidak masuk tabel.

## Biaya di luar infrastruktur

**Mentor.** Jika 100 peserta selesai tiap bulan, 10,5 menit pemutaran ujian dan 4,5 menit untuk skor serta komentar per orang memerlukan 25 jam. Contoh honor Rp50.000/jam menghasilkan Rp1,25 juta/bulan atau Rp15 juta/tahun. Jika semua selesai serentak, target 2 × 24 jam memerlukan pembagian beban, misalnya 3 mentor masing-masing sekitar 4 jam 10 menit per hari selama dua hari. Honor dan waktu ulasan perlu disepakati.

**Pembayaran.** Tahap 1 memakai kode kelas. Untuk tahap 2, [Mayar Starter](https://mayar.id/pricing) mencantumkan platform kelas online atau membership 4%, bootcamp 3%, ditambah QRIS 0,7% atau VA Rp4.000. Contoh membership Rp100.000 via QRIS dipotong Rp4.700 jika ditanggung penyelenggara, sebelum pajak lain. Verifikasi kategori produk pada akun.

Belum termasuk pengembangan, dukungan teknis, listrik, internet tim, produksi materi, lisensi audio, WhatsApp berbayar, domain lama, backup media tambahan dan biaya transaksi aktual.
