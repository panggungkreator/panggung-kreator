# Anggaran website dan gamifikasi Panggung Kreator (Dimentori) v1

Perkiraan:

| Kebutuhan | Estimasi |
|---|---:|
| Dana awal untuk domain setahun dan sewa server bulan pertama | **Rp343.566** |
| Biaya rata-rata per bulan kalau kita menyimpan rekaman 300 peserta | **Rp188.045** |
| Sisa dari anggaran Rp200.000 per bulan | **Rp11.955** |

## 1. Yang perlu kita bayar di awal

| Komponen | Biaya |
|---|---:|
| Domain panggungkreator.com selama satu tahun | Rp181.166 |
| Rocket VPS 2 untuk bulan pertama | Rp145.000 |
| Cadangan untuk pajak server (12%) | Rp17.400 |
| **Total dana awal** | **Rp343.566** |


Di awal, kita masih bisa pakai kuota gratis untuk menyimpan rekaman.

## 2. Berapa yang keluar tiap bulan?

Misalnya, kita sudah menyimpan rekaman dari 300 peserta. Selama jumlah dan ukuran rekamannya tetap, kita perlu menyiapkan sekitar **Rp172.945 per bulan** atau perkiraan **Rp200.000 - Rp. 250.000 (perkiraan kasar)** untuk sewa server dan penyimpanan.

Domain sudah kita bayar di awal. Kalau biaya setahun itu kita bagi rata per bulan, hitungannya jadi seperti ini.

| Komponen | Biaya per bulan |
|---|---:|
| Server dan cadangan pajak | Rp162.400 |
| Penyimpanan rekaman | Rp10.545 |
| Domain tahun pertama (dibulatkan) | Rp15.100 |
| **Rata-rata per bulan** | **Rp188.045** |

Anggaran ini belum termasuk honor mentor, biaya pengembangan aplikasi, dan biaya transaksi pembayaran.

## 3. Berapa banyak ruang yang kita butuhkan untuk rekaman?

Peserta yang menyelesaikan semua latihan punya 25 rekaman, termasuk tes awal. Supaya hemat kuota, rencananya aplikasi akan memperkecil ukuran rekaman sebelum mengunggahnya, kalau HP peserta mendukung.

Kita perlu coba dulu di beberapa HP. Dengan ukuran file di bawah ini, mentor harus tetap bisa mendengar suara dan melihat ekspresi peserta dengan jelas.

| Jenis rekaman | Jumlah per peserta | Target ukuran per file | Total |
|---|---:|---:|---:|
| Audio, termasuk tes awal | 13 | 1 MB | 13 MB |
| Video | 12 | 10 MB | 120 MB |
| **Total per peserta** | **25** | | **133 MB** |

Kalau tiap peserta memakai 133 MB, rekaman 300 peserta akan menghabiskan sekitar 39,9 GB. Cloudflare R2 memberi kuota gratis 10 GB, jadi kita cukup bayar sekitar 30 GB.

Dengan tarif US$0,0185 per GB per bulan dan perkiraan kurs Rp19.000 per dolar AS, biaya penyimpanannya sekitar **Rp10.545 per bulan**. Tarif ini berlaku untuk pelanggan baru mulai Januari 2027.

Biayanya bisa naik kalau kita terus menyimpan rekaman angkatan sebelumnya atau ukuran video ternyata lebih besar dari target. Kita juga masih mengandalkan kuota gratis untuk data member dan pengiriman email.
