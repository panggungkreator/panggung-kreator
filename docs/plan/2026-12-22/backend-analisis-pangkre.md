# Backend analisis latihan audio dan video

Rancangan pilot untuk [brief analisis](analisis-audio-video-pangkre.md). Angka kinerja di bawah adalah target uji. Kapasitas mesin lokal dan kuota akun aktual belum diukur.

**Pengalaman peserta.** Setelah menekan Stop, peserta bisa langsung memutar rekaman. Setelah unggahan valid, progres tersimpan meski transkripsi tertunda. Laporan menampilkan satu temuan utama, bukti yang bisa diputar dan satu latihan berikutnya. Nilai akhir tetap milik mentor.

> Contoh ilustratif — **Putar 00:18–00:21** · Ada jeda 3 detik sebelum ajakan penutup. Jika jeda itu tidak disengaja, coba ulangi dua kalimat terakhir dengan satu tarikan napas sebelum ajakan.

## 1. Strategi optimasi menurut prioritas

| Prioritas | Mekanisme | Dampak yang diuji |
|---|---|---|
| 1 | Pisahkan rekaman, validasi kiriman dan analisis. Sisihkan kapasitas CPU untuk validasi. | Gangguan AI tidak menghambat pemutaran atau pembukaan Stage. |
| 2 | Hitung volume, jeda dan durasi secara lokal. Pilih tips dari rubrik misi yang ditinjau mentor. | Laporan dasar tetap ada dengan nol panggilan AI eksternal. |
| 3 | Pakai ulang hasil per tahap. Simpan transkrip terpisah dari laporan. | Mengubah rubrik hanya memicu penyusunan ulang laporan. |
| 4 | Pilih mesin transkripsi berdasarkan izin, kuota dan antrean. Muat model lokal sekali saat worker mulai. | Mengurangi waktu muat model dan pemborosan kuota. |
| 5 | Potong audio hanya saat diperlukan. Kirim ringkasan fakta terbatas ke model bahasa opsional. | Rekaman pendek cukup satu permintaan. Setiap saran bisa ditelusuri ke bukti. |

**RAG dan LangChain belum diperlukan.** Pilih rubrik melalui ID misi dan versinya. Tambahkan pencarian dokumen jika peserta membutuhkan kutipan dari banyak materi. Hindari rantai beberapa prompt untuk satu laporan. Jika bahasa templat terasa kaku, uji satu tahap penyuntingan lokal melalui Ollama dengan model kecil yang mendukung bahasa Indonesia. Bandingkan dengan templat melalui penilaian buta mentor sebelum mengaktifkannya.

## 2. Alur dari HP ke laporan

```mermaid
flowchart TD
    A[HP merekam atau memilih berkas] --> B[Putar ulang dan lihat indikator lokal]
    A --> C[Next.js memeriksa sesi dan izin]
    C --> D[HP mengunggah langsung ke R2 privat]
    D --> E[Validasi media dan transaksi Supabase]
    E -->|Valid| F[Progres tersimpan dan tugas masuk antrean]
    E -->|Gagal| G[Tampilkan alasan dan coba lagi]
    F --> H[Worker lokal menghitung metrik dasar]
    H --> I[Peserta melihat laporan dasar]
    H --> J[Transkripsi opsional]
    J -->|Bukti valid| K[Perbarui laporan yang sama]
    J -->|Tidak tersedia| I
```

