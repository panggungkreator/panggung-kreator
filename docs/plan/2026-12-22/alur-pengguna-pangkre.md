# Alur penggunaan Dimentori by Panggung Kreator

Usulan pilot berdasarkan [blueprint](../../product/BLUEPRINT-PANGKRE.md) dan [brief analisis](analisis-audio-video-pangkre.md). Nama, rute, paket dan indikator masih usulan. Member lama menggunakan akun yang sama. Indikator otomatis membantu latihan, sedangkan mentor menilai kemampuan.

## 1. Dari akun member ke latihan pertama

```mermaid
flowchart TD
    A[Buka /latihan] --> B{Sesi valid?}
    B -->|Belum| C[Masuk lewat Panggung Kreator]
    C -->|Berhasil| A
    B -->|Ya| D{Ada hak latihan?}
    D -->|Belum| E[Aktifkan kode kelas atau lihat riwayat]
    E -->|Kode sah| D
    D -->|Ya| F{Tes awal sudah sah?}
    F -->|Belum| G[Pilih fokus dan periksa persetujuan]
    G -->|Izin lengkap| H[Rekam perkenalan satu menit]
    H -->|Kiriman sah| I[Peta Stage]
    F -->|Sudah| I
    I --> J[Lanjut ke tugas berikutnya]
```

- **Member aktif.** Usulan awal memberi akses enam Stage secara otomatis. Member dengan sesi aktif langsung melihat langkah berikutnya. Login yang kedaluwarsa kembali ke halaman asal setelah autentikasi. Jika profil gagal dimuat, tampilkan pemulihan akun tanpa membuat identitas kedua.
- **Peserta kelas.** Tautkan kode ke akun yang sama. Tampilkan masa berlaku, Stage yang terbuka dan apakah paket mencakup penilaian. Jika kode sudah dipakai akun yang sama, tampilkan akses yang ada.
- **Sebelum merekam.** Pilih fokus, misalnya mengurangi “eee”. Jelaskan siapa yang dapat memutar rekaman dan cara menghapusnya. Tawarkan izin terpisah untuk transkripsi eksternal. Menolak cloud tetap memungkinkan latihan lokal. Pilot diusulkan untuk usia 18 tahun ke atas. Jika anak dilibatkan kelak, blokir rekam dan unggah hingga izin wali terverifikasi.
- **Tes awal.** Usulan memakai audio agar peserta dapat mulai tanpa kamera. Simpan sebagai pembanding. Setelah validasi, Stage 1 terbuka tanpa menunggu mentor atau laporan AI.

## 2. Satu putaran latihan

| Stage | Format | Contoh tugas | Petunjuk saat merekam |
|---|---|---|---|
| 1 · On Air | Audio | Membuka siaran radio | Volume dan timer |
| 2 · Golden Voice | Audio | Membaca iklan acara | Volume dan puncak sinyal |
| 3 · The Storyteller | Audio | Menceritakan pengalaman organisasi | Timer dan durasi jeda |
| 4 · On Camera | Video | Membawakan berita | Posisi wajah dalam bingkai |
| 5 · Penghidup Suasana | Video | Membuka acara sebagai MC | Bingkai dan volume |
| 6 · Penggerak | Video | Mengajak sponsor mendukung kegiatan | Timer dan bingkai |

```mermaid
flowchart TD
    A[Baca materi dan target misi] --> B[Rekam atau pilih berkas]
    B --> C[Putar ulang]
    C -->|Ulangi| B
    C -->|Pakai rekaman| D[Cek Mandiri untuk misi]
    D --> E[Kirim dan tunggu validasi]
    E -->|Media rusak| B
    E -->|Sah| F[Progres tersimpan]
    F --> G[Buka tugas berikutnya]
    F --> H[Laporan dasar dan penanda waktu]
    H --> I[Transkrip opsional memperbarui laporan]
```

