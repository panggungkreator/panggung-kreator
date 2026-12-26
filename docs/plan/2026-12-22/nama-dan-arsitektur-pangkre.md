# Nama dan arsitektur aplikasi latihan public speaking

22 Desember 2026 · Bahan diskusi produk dan engineering · Belum diputuskan

Acuan utama adalah [Blueprint Pangkre, Draf 3](../../product/BLUEPRINT-PANGKRE.md). Untuk member Panggung Kreator, langkah “Daftar” pada blueprint diganti dengan **lanjut memakai akun yang sudah ada**. Member yang sesinya aktif langsung masuk ke latihan. Jika sesi habis, mereka cukup masuk kembali dengan cara yang biasa dipakai.

**Usulan untuk uji coba kelas** — Gunakan nama **Dimentori by Panggung Kreator** di `panggungkreator.web.id/latihan`. Mulai dengan modul terpisah di aplikasi Next.js yang ada, satu Supabase Auth, tabel latihan tersendiri dan penyimpanan rekaman privat. Nama bisa diuji dengan peserta tanpa harus memindahkan akun atau membeli domain baru.

## 1. Nama apa yang paling membantu peserta?

| Pilihan | Contoh yang dilihat peserta | Kelebihan | Konsekuensi |
|---|---|---|---|
| Di bawah brand induk | **Panggung Kreator Latihan** · Mulai latihan | Member mudah mengenali layanan dan akun yang dipakai. | Saat ditawarkan ke sekolah, perlu menjelaskan perbedaan aplikasi, komunitas dan Akademi. |
| Brand baru dengan nama induk | **Dimentori by Panggung Kreator** · Masuk dengan akun Panggung Kreator | Produk punya nama sendiri dan asal mentornya jelas. | Kata “Dimentori” bisa membuat peserta mengira setiap misi langsung dikomentari. |
| Brand mandiri | **Dimentori** · Latihan public speaking | Lebih leluasa bila kelak ada banyak mitra dan mentor dari luar komunitas. | Perlu membangun kepercayaan orang tua dan menjelaskan mengapa login membuka situs Panggung Kreator. |

Jika aplikasi hanya menjadi fasilitas member, pilih **Panggung Kreator Latihan**. Jika sekolah dan bootcamp akan menjadi jalur distribusi utama, uji opsi kedua. Nama mandiri layak ditinjau ketika mitra membutuhkan identitas yang terpisah. Ketersediaan merek, domain dan akun sosial belum diperiksa.

**Uji nama sebelum membuat logo.** Tunjukkan dua versi layar masuk kepada member lama dan calon peserta sekolah. Minta mereka menjelaskan apa yang bisa dilakukan, akun mana yang dipakai, dan kapan mentor memberi nilai. Gunakan kalimat yang sama pada kedua versi, misalnya “Latihan mandiri dalam 6 Stage. Mentor menilai 6 rekaman ujian setelah kamu menyelesaikan semuanya.” Catat jika peserta masih mencari tombol daftar atau mengharapkan penilaian harian.

## 2. Bagaimana member lama langsung mulai?

Di kode saat ini, [halaman login](../../../front/app/%28auth%29/login/page.tsx) menyediakan Google dan login dengan kata sandi. [Aksi login](../../../front/lib/actions/auth-actions.ts) menerima email atau username dan mencari profil dengan `members.id = authData.user.id`. [Proxy Next.js](../../../front/proxy.ts) memusatkan login di domain utama dan mengatur cookie untuk subdomain. Rute khusus yang sudah terlihat adalah admin dan akademi. Alur latihan berikut masih usulan.

```mermaid
flowchart TD
    A[Buka latihan] --> B{Sesi valid di server?}
    B -->|Tidak| C[Login Panggung Kreator]
    C -->|Berhasil| A
    B -->|Ya| D{Profil member ditemukan?}
    D -->|Tidak| E[Pulihkan profil dengan akun yang sama]
    D -->|Ya| F{Pernah mulai?}
    F -->|Belum| G[Pilih fokus dan cek persetujuan]
    F -->|Sudah| H[Lanjut dari progres terakhir]
    G --> I[Tes awal setelah izin lengkap]
    I --> H
```