1. **Tangkap input.** Sebelum merekam, cek izin dan usia. Browser memakai MediaRecorder, AudioWorklet dan VAD untuk pratinjau. Untuk video, uji posisi wajah pada 3–5 frame per detik. Matikan sampling jika rekaman tersendat. Berkas galeri melewati tahap indikator langsung.
2. **Terima kiriman.** API Next.js membuat ID kiriman, menetapkan batas durasi dan ukuran per misi, lalu memberi URL unggah privat berumur pendek. Setelah transfer, permintaan finalisasi mengembalikan HTTP 202 dan ID status. UI menampilkan “Memeriksa rekaman” sampai validasi selesai.
3. **Validasi dan simpan.** Proses validator lokal memakai ffprobe dan uji dekode dengan batas CPU, memori dan waktu. Cocokkan objek, durasi, codec dan ukuran. Periksa ulang izin dan urutan Stage. Dalam satu transaksi Postgres, sahkan kiriman, perbarui progres dan buat tugas analisis unik. File rusak tidak memajukan Stage.
4. **Hitung bukti.** Worker Python pada mesin milik tim mengambil tugas melalui koneksi keluar. FFmpeg mengekstrak audio mono 16 kHz untuk VAD dan transkripsi. Ukur puncak sinyal sebelum normalisasi. Simpan rentang waktu relatif dalam milidetik. Untuk video, proses jalur audio yang sama. Indikator kamera di HP hanya petunjuk lokal. Jangan simpulkan emosi atau karisma.
5. **Terbitkan hasil dasar.** Pilih maksimal tiga temuan relevan dengan misi. Simpan ID bukti, rentang waktu, nilai, satuan, ID tips dan versi rubrik. Jika suara tidak cukup jelas, beri petunjuk memperbaiki rekaman. Hindari mengarang skor.
6. **Perkaya secara opsional.** Tambahkan tempo dari jumlah kata dibagi durasi rekaman dalam menit dan kandidat kata pengisi bertimestamp. Cek timestamp terhadap durasi sumber. Tampilkan kandidat yang bisa dikoreksi karena Whisper bisa menghilangkan “eee”. Jika transkrip gagal, jangan tampilkan nol kata pengisi.
7. **Kirim pembaruan.** UI membaca status dengan sesi member dan RLS setiap 2 detik, lalu setiap 10 detik setelah 30 detik. Hentikan saat tab tersembunyi atau status final. Saat dibuka kembali, ambil versi terbaru tanpa mengulang tugas. Perbarui kartu tanpa menggeser posisi pemutaran. Mentor menilai secara terpisah.

### Pemilihan mesin transkripsi

```mermaid
flowchart TD
    A[Transkripsi diminta dan diizinkan] --> B{Cache masih sah?}
    B -->|Ya| C[Gunakan transkrip tersimpan]
    B -->|Tidak| D{Worker lokal siap dan antrean pendek?}
    D -->|Ya| E[whisper.cpp multilingual]
    D -->|Tidak| F{Izin cloud dan kuota tersedia?}
    F -->|Ya| G[Groq Whisper Turbo hanya audio]
    F -->|Tidak| H[Antre lokal dengan batas waktu]
    H -->|Kedaluwarsa| I[Pertahankan laporan dasar]
    H -->|Siap| E
    E --> J[Validasi timestamp dan gabungkan bukti]
    G --> J
    C --> J
```

**Batas lokal.** Jalankan validator dan worker analisis sebagai proses terpisah dari Next.js. Mulai dengan satu tugas transkripsi bersamaan. Ukur rasio waktu proses terhadap durasi audio dan estimasi tunggu dari total detik audio dalam antrean. Uji ambang tunggu 15 detik untuk mempertimbangkan cloud. Jangan menjalankan kedua mesin untuk kiriman yang sama secara paralel. Jika mesin lokal mati, validasi juga tertunda. Pantau heartbeat dan tampilkan status tersimpan sementara tanpa meminta unggah ulang. Layanan sepanjang hari membutuhkan mesin yang selalu menyala.

## 3. Mitigasi batas free tier