1. **Mulai.** Baca naskah dan durasi target. Aplikasi hanya meminta mikrofon pada Stage 1–3. Untuk Stage video, pilih kamera atau galeri. Izin dan akses dicek lagi sebelum setiap pengiriman.
2. **Tinjau.** Tekan Stop untuk memutar hasil di HP. Pilih Rekam ulang atau Gunakan rekaman. Cek Mandiri berlaku untuk misi latihan. Tes awal dan Ujian Panggung langsung ke konfirmasi kirim.
3. **Kirim.** Lihat persentase unggahan, lalu status “Memeriksa rekaman”. Setelah valid, misi 1 membuka misi 2, misi 2 membuka misi 3 dan misi 3 membuka Ujian Panggung. Ujian sah membuka Stage berikutnya atau menyelesaikan Stage 6.
4. **Pelajari satu perbaikan.** Contoh laporan “Ada jeda 3 detik sebelum penutup.” Ketuk **Putar 00:18–00:21**, dengarkan konteks, lalu coba latihan penutup. Peserta dapat melanjutkan tanpa menunggu transkrip.
5. **Pantau progres.** Tampilkan skor ketuntasan terpisah dari nilai mentor. Usulan per Stage adalah 60 poin dari tiga misi, 30 dari ujian dan 10 dari seluruh Cek Mandiri. Tampilkan badge, streak serta pemutar tes awal dan rekaman terbaru bertopik sama bila tersedia.

## 3. Dari ujian keenam ke penilaian mentor

```mermaid
sequenceDiagram
    participant P as Peserta
    participant S as Sistem
    participant A as Admin
    participant M as Mentor
    P->>S: Kirim ujian keenam
    S-->>P: Enam Stage selesai setelah validasi
    alt Hak penilaian tersedia
        S->>A: Buat satu tugas dengan enam ujian
        A->>M: Tetapkan mentor
        M->>S: Buka fokus dan enam rekaman
        M->>S: Simpan draf lalu terbitkan nilai dan saran
        S-->>P: Beri tahu hasil tersedia di aplikasi
    else Belum ada hak penilaian
        S-->>P: Tampilkan riwayat dan opsi aktivasi
    end
```

**Admin** menyiapkan versi materi, tiga misi dan satu ujian per Stage, rubrik, kode kelas, hak penilaian dan mentor. Sebelum publikasi, periksa pratinjau di HP. Setelah kelas mulai, pantau kiriman tertunda, kapasitas mentor dan kegagalan validasi. Akses rekaman untuk dukungan memerlukan wewenang dan catatan audit.

**Mentor** membuka antrean tugasnya, melihat fokus peserta, memutar enam ujian dan mengisi rubrik per aspek. Skala 1–5 dan target 2×24 jam sejak tugas siap merupakan usulan. Mentor menyimpan draf, mengecek kelengkapan, lalu menerbitkan satu rangkuman berisi kekuatan, perbaikan dan latihan lanjutan. Komunikasi tetap di aplikasi.

**Peserta** menerima notifikasi tanpa tautan media publik. Hasil hanya terlihat setelah diterbitkan. Jika hak penilaian diaktifkan belakangan, sistem memeriksa ulang enam ujian dan membuat tugas hanya jika belum pernah ada untuk penyelesaian tersebut. Paket yang menjanjikan penilaian harus langsung mengaktifkan hak itu.

## 4. Ketika proses terhenti

| Situasi | Yang dilihat peserta | Tindakan sistem |
|---|---|---|
| Mikrofon atau kamera ditolak | Petunjuk izin dan pilihan unggah | Jangan mulai merekam. |
| Koneksi putus saat unggah | “Lanjutkan unggahan” | Lanjutkan bagian yang tersimpan. Jika berkas lokal hilang, minta pilih ulang. |
| Validator tidak aktif | “Berkas diterima, menunggu pemeriksaan” | Simpan ID dan antrekan kembali. Jangan beri skor sebelum validasi. |
| Kuota AI habis | Laporan dasar tersedia, transkrip belum tersedia | Pertahankan progres. Jangan tampilkan angka nol untuk hasil yang belum dihitung. |
| Akses kedaluwarsa | Riwayat sesuai masa simpan dan tombol aktivasi | Tahan kiriman baru, pertahankan progres untuk perpanjangan. |
| Ujian dihapus saat dinilai | Peringatan dampak sebelum konfirmasi | Usulan menangguhkan tugas dan meminta pengganti. Cabut akses dan hapus salinan terkait. |

Lihat [struktur sistem dan pembagian tanggung jawab](arsitektur-sistem-pangkre.md) untuk implementasi yang diusulkan.
