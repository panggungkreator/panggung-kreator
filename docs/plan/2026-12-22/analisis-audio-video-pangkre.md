# Analisis audio dan video untuk latihan Panggung Kreator

Peserta ingin mengetahui bagian latihan yang perlu diperbaiki tanpa mengganggu kelancaran rekaman di HP. Rencana ini melanjutkan [diskusi produk dan arsitektur](nama-dan-arsitektur-pangkre.md) serta [blueprint latihan](../../product/BLUEPRINT-PANGKRE.md).

## Ruang lingkup

- Member Panggung Kreator memakai akun lama tanpa daftar ulang.
- Rancang analisis suara dan video dengan umpan balik waktu nyata. Tentukan informasi yang berguna selama rekaman dan setelahnya.
- Bandingkan pemrosesan di perangkat dan layanan dengan kuota gratis, termasuk cara membagi rekaman untuk dianalisis dan kebutuhan RAG atau LangChain.
- Pertahankan privasi rekaman. Blueprint menempatkan penilaian akhir pada mentor. Peran analisis otomatis dalam latihan masih perlu disepakati.

## Rekomendasi produk untuk pilot

Usulan ini masih perlu disepakati. Gunakan **Dimentori by Panggung Kreator** agar peserta mengenali akun yang dipakai. Mulai dengan mahasiswa dan member dewasa berusia 18 tahun ke atas. Sebelum menerima anak, siapkan verifikasi wali dan pencabutan izin.

Buka enam Stage bagi member aktif dengan indikator lokal tanpa biaya tambahan. Uji satu penilaian mentor sebagai bagian paket kelas atau add-on. Ini mengubah usulan sebelumnya yang membatasi latihan gratis sampai Stage 1, serta perlu diselaraskan dengan janji penilaian di setiap paket pada blueprint. Pisahkan status selesai latihan dan status dinilai mentor.

## Usulan arsitektur hybrid

Mulai dari [alur penggunaan](alur-pengguna-pangkre.md) dan [struktur sistem serta teknologi](arsitektur-sistem-pangkre.md). Untuk akses 24 jam, rekomendasinya web mobile-first dengan validator dan analisis dasar Python di VPS. Penempatan ini menunggu keputusan biaya dan hasil uji beban.

Lihat [rancangan backend analisis](backend-analisis-pangkre.md) untuk alur kerja, pembagian kuota, cache, pemilihan mesin dan target uji. Usulan terbaru memprioritaskan transkripsi pada komputer tim melalui whisper.cpp. Groq menjadi cadangan jika peserta menyetujui pemrosesan eksternal.

Saat peserta merekam presentasi satu menit, indikator volume tetap berfungsi meski jaringan terputus. Setelah menekan Stop, peserta dapat memutar ulang bagian yang ditandai sambil menunggu transkrip opsional. Hasil otomatis berupa petunjuk latihan. Mentor tetap menentukan nilai kemampuan.

| Tahap | Alat dan aliran data | Jika ada kendala |
|---|---|---|
| Masuk dan merekam | Modul Next.js di /latihan memeriksa sesi Supabase, hak dan izin. Browser membagi satu MediaStream ke MediaRecorder dan jalur analisis lokal. Pilih format dengan MediaRecorder.isTypeSupported(). | Jika perangkat menolak akses atau format tidak tersedia, tawarkan unggah berkas dengan analisis setelah rekaman. |
| Suara langsung | AudioWorklet menghitung energi dan puncak sinyal. Worker menggabungkan sampel menjadi frame untuk Silero VAD, lalu menandai rentang bicara dan jeda berdasarkan waktu rekaman. Kalibrasi terhadap kebisingan awal. | Jika model lambat, pertahankan meter volume. Hindari melabeli jeda sebagai kesalahan karena jeda bisa disengaja. |
| Video langsung | Uji MediaPipe Face Landmarker di worker pada 3–5 frame per detik untuk memantau posisi wajah. Buang frame analisis setelah diproses. | Turunkan frekuensi atau matikan analisis video jika HP panas atau rekaman tersendat. Jangan menyimpulkan kepercayaan diri dari ekspresi. |
| Setelah Stop | Tampilkan ringkasan lokal dan penanda waktu. Untuk kiriman, server menerbitkan izin unggah singkat ke R2 privat. Validasi objek sebelum mengesahkan progres di Supabase. | Simpan status unggah terpisah dari analisis. Coba ulang dengan ID kiriman yang sama agar progres tidak ganda. |
| Transkripsi opsional | Antrean di Postgres menyimpan ID rekaman dan status. Worker memeriksa izin terbaru, mengambil audio saja dari berkas dengan FFmpeg bila perlu, lalu menjalankan whisper.cpp atau, dengan izin, Groq Whisper dengan bahasa Indonesia. Simpan hasil bertimestamp dan versi analisis. | Jika kuota habis, tampilkan hasil lokal dan status tertunda. Batasi percobaan ulang, batalkan saat izin dicabut dan jangan menghambat Stage berikutnya. |

