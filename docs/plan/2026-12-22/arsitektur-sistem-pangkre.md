# Arsitektur sistem Dimentori by Panggung Kreator

Usulan untuk [alur peserta, mentor dan admin](alur-pengguna-pangkre.md). Pertahankan satu repo dan satu identitas member. Tambahkan modul latihan di Next.js dan proses media terpisah agar pekerjaan CPU berat tidak menahan permintaan web. Pilihan mesin produksi masih terbuka.

## 1. Komponen dan aliran data

```mermaid
flowchart TD
    HP[Browser peserta] -->|Sesi dan ID kiriman| API[Next.js Route Handlers]
    HP -->|Unggah langsung dengan URL terbatas| R2[(R2 privat)]
    HP -->|Pratinjau| DSP[Web Audio dan Web Worker]
    MA[Browser mentor dan admin] -->|Tugas dan rubrik| API
    API -->|Verifikasi identitas| AUTH[Supabase Auth]
    API <-->|Progres, hak dan laporan| DB[(Postgres dan RLS)]
    API -->|Terbitkan izin objek| R2
    DB <-->|Tugas validasi dan hasil| V[Validator FFmpeg]
    V -->|Baca objek| R2
    DB <-->|Tugas analisis dan hasil| W[Worker Python]
    W -->|Ambil media terkait| R2
    W --> L[Silero VAD dan whisper.cpp]
    W -.->|Audio dengan izin| G[Groq Whisper]
```

**Batas tanggung jawab.** Browser merekam dan menampilkan indikator. Next.js mengelola sesi, izin dan kontrak API. Postgres menentukan progres yang sah. R2 menyimpan berkas. Validator memeriksa kelayakan media. Worker menghasilkan bukti latihan. Mentor menerbitkan penilaian. Model tidak memiliki akses tulis ke progres atau nilai.

## 2. Teknologi yang digunakan dan yang diusulkan

Komponen yang sudah tersedia mengacu ke [package.json](../../../front/package.json), [proxy](../../../front/proxy.ts) dan [aksi autentikasi](../../../front/lib/actions/auth-actions.ts). Versi berikut berasal dari deklarasi dependensi. Seluruh fitur latihan masih rancangan.

| Lapisan | Teknologi | Peran dan status |
|---|---|---|
| Web | Next.js 16.2.6 App Router, React 19.2.4, TypeScript 5, Tailwind CSS 4 | Sudah ada. Pakai halaman server untuk data awal dan komponen klien untuk studio rekam. |
| API | Next.js Route Handlers, runtime Node.js | Usulan endpoint latihan dalam aplikasi lama. Gunakan HTTP 202 untuk proses yang belum selesai. |
| Akun dan data | Supabase Auth, @supabase/ssr, supabase-js, PostgreSQL, RLS | Integrasi Supabase sudah ada. Tambahkan tabel dan kebijakan khusus latihan yang merujuk members.id. |
| Perekaman | getUserMedia, MediaRecorder, HTMLMediaElement | API browser. Deteksi dukungan format saat runtime, gunakan HTTPS dan sediakan unggah galeri. |
| Analisis HP | Web Audio API, AudioWorklet, Web Worker, ONNX Runtime Web dan Silero VAD | Usulan volume dan jeda. Muat model saat studio dibuka. Jika perangkat lambat, pertahankan perekaman dan meter volume. |
| Kamera | MediaPipe Tasks Vision, Face Landmarker | Opsional. Sampel 3–5 fps untuk posisi wajah. Tinjau telemetri dan izin sebelum aktivasi. |
| Objek privat | Cloudflare R2 Standard, AWS SDK for JavaScript v3, S3 presigner | Usulan API kompatibel S3 untuk URL singkat dan multipart. Batasi CORS ke origin aplikasi. |
| Antrean | PostgreSQL, fungsi SQL dan FOR UPDATE SKIP LOCKED | Usulan tabel tugas dengan masa sewa. Dapat berjalan tanpa Redis untuk pilot. |
| Validator | Python 3.12, ffprobe dan FFmpeg | Proses terpisah dengan CPU dan memori dibatasi. Validasi stream dan dekode sebelum progres berubah. |
| Analisis backend | Python, NumPy, ONNX Runtime, Silero VAD, whisper.cpp multilingual | Hitung metrik lalu transkripsi lokal opsional. Jalankan model yang sudah dimuat dan ukur kapasitas mesin. |
| AI eksternal | Groq Whisper Large V3 Turbo | Cadangan untuk audio berizin jika kuota tersedia. Gunakan aturan rubrik dan templat sebagai sumber saran dasar. |
| Notifikasi | Kotak masuk aplikasi, Resend opsional | Resend sudah ada sebagai dependensi. Kirim pemberitahuan generik setelah publikasi, tanpa berkas atau transkrip. |
| Operasi dan uji | npm, Vitest, Supabase CLI, Docker Compose, pytest, Playwright | Tiga pertama tersedia di proyek. Usulkan Compose untuk proses media, pytest untuk worker dan Playwright untuk alur web. |