| Risiko | Aturan awal pilot |
|---|---|
| Kuota Groq | [Whisper Turbo](https://console.groq.com/docs/rate-limits) mencantumkan 10 permintaan/menit, 100/hari, 1.800 detik audio/jam dan 7.200/hari. Reservasi atomik di Postgres sebelum mengirim, per organisasi dan model. Mulai dengan batas internal 8/menit, 80/hari, 1.440 detik/jam dan 5.760/hari atau batas akun yang lebih rendah. Hitung setiap segmen dan percobaan. |
| HTTP 429 dan gangguan | Hormati Retry-After, hentikan sementara rute cloud dan gunakan antrean lokal. Untuk 5xx coba ulang maksimal dua kali dengan jeda 2 dan 4 detik ditambah acak. Jangan ulangi 4xx permanen. Jika hasil permintaan tidak diketahui setelah timeout, jangan langsung mengirim ulang ke cloud. |
| Antrean menumpuk | Ambil tugas dengan penguncian baris dan masa sewa yang diperbarui worker. Rotasi antar-member. Setelah 10 menit tanpa hasil transkripsi, akhiri dengan laporan dasar dan opsi coba lagi. Catat jumlah tugas tertunda, kedaluwarsa dan waktu antre. |
| Audio panjang | Untuk misi pendek gunakan satu berkas. Jika melewati batas ukuran atau memori, potong di jeda VAD sekitar 60 detik dengan overlap 1 detik. Simpan offset, deduplikasi kata pada irisan, ulangi hanya segmen gagal. Batas [berkas Groq Free](https://console.groq.com/docs/speech-to-text) 25 MB. |
| Jendela konteks model bahasa | Jika penyunting aktif, batasi masukan ke rubrik, tiga bukti dan cuplikan relevan. Gunakan tokenizer model untuk membatasi input hingga 1.500 token, sisakan 300 token keluaran dan margin instruksi sesuai kapasitas model. Buang cuplikan prioritas rendah lebih dulu. Jika masih terlalu panjang, gunakan templat. |
| Saran keliru | Model hanya mengubah redaksi. Angka dan waktu ditampilkan dari data asli. Validasi struktur, ID bukti dan tips yang diizinkan. Abaikan instruksi di transkrip. Jika validasi gagal atau penyunting melebihi 3 detik, tampilkan templat. |
| Penyimpanan | Pantau GB-bulan R2 dan operasi secara terpisah. Beri peringatan pada 80% kuota. Bersihkan unggahan terbengkalai dan turunan sementara. Jangan menghapus rekaman pembanding atau ujian tanpa kebijakan retensi yang disetujui. |

**Contoh beban.** Jika 30 peserta mengirim masing-masing 60 detik pada saat yang sama, dengan seluruh kuota internal masih tersedia dan semua mengizinkan cloud, maksimal 8 bisa dikirim pada menit pertama dan 24 dalam satu jam. Minimal 6 perlu jalur lokal atau menunggu jendela berikutnya. Jalur lokal tetap diprioritaskan bila tersedia.

**Cache dan privasi.** Kunci hasil per member, hash konten terverifikasi, tahap, versi model dan konfigurasi. Tambahkan ID misi serta versi rubrik untuk laporan. Periksa hak sebelum membaca cache, sebelum transfer eksternal dan sebelum menyimpan hasil. Batalkan pekerjaan dan hapus turunan saat izin dicabut. Jangan log isi transkrip, media atau URL bertanda tangan. Pengiriman cloud memerlukan persetujuan dan verifikasi kebijakan retensi penyedia.

## 4. Target uji pilot

Uji 100 kiriman berdurasi 60 detik dengan campuran audio dan video, termasuk satu gelombang 30 kiriman. Catat spesifikasi mesin, perangkat, versi model dan bandwidth. p95 berarti 95% sampel selesai dalam batas tersebut.

| Pengukuran | Target awal |
|---|---|
| Stop hingga kontrol putar ulang siap pada rekaman di HP | p95 ≤ 1 detik |
| Permintaan finalisasi hingga HTTP 202, tanpa waktu transfer media | p95 ≤ 500 ms |
| Kiriman valid hingga laporan dasar terlihat, termasuk antrean dan polling | p95 ≤ 10 detik pada beban normal satu kiriman per menit |
| Gelombang 30 kiriman dengan cloud dimatikan | 30 progres sah tepat sekali, nol kehilangan rekaman, laporkan p95 validasi dan laporan dasar terpisah |
| Mutu laporan | Semua penanda berada dalam durasi media. Target minimal 80% saran dinilai relevan dan bisa dilakukan oleh dua mentor pada 30 rekaman berizin. |
| Ketahanan | Simulasikan 429, worker mati, izin dicabut, kiriman ganda dan respons model rusak. Tidak boleh ada progres ganda atau hasil lintas akun. |

Keputusan yang paling memengaruhi kapasitas adalah ketersediaan komputer lokal yang selalu aktif dan izin memakai cloud. Sampai keduanya jelas, jangan menjanjikan waktu selesai transkripsi.