- **Identitas.** Server memverifikasi sesi dan mengambil ID dari hasil autentikasi. Gunakan ID itu sebagai kunci setiap peserta. Ambil nama tampilan dan avatar seperlunya. Hindari menyalin password, kontak, atau seluruh profil ke aplikasi latihan. Bila profil hilang, sediakan bantuan pemulihan tanpa membuat akun kedua atau mencocokkan email secara otomatis.
- **Pemakaian pertama.** Buat profil latihan satu kali per member, termasuk bila dua tab terbuka. Simpan fokus dan progres di sana. Jangan meminta ulang data yang sudah valid. Tampilkan persetujuan khusus rekaman sebelum meminta akses mikrofon atau kamera.
- **Akses langsung.** Usulan kompromi dengan kode kelas di blueprint adalah membuka tes awal dan Stage 1 untuk semua member setelah izin lengkap. Kode kelas membuka Stage 2–6 dan satu penilaian. Jika seluruh latihan termasuk manfaat member, berikan hak itu otomatis dan lewati layar kode. Paket berbayar dapat memakai pemeriksaan hak yang sama pada tahap kedua.
- **Saat akses berakhir.** Pertahankan progres, rekaman yang masih dalam masa simpan dan feedback. Periksa hak kirim saat memulai dan menyelesaikan unggahan. Beri tahu peserta sebelum merekam jika akses hampir habis. Usulkan agar antrean penilaian yang sudah sah tetap diproses.

### Pengaruh alamat aplikasi terhadap login

| Alamat | Pengalaman member | Pekerjaan tambahan |
|---|---|---|
| `panggungkreator.web.id/latihan` | Sesi di situs yang sama dapat langsung digunakan. | Pastikan login password, Google dan onboarding kembali ke rute latihan yang dituju. |
| `latihan.panggungkreator.web.id` | Sesi dapat dipakai bersama jika konfigurasi cookie dan klien konsisten. | Tambahkan routing host, uji refresh dan logout lintas subdomain. Seluruh host penerima cookie harus tepercaya. |
| Domain sendiri | Akun yang sama tetap bisa dipakai. Cookie induk tidak terbawa. | Gunakan penyedia SSO yang mendukung OIDC dengan authorization code dan PKCE. Uji dukungan penyedia, persetujuan dan logout sebelum menjanjikan masuk tanpa interaksi. |

Batasi tujuan kembali ke rute lokal yang diizinkan. Untuk SSO lintas domain, daftarkan callback secara tepat, validasi `state` dan `nonce`, lalu petakan pasangan penerbit dan subjek terverifikasi ke ID member. Jangan mengirim access token atau refresh token lewat URL.

## 3. Kapan repo dan database perlu dipisah?

| Opsi | Repo dan rilis | Data dan identitas | Kapan dipilih |
|---|---|---|---|
| A · Modul di aplikasi sekarang | Satu repo, satu deployment | Satu proyek Supabase, Auth bersama, tabel latihan khusus | Uji coba dengan tim yang sama. Migrasi dan rilis perlu menjaga situs komunitas tetap berjalan. |
| B · Aplikasi terpisah | Repo dan deployment sendiri | Auth dan database tetap bersama. Satu tim memiliki migrasi skema bersama. | Jadwal rilis mulai berbeda. Gangguan database masih bisa berdampak ke kedua aplikasi. |
| C · Layanan mandiri | Repo dan deployment sendiri | Database latihan sendiri, identitas tetap dari induk melalui SSO dan API member terbatas | Dibutuhkan isolasi beban, akses tim atau kebijakan data. Perlu menangani pencabutan akses, penghapusan akun dan kegagalan sinkronisasi. |

**Pilih A untuk pilot.** Pisahkan kode latihan dan akses datanya sejak awal. Naik ke B jika rilis latihan sering tertahan rilis komunitas. Pertimbangkan C bila pengukuran menunjukkan beban latihan mengganggu transaksi komunitas atau ada kebutuhan isolasi data. Pemrosesan video bisa dipisah lebih awal tanpa memindahkan database.

