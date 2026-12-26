# Acara, onboarding membership dan beranda

| Atribut | Nilai |
|---|---|
| **Tanggal** | 2026-12-23 |
| **Urutan** | `03` — Spesifikasi produk **Fase 1–3** (AC-01–04, WA-01–02, UX-01–02) |
| **Prasyarat** | Acuan produk untuk [`02` Workshop & Online Class](2026-12-23-02-workshop-online-class.md) (Fase 1); **WA-01–02** setelah AC-03 selesai; **UX-01–02** setelah AC-01 & WA-02 siap |
| **Status** | Draf, belum diimplementasikan |
| **Navigasi** | [Plan umum](../IMPLEMENTATION-PLAN.md) · ← [`02` Detail teknis AC-01–04](2026-12-23-02-workshop-online-class.md) · [`04` Talent, latihan & domain](2026-12-23-04-talent-latihan-domain.md) → · [Roadmap & status](2026-12-23-01-ekosistem-komunitas.md) |

## AC-01 · Menu Acara (Fase 1)

[Simulasi admin dan peserta](2026-12-23-02-workflow-workshop-online-class.html) · [Rencana teknis AC-01 sampai AC-04](2026-12-23-02-workshop-online-class.md). Label CMS aktual: Komunitas → Event; Acara adalah usulan label publik.

**Admin → Acara → Buat acara.** Pakai jadwal acara yang ada. Pisahkan jenis program (workshop, kelas, kegiatan mingguan) dari moda (offline/online). Alur admin: draf → pratinjau → terbit → tutup → selesai atau batal. Tampilkan jumlah reservasi, terkonfirmasi dan hadir secara terpisah. Jangan mengubah alur absensi mingguan ketika ticketing dimatikan.

**Publik → Acara → Detail.** Mengadaptasi isi gambar referensi, bukan desainnya: poster, label program dan status, judul, manfaat, tanggal/jam WIB, lokasi atau platform, deskripsi panjang, pembicara dengan foto dan peran, harga atau Gratis, sisa ketersediaan, periode daftar, ketentuan pembatalan, kontak dan tombol daftar. Jangan menyalin aturan non-refundable dari contoh. Tampilkan Habis, Ditutup, Dibatalkan atau Selesai sesuai kondisi; server tetap menolak pendaftaran tidak sah.

**Tiket:** bawaan cukup satu harga dan kuota acara. Sakelar “Beberapa jenis tiket” membuka baris berulang: nama, harga, kuota, periode dan syarat (member/undangan/umum). Contoh: Umum 30 kursi + Undangan 5 dari kapasitas 35. Validasi periode dan stok total; kategori yang sudah terjual diarsipkan, tidak dihapus. Tiket undangan perlu verifikasi hak, bukan hanya URL tersembunyi.

## AC-02 · Siapa mengisi apa?

Pilihan masuk: **Masuk sebagai member** atau **Lanjut sebagai peserta**. Member mendapat data profil otomatis; koreksi kontak acara tidak diam-diam menimpa profil. Tamu cukup nama, email dan WA ditambah pertanyaan yang relevan dengan kelas. Domisili, pekerjaan atau kebutuhan khusus diatur per acara. Pisahkan persetujuan syarat acara, aktivasi akun dan komunikasi WA.

**CMS → Acara → Buat/Edit → Membership** (bawaan tidak dicentang):

- [ ] Peserta nonmember otomatis menjadi member Panggung Kreator setelah pendaftaran kelas ini terkonfirmasi.

Satu checkbox per acara, berlaku untuk semua jenis tiket. Hanya admin yang menentukan. Tidak ada ambang atau saran berdasarkan harga, opsi pembelian tambahan maupun biaya membership terpisah. Mengubah harga atau voucher tidak mengubah checkbox. Simpan pilihan pada pesanan; jangan mengubah hak pendaftar lama secara retroaktif.

| Checkbox admin | Form dan informasi publik | Hasil |
|---|---|---|
| Tidak dicentang | Form ringkas dan pertanyaan acara; “Kelas ini tidak termasuk membership” | Tiket saja |
| Dicentang | Label “Termasuk membership” di detail dan checkout; jelaskan aktivasi dan minta persetujuan ketentuan sebelum melanjutkan | Tiket dan satu aktivasi otomatis untuk nonmember setelah konfirmasi gratis atau pembayaran terverifikasi |

Gunakan komponen, validasi server dan pemetaan data yang sama dengan [form membership](../../../front/app/(checkout)/registration/CheckoutClient.tsx) dan [checkout](../../../front/lib/actions/checkout-actions.ts). Saat ini nama lengkap, WhatsApp dan email wajib; nama panggung, Instagram, TikTok dan profesi mengikuti aturan opsional membership. Jangan menggandakan field yang sama atau memaksa pembelian paket. Jika ketentuan tidak disetujui, hentikan sebelum checkout kelas yang menyertakan membership. Persetujuan pesan WA tetap terpisah.