**Tunda sampai ada kebutuhan terukur.** RAG untuk pencarian lintas modul, LangChain untuk orkestrasi kompleks, Ollama untuk penyuntingan bahasa dan Redis untuk antrean terpisah. Tidak satu pun diperlukan agar laporan dasar muncul.

## 3. Struktur repo yang diusulkan

```text
panggung-kreator/
├── front/
│   ├── app/
│   │   ├── (latihan)/latihan/       # peserta dan halaman mentor
│   │   ├── (admin)/                 # perluasan CMS sesuai routing admin
│   │   └── api/latihan/             # kiriman, hasil, penilaian
│   ├── components/latihan/          # studio, pemutar, penanda waktu
│   ├── lib/latihan/                 # akses, rubrik, R2, kontrak data
│   └── supabase/migrations/         # tabel, RLS, fungsi transaksi
├── services/media/
│   ├── validator/                   # ffprobe, dekode, pemeriksaan batas
│   ├── analysis/                    # metrik, transkripsi, laporan
│   ├── shared/                      # klaim tugas, izin, logging
│   └── tests/                       # fixture sintetis dan uji pemulihan
└── infra/media/                     # Compose dan konfigurasi proses
```

Nama folder menunjukkan lokasi rencana. Gunakan satu sumber migrasi di front. Pisahkan konfigurasi pengembangan dan produksi untuk Supabase, bucket, kunci, model dan kuota.

## 4. Kontrak antarkomponen

| Operasi usulan | Periksa | Hasil yang terlihat |
|---|---|---|
| POST /api/latihan/submissions | Sesi, hak, persetujuan, urutan misi, kunci idempotensi | ID kiriman dan izin unggah ke objek sementara milik peserta |
| POST /api/latihan/submissions/{id}/finalize | Pemilik, bagian unggahan, identitas objek dan ukuran | HTTP 202, satu tugas validasi dan URL status |
| GET /api/latihan/submissions/{id} | Hak baca per pemanggil | Status kiriman dan analisis, versi laporan, bukti yang diizinkan |
| POST /api/latihan/recordings/{id}/play | Pemilik, mentor dengan tugas aktif atau admin berwenang | URL baca singkat. Catat akses admin. |
| POST /api/latihan/reviews/{id}/publish | Mentor yang ditugaskan, enam ujian dan rubrik lengkap | Satu penilaian final dan satu notifikasi |
| DELETE /api/latihan/recordings/{id} | Pemilik dan dampak pada penilaian | Blokir akses baru, batalkan tugas dan antrekan penghapusan berkas serta turunan |

**Status kiriman dan analisis dipisahkan.** Setelah unggahan lengkap, bekukan salinan input pada kunci yang tidak dapat ditulis peserta. Validator dan worker hanya membaca salinan ini. Bersihkan objek sementara setelah penyalinan atau masa tunggu habis.

```mermaid
flowchart LR
    U[Unggah] --> V[Validasi]
    V -->|Rusak| R[Perlu perbaikan]
    R --> U
    V -->|Sah| S[Progres tersimpan]
    S --> N[Tugas berikutnya]
    S --> B[Laporan dasar]
    B -->|Ada transkrip| T[Laporan diperkaya]
    B -->|AI tidak tersedia| F[Laporan dasar tetap tersedia]
```

| Kelompok data usulan | Aturan penting |
|---|---|
| members, practice_profiles, consents, entitlements | Satu profil latihan per member. Sumber hak dan riwayat izin hanya dapat diubah proses berwenang. |
| stages, missions, rubric_versions | Simpan versi rubrik yang digunakan saat pengiriman agar hasil lama tetap dapat dijelaskan. |
| submissions, recordings, stage_progress | Simpan kunci objek privat dan versi kiriman. Dalam satu transaksi, sahkan kiriman, perbarui progres sekali dan buat tugas analisis. |
| media_jobs, reports, evidence | Tugas unik per kiriman, tahap dan versi. Bukti menyimpan awal, akhir, satuan dan metode pengukuran. Akses klaim tugas dibatasi ke proses backend. |
| review_assignments, reviews, notifications | Satu tugas per penyelesaian yang berhak. Referensikan enam ujian tetap. Peserta hanya melihat hasil terbit. |