| Data usulan | Pemilik dan aturan |
|---|---|
| `auth.users` dan `public.members` | Panggung Kreator mengelola identitas. Aplikasi latihan memakai referensi `members.id`. |
| `practice_profiles`, `consents`, `entitlements` | Satu profil per member. Catat versi, waktu dan pencabutan izin. Hak akses mencatat sumber, cakupan Stage dan masa berlaku. Hanya server tepercaya yang mengesahkan izin dan hak. |
| `stages`, `missions`, `submissions`, `recordings` | Admin latihan mengelola materi. Pengiriman menghubungkan peserta, misi, versi rekaman dan Cek Mandiri. Database menyimpan kunci objek dan metadata. Berkas masuk ke storage. |
| `review_assignments`, `reviews` | Satu tugas per penyelesaian program, dengan enam ID rekaman ujian yang dikunci saat masuk antrean. Mentor mengisi nilai dan feedback. Peserta melihat hasil yang sudah diterbitkan. |

Terapkan Row Level Security (RLS) pada tabel dan kebijakan akses pada objek. Peserta hanya mengakses datanya sendiri. Mentor hanya dapat membaca fokus dan enam ujian dalam tugas aktifnya. Batasi akses admin ke petugas latihan yang berwenang dan catat pemutaran. Kelola penugasan serta peran melalui server, di luar profil yang bisa diedit peserta. Uji dengan dua peserta dan dua mentor sebelum menerima rekaman asli.

## 4. Dari rekaman di HP sampai feedback mentor

```mermaid
flowchart TD
    A{Akses dan izin lengkap?} -->|Belum| B[Tampilkan syarat yang belum terpenuhi]
    A -->|Ya| C[Rekam atau pilih berkas]
    C --> D[Putar ulang dan isi Cek Mandiri untuk misi]
    D --> E[Unggah langsung ke storage privat]
    E -->|Terputus| G[Lanjutkan dari bagian terakhir]
    G --> E
    E -->|Selesai| F{Media valid dan bisa diputar?}
    F -->|Ganti berkas| C
    F -->|Ya| H[Sahkan kiriman dan perbarui progres]
    H --> I{Enam ujian lengkap?}
    I -->|Belum| J[Buka misi atau Stage berikutnya]
    I -->|Ya| K[Antre untuk satu penilaian mentor]
```

1. **Cek izin.** Untuk peserta di bawah 18 tahun, tunggu konfirmasi wali melalui tautan sekali pakai sebelum merekam atau mengunggah. Jika usia belum diketahui, selesaikan pemeriksaan usia dahulu. Server memeriksa bukti izin sebelum menerbitkan akses unggah. Izin kamera dari browser hanya mengatur perangkat.
2. **Rekam dan tinjau.** Gunakan HTTPS, `getUserMedia` dan `MediaRecorder`. Stage 1–3 hanya meminta mikrofon. Stage 4–6 menawarkan kamera atau unggah video dari galeri. Periksa format dengan `MediaRecorder.isTypeSupported()` dan sediakan pemilih berkas jika perekaman gagal. Tampilkan timer, batas ukuran, putar ulang dan rekam ulang. Hentikan mikrofon dan kamera setelah selesai.
3. **Unggah.** Server membuat ID kiriman berstatus `pending` dan memberi izin singkat untuk satu objek baru. Unggah langsung dari HP ke bucket privat. Untuk video gunakan unggahan yang bisa dilanjutkan saat jaringan kembali. Gunakan kembali ID kiriman saat mencoba ulang dan bersihkan unggahan terbengkalai secara berkala.
4. **Validasi.** Periksa ukuran, durasi, jenis berkas sebenarnya dan codec di server atau worker. Jika perlu, kompres dan buat salinan yang kompatibel dengan pemutar mentor. Tandai `ready` setelah validasi berhasil. Beri alasan yang bisa ditindaklanjuti jika gagal. Jangan membuka misi saat unggahan masih berlangsung.
5. **Sahkan kiriman.** Dalam satu transaksi, periksa pemilik, urutan misi, hak dan izin terbaru, lalu catat kiriman tepat sekali. Tes awal membuka Stage 1 tanpa menunggu mentor. Ujian membuka Stage berikutnya sesuai hak akses. Ujian keenam membuat satu tugas mentor. Skor Latihan berasal dari ketuntasan, sedangkan nilai kemampuan dan komentar berasal dari mentor.
6. **Putar dan hapus.** Periksa akses setiap kali menerbitkan URL baca bertanda tangan, misalnya berlaku lima menit. Saat izin dicabut atau rekaman dihapus, hentikan penerbitan URL, batalkan pemrosesan dan hapus sumber beserta turunannya. URL yang sudah terbit mungkin tetap berlaku hingga kedaluwarsa. Catat hasil penghapusan dan jelaskan masa simpan cadangan kepada peserta.