**Cara membagi data.** Potongan MediaRecorder berguna untuk mengalirkan byte rekaman. Masing-masing belum tentu bisa didekode sendiri. Gunakan jam audio untuk penanda waktu karena [interval pengiriman browser bisa meleset](https://developer.mozilla.org/en-US/docs/Web/API/MediaRecorder/dataavailable_event). Untuk misi pendek, transkripsikan audio utuh sekali. Jika melebihi batas layanan, potong di jeda bicara, simpan posisi awal setiap segmen dan gabungkan timestamp ke linimasa asli.

**RAG dan LangChain.** Pengukuran sinyal, deteksi aktivitas suara (VAD) dan transkripsi cukup untuk pilot. Petakan temuan ke tips per misi dengan aturan sederhana. Pertimbangkan [RAG](https://docs.langchain.com/oss/python/langchain/retrieval) bila peserta perlu mencari penjelasan dari banyak modul mentor beserta sumbernya. LangChain opsional untuk mengatur proses tersebut.

## Batas gratis dan privasi

Angka dokumentasi per 22 Desember 2026. Kuota tersisa pada akun proyek, biaya worker dan performa perangkat belum diverifikasi.

| Kandidat | Batas atau konsekuensi |
|---|---|
| [R2 Standard](https://developers.cloudflare.com/r2/pricing/) | 10 GB-bulan, 1 juta operasi kelas A dan 10 juta kelas B per bulan. Usulan utama untuk media. Server memeriksa pemilik atau penugasan mentor sebelum menerbitkan URL baca singkat. |
| [Supabase Free](https://supabase.com/pricing) | Storage 1 GB dan [maksimum 50 MB per objek](https://supabase.com/docs/guides/storage/uploads/file-limits). Pertahankan Auth, hak akses dan metadata di Supabase. |
| [Groq Whisper](https://console.groq.com/docs/speech-to-text) | [Batas gratis](https://console.groq.com/docs/rate-limits) per model per organisasi mencakup 30 menit audio per jam, 120 menit per hari, 10 permintaan per menit dan 100 per hari. Maksimum 25 MB per berkas pada paket gratis. |
| [whisper.cpp](https://github.com/ggml-org/whisper.cpp) | Alternatif lokal tanpa kuota API. Tiny multilingual sekitar 75 MiB untuk unduhan dan 273 MB memori menurut proyek. Uji setelah rekaman pada HP sasaran. |

**Simulasi 100 peserta.** Enam ujian per orang dengan total 4,5 menit audio pada 64 kbps dan 6 menit video pada 1,5 Mbps memerlukan sekitar 6,97 GB untuk satu angkatan. Jika disimpan satu bulan penuh, ini masih di bawah kuota R2 yang belum dipakai. Jika seluruh misi dan tes awal disimpan sesuai simulasi [dokumen sebelumnya](nama-dan-arsitektur-pangkre.md), kebutuhan menjadi 25,3 GB. Pilihan berkas yang disimpan memengaruhi fitur perbandingan progres.

Transkripsi 1.050 menit membutuhkan sedikitnya sembilan hari kuota gratis satu model. Pada tarif Turbo US$0,04 per jam, biaya audio sekitar US$0,70 sebelum percobaan ulang, hosting dan konversi. Jangan menjanjikan transkrip seketika untuk satu kelas serentak.

**Privasi.** Minta persetujuan terpisah sebelum memproses audio di luar aplikasi. Verifikasi [Zero Data Retention Groq](https://console.groq.com/docs/your-data) dan jelaskan [telemetri MediaPipe](https://github.com/google-ai-edge/mediapipe#privacy-notice). Saat rekaman dihapus, hapus juga audio sementara, transkrip dan penanda terkait. URL yang sudah diterbitkan bisa digunakan sampai kedaluwarsa.

## Hal yang perlu dibuktikan

- Bandingkan rekaman tanpa analisis dengan mode hybrid di Safari iPhone dan Chrome Android. Ukur keterlambatan indikator, frame terlewat, panas dan audio terputus. Uji layar terkunci serta jaringan putus.
- Bandingkan penanda “eee”, “em” dan “anu” dengan anotasi mentor. [Whisper dapat menghilangkan kata pengisi](https://platform.openai.com/docs/guides/speech-to-text). Tampilkan kandidat yang bisa diputar ulang dan ukur temuan keliru serta yang terlewat sebelum memakai hitungannya.
- Simulasikan kiriman satu kelas bersamaan. Pastikan kuota habis tidak menggagalkan kiriman, akses mentor tetap terbatas dan pembatalan izin menghentikan pekerjaan tertunda.

## Pertanyaan terbuka

1. Apakah tim memiliki komputer yang bisa menjalankan validator dan worker selama jam layanan? Berapa CPU, RAM dan GPU yang tersedia?
2. Apa yang perlu diketahui peserta saat masih berbicara, dan apa yang cukup muncul saat memutar ulang?
3. Masalah bicara dan video mana yang paling penting dideteksi dalam bahasa Indonesia?
4. Apakah rekaman boleh diproses oleh penyedia eksternal? Berapa peserta, menit latihan dan batas biaya pilot?
5. Nama, hak member, biaya mentor dan kelompok usia mana yang akan dipilih untuk pilot?