Member aktif tidak ditagih membership kedua kali. Jika email atau WA cocok dengan akun lama, verifikasi kepemilikan via login atau tautan aman sebelum mengaitkan akun. Jangan mengungkap data akun dari pencarian kontak. Konflik dua identitas atau akun pending masuk antrean rekonsiliasi; jangan memindahkan pembayaran atau membuat akun ganda. Normalisasi nomor ke format internasional. Pendaftaran tanpa bundel tidak membuat akun membership.

## AC-03 · Tiket bukan membership

**Model logis usulan:** acara → kategori tiket → pendaftaran (kontak peserta, member opsional, jawaban, persetujuan) → pesanan dengan rincian tiket dan hak membership → upaya bayar → pemenuhan hak. Simpan harga, kebijakan dan versi syarat saat checkout. Hubungkan ke ID acara kanonis; jangan menduplikasi stok jika acara disalin antarlingkungan. Batasi akses data peserta untuk petugas yang ditugaskan. Pisahkan tautan rapat dari data publik.

1. Server memvalidasi peserta, waktu, kategori, harga dan stok. Untuk pilot satu peserta satu kursi per acara. Reservasi stok secara atomik pada batas acara dan kategori.
2. Total Rp0: konfirmasi tanpa Mayar. Total positif: buat invoice Mayar dengan referensi pesanan unik dan batas waktu reservasi yang selaras dengan invoice. Jangan membuat transaksi berbayar palsu untuk bundel gratis.
3. Webhook atau pemeriksaan server memverifikasi referensi, status dan nominal. Redirect browser bukan bukti bayar. Bedakan pesanan tiket dari transaksi membership lama **sebelum** memanggil logika aktivasi atau referral. Audit skema transaksi dan RPC sebelum menentukan apakah tabel lama bisa digunakan.
4. Konfirmasi kursi dan catat hak secara idempoten. Jika aktivasi akun eksternal gagal, simpan tugas pemulihan; jangan minta pembayaran kedua. Kegagalan notifikasi tidak membatalkan tiket.
5. Kedaluwarsa atau batal: lepas stok satu kali. Pembayaran terlambat setelah stok terjual masuk rekonsiliasi admin, bukan kursi ekstra. Refund perlu catatan pengembalian dan keputusan eksplisit atas hak bundel, tanpa mencabut membership lama.

| Uji penerimaan | Hasil wajib |
|---|---|
| Tamu offline gratis tanpa bundel | 1 tiket, 0 invoice, 0 aktivasi |
| Tamu online berbayar tanpa bundel | Sebelum lunas tidak ada akses; setelah lunas hanya akses kelas |
| Tamu bundel gratis / berbayar | Masing-masing 1 tiket dan 1 hak membership; tanpa invoice bila total nol |
| Dua kelas dengan harga identik, checkbox berbeda; ulangi untuk gratis dan berbayar | Hanya kelas dicentang memakai form membership dan mengaktifkan nonmember. Mengubah harga tidak mengubah kebijakan |
| Member aktif membeli kelas bundel | Tidak ada akun, biaya membership atau komisi membership kedua |
| Dua pembeli memperebutkan kursi terakhir | Maksimal 1 konfirmasi; pembeli lain menerima status jelas |
| Webhook ganda bersamaan dengan polling | Satu pemenuhan per hak, tanpa komisi atau pesan ganda |
| Invoice gagal, nominal salah, akses milik orang lain | Tidak ada hak baru atau tautan rapat bocor |

## AC-04 · Operasional yang bisa dipilih

Konfirmasi dasar selalu mencantumkan ringkasan dan cara membuka tiket kembali. Online: akses hanya bagi peserta terkonfirmasi melalui akun atau tautan aman berbatas waktu. Offline: alamat, petunjuk lokasi dan bukti daftar. Sediakan daftar peserta, cari status dan kirim ulang.

| Opsi terpisah, bawaan mati | Uji saat aktif |
|---|---|
| QR dan check-in | Scan kedua menampilkan sudah hadir; petugas dapat check-in manual |
| Zoom/Meet otomatis | Kirim akses terproteksi setelah konfirmasi, bukan membuat ruang otomatis; perubahan jadwal memberi tahu peserta |
| Pengingat H-1 dan menjelang mulai | Tidak dikirim dua kali, setelah batal, atau untuk waktu yang terlewat |
| Sertifikat | Hanya peserta dengan kehadiran terverifikasi; koreksi nama tercatat |
| Voucher/referral | Validasi batas pakai dan diskon di server; tidak mewarisi komisi member secara otomatis |
| Daftar tunggu | Kursi dilepas menawarkan giliran berbatas waktu; belum menjadi tiket sebelum konfirmasi |

Pilot: prioritaskan akses online atau check-in sesuai moda. Tambahkan opsi lain sebagai pekerjaan tersendiri. Saat nonaktif, tidak ada field wajib, pesan atau tugas terjadwal dari opsi tersebut.

## WA-01 dan WA-02 · Mayar ke komunitas (Fase 2)

> **Prasyarat:** AC-03 selesai dan nomor/kanal WA resmi organisasi ditetapkan (bukan nomor pribadi).