### Pilihan penyimpanan dan biaya

| Opsi | Kelebihan | Beban yang perlu dihitung |
|---|---|---|
| Supabase Storage privat | Terintegrasi dengan Auth dan RLS, mendukung unggahan resumable melalui TUS. Pilihan awal pilot. | Kapasitas, transfer saat diputar berulang, serta worker untuk konversi bila dibutuhkan. |
| Cloudflare R2 privat | Bisa dipisahkan dari database. Cocok dievaluasi saat volume pemutaran meningkat. | Server harus menerapkan otorisasi objek, URL bertanda tangan, CORS, multipart dan pembersihan unggahan. |
| Layanan video terkelola | Menangani konversi dan streaming adaptif bila video sulit diputar di HP. | Biaya per menit simpan dan tayang, integrasi akses privat, lokasi pemrosesan dan penghapusan pada vendor. |

**Contoh kapasitas, bukan tarif.** Dengan tiga misi dan satu ujian per Stage, peserta menghasilkan 12 audio dan 12 video, ditambah tes awal. Jika tes awal berupa audio, rata-rata audio 1 MB dan video 20 MB, totalnya 253 MB per peserta atau sekitar **25,3 GB per 100 peserta**. Angka ini belum mencakup rekaman ulang, salinan hasil konversi, cadangan atau transfer pemutaran. Ukur ukuran berkas dan menit tonton selama pilot sebelum menentukan kuota.

## 5. Risiko yang perlu diuji sebelum pilot

| Risiko | Uji dan hasil yang diharapkan |
|---|---|
| Member kembali ke profil atau membuat akun ganda | Uji sesi aktif, sesi habis, Google, username dan email. Semua kembali ke latihan dengan ID lama dan progres yang sama. |
| Rekaman bocor atau izin wali terlewati | Uji peserta lain, mentor tanpa tugas, akun tanpa izin dan pencabutan saat unggah. Server menolak akses baru dan tidak mengesahkan kiriman tanpa izin. |
| Video iPhone gagal diputar mentor | Rekam di Safari iPhone dan Chrome Android, lalu putar silang. Uji juga izin ditolak, layar terkunci dan video dari galeri. Pastikan tersedia jalur pemulihan. |
| Koneksi terputus atau tombol kirim ditekan dua kali | Putus jaringan di tengah video dan ulangi finalisasi. Hanya satu kiriman, skor dan tugas mentor yang tercatat. |
| Biaya tumbuh karena rekaman ulang | Ukur GB per peserta, transfer dan objek tanpa pemilik. Uji pembersihan tanpa menghapus tes awal, pembanding terbaru atau ujian yang masih dinilai. |
| Antrean melampaui target 2×24 jam | Simulasikan satu kelas selesai bersamaan. Jika 30 peserta membutuhkan 15 menit per orang, siapkan 7,5 jam kerja mentor dalam dua hari. Ukur waktu nyata sebelum menjanjikan target. |

## 6. Pertanyaan untuk diskusi

**Sebelum menetapkan scope pilot**

1. Siapa pengguna pertama, member komunitas, siswa sekolah mitra atau mahasiswa bootcamp? Apakah mereka lebih mengenali “Panggung Kreator Latihan” atau “Dimentori by Panggung Kreator”?
2. Apakah semua member mendapat enam Stage dan satu penilaian, atau hanya tes awal dan Stage 1? Apakah status member aktif memengaruhi akses?
3. Apakah peserta di bawah 18 tahun ikut pilot? Siapa yang memverifikasi wali, menangani pencabutan izin dan meninjau kewajiban UU PDP?
4. Apakah ada kebutuhan operasional yang mengharuskan repo, domain atau database terpisah sejak hari pertama?

**Sebelum menerima rekaman sungguhan**

5. Berapa batas durasi dan ukuran tiap misi, kuota per peserta serta anggaran bulanan untuk penyimpanan, konversi dan pemutaran?
6. Berapa lama rekaman disimpan setelah paket habis? Jika peserta menghapus ujian saat antre, apakah penilaian ditunda sampai ada pengganti?
7. Siapa yang boleh membuka rekaman untuk dukungan teknis? Berapa mentor tersedia dan kapan hitungan 2×24 jam dimulai?