## 5. Penempatan layanan dan biaya

**Rekomendasi layanan 24 jam.** Mulai dengan web mobile-first di browser HP dan laptop. Instalasi PWA dapat menyusul jika ada kebutuhan pintasan layar utama. PWA tidak menjamin rekaman berlanjut ketika layar terkunci. Pertimbangkan aplikasi native bila rekam latar belakang menjadi persyaratan dan web gagal pada uji perangkat.

```mermaid
flowchart TD
    A[Browser HP atau laptop] --> B[Hosting web Next.js]
    A -->|Media langsung| C[R2 privat]
    B --> D[Supabase Auth dan Postgres]
    subgraph VPS[VPS Linux dengan Docker Compose]
      V[Python validator dan FFmpeg]
      W[Python analisis dasar dan VAD]
    end
    V <-->|Antrean validasi| D
    W <-->|Antrean analisis| D
    V --> C
    W --> C
    W -.->|Opsional dengan izin| G[Groq Whisper]
```

**Hipotesis kapasitas awal.** Uji VPS Linux 2 vCPU, RAM 4 GB dan SSD 40 GB untuk validasi dan analisis ringan, tanpa GPU atau transkode video penuh. Sisakan kapasitas bagi validator. Batasi ukuran dan usia berkas sementara. Pisahkan antrean transkripsi agar model lokal yang berat tidak memblokir kiriman. Jika tidak ada mesin transkripsi dan izin cloud, gunakan laporan dasar.

**Operasi VPS.** Jalankan dua layanan Compose non-root dengan batas CPU dan memori, restart otomatis dan heartbeat. Batasi akses masuk ke SSH administratif dengan kunci dari jaringan tepercaya. Gunakan koneksi keluar terenkripsi ke Supabase dan R2, tanpa API Python publik. FastAPI baru diperlukan bila ada kebutuhan HTTP tersendiri. Simpan konfigurasi rahasia di luar repo dan sediakan pembersihan file setelah kegagalan.

Uji beban 30 kiriman sebelum menyewa jangka panjang. Jika antrean validasi terus tumbuh ketika analisis aktif, pindahkan transkripsi atau tambah CPU berdasarkan pengukuran. Jika memori habis, kurangi konkurensi dan ukur ulang. VPS merupakan biaya terpisah dari kuota AI gratis.

| Lingkungan | Penempatan | Konsekuensi |
|---|---|---|
| Pengembangan | Next.js dan dua proses media melalui komputer pengembang, data uji terisolasi | Cocok mengukur CPU dan kompatibilitas tanpa rekaman peserta asli. |
| Pilot terjadwal | Hosting web proyek, Supabase, R2, komputer tim menjalankan validator dan analisis selama kelas | Hemat biaya tambahan. Saat komputer mati, kiriman baru menunggu validasi. |
| Akses sepanjang hari | Tempatkan validator dan analisis dasar di host yang selalu aktif. Transkripsi berat dapat tetap di komputer tim atau Groq jika diizinkan. | Progres tidak bergantung pada komputer pribadi. Biaya host perlu dianggarkan jika belum tersedia. |

Untuk pilot, mulai dengan satu proses validator dan satu worker analisis, masing-masing satu tugas aktif. Worker mengambil pekerjaan melalui koneksi keluar dengan kredensial terbatas. Jangan membuka port komputer tim ke publik. Jangan memasukkan kunci R2, Groq atau kredensial admin ke bundle browser.

**Kontrol operasi.** Pantau heartbeat worker, usia tugas tertua, p95 waktu validasi dan laporan, kode 429 serta penggunaan storage. Catat ID tugas tanpa data pribadi. Uji pemulihan masa sewa, dua akun berbeda, unggahan ganda, pencabutan izin dan pemutaran silang Safari iPhone serta Chrome Android.

Lihat [pipeline, anggaran kuota dan target uji](backend-analisis-pangkre.md) serta [simulasi biaya dan privasi](analisis-audio-video-pangkre.md). Kuota penyedia dan kapasitas mesin perlu dikonfirmasi sebelum menentukan jumlah peserta.