Alur utama: **hak membership aktif → halaman sukses dengan tombol Gabung Grup → undangan WA ke nomor terdaftar + email member → email admin dan antrean tindak lanjut**. Peserta tiket saja tidak masuk alur ini. Pastikan hak bundel yang sah dapat membuka grup meski tidak ada transaksi membership berstatus paid. Jangan membuka akses untuk semua transaksi tiket.

- Terapkan pemeriksaan hak yang sama pada halaman sukses, profil dan pengiriman ulang. Bila masih pending, tampilkan “Pembayaran sedang diperiksa”. Jika tab ditutup, webhook tetap memulai pengiriman.
- Gunakan nomor organisasi dan kanal resmi dengan persetujuan penerima serta template sesuai persyaratan penyedia. Jika belum tersedia, tampilkan CTA, kirim email dan tandai perlu tindak lanjut. Jangan mengklaim pesan terkirim.
- Pengguna tetap memilih bergabung atau meminta persetujuan di WhatsApp. Nomor tujuan pesan tidak menjamin akun yang membuka tautan. Pisahkan status pesan, klik dan keanggotaan grup; status bergabung hanya dengan bukti yang sah atau konfirmasi admin.
- Periksa contoh email bawaan Mayar dari transaksi uji. Bila nomor tidak tampil, email internal tetap dikirim sekali per aktivasi ke penerima berwenang: nama, WA, tombol hubungi, asal membership, referensi, nominal, waktu dan status undangan saat itu. Jangan kirim kredensial atau tautan grup ke daftar publik.
- Simpan antrean per aktivasi dan kanal, status, waktu, jumlah percobaan dan alasan gagal tersanitasi. Coba ulang kegagalan sementara dengan batas, lalu tawarkan aksi admin. Uji provider mati, nomor tidak valid, tanpa opt-in, link dicabut dan webhook berulang. Semua kasus mempertahankan hak member dan menampilkan langkah berikutnya.

## UX-01 dan UX-02 · Beranda mengikuti jumlah acara (Fase 3)

> **Prasyarat:** AC-01 (data agenda nyata) dan WA-02 untuk rilis penuh. Jangan menggabungkan peluncuran redesign ini dengan cutover domain (`DM-02`).

Pertahankan identitas visual, ubah layout. Urutan tujuan: kenal komunitas → jadi member → daftar kelas → kerja sama → tawarkan talent. Navigasi: Komunitas, Membership, Acara, Kerja Sama, Talent, Masuk. Menu Acara sudah bisa diakses sejak fase 1.

1. **Kenali panggungnya.** Foto nyata satu pembicara dengan audiens, kalimat pembuka tentang pengalaman pertama berbicara, tombol Kenali Komunitas dan akses Jadwal.
2. **Dari penonton menjadi pembicara.** Cerita singkat satu member dengan izin, cuplikan kegiatan mingguan dan bukti aktivitas aktual. Gabungkan pilar dan nilai ke dalam cerita, bukan dua deret kartu.
3. **Ikut komunitas.** Perjalanan minggu pertama, manfaat, biaya transparan dan CTA Jadi Member.
4. **Agenda terdekat.** Gunakan data AC-01; jangan mengisi ruang dengan kelas duplikat.
5. **Kerja sama.** Contoh format pelatihan institusi, studi kasus berizin, logo mitra dan CTA Diskusikan Program.
6. **Talent pilihan.** Tampilkan hanya profil publik yang memenuhi syarat mengikuti pengaturan approval. Gunakan kontak tim sebelum fitur booking siap, lalu CTA Ajukan Brief.
7. **FAQ dan kontak.** Jelaskan beda ikut kelas dan jadi member, akses kelas serta bantuan pembayaran.

| Agenda terbit mendatang | Komposisi |
|---|---|
| 0 | Tampilkan kegiatan rutin berikutnya bila ada; jika tidak, sembunyikan blok penjualan |
| 1 | Satu sorotan editorial: poster di kiri, manfaat, pembicara, waktu, moda, harga dan CTA di kanan. Di HP susun vertikal. Tanpa carousel, panah atau indikator |
| 2 | Dua kartu sejajar, ditumpuk di HP |
| 3+ | Grid maksimal tiga agenda terdekat dan Lihat Semua. Kelas habis tetap berlabel, CTA mengikuti ketersediaan |

Referensi arah: [Abdul Samad](https://www.abdulsamad.co.uk/) untuk eksplorasi ritme editorial, bukan salinan. Gunakan tipografi tegas, foto panggung otentik dan ruang kosong. Mulai dengan CSS; GSAP hanya untuk transisi cerita yang teruji. Lenis tidak wajib. Hindari scroll terkunci, video berat di hero dan konten yang hilang tanpa JS animasi.

**Uji:** lebar 360, 768 dan 1440 px, keyboard, reduced motion, tidak ada CTA tertutup. Bandingkan sebelum/sesudah pada kondisi sama. Target lapangan p75 seluler: LCP ≤2,5 dtk, INP ≤200 ms, CLS ≤0,1. Bila sampel lapangan belum cukup, labeli pengukuran lab sebagai sementara.
