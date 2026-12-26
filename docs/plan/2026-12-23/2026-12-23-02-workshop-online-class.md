# Workshop & Online Class — Detail Implementation Plan

| Atribut | Nilai |
|---|---|
| **Tanggal** | 2026-12-23 |
| **Urutan** | `02` — Detail implementasi **Fase 1 (AC-01–04)** |
| **Prasyarat** | [`01` Roadmap ekosistem komunitas](2026-12-23-01-ekosistem-komunitas.md) · Acara pilot & lingkungan uji terisolasi |
| **Status** | Implementasi inti AC-01–04 selesai (4/4 siap diuji), migrasi Dev & Prod sinkron; menunggu uji E2E browser/Mayar |
| **Navigasi** | [Plan umum](../IMPLEMENTATION-PLAN.md) · ← [`01` Tracker](2026-12-23-01-ekosistem-komunitas.md) · [`03` Aturan produk AC-01–04, WA & UX](2026-12-23-03-acara-pembayaran-beranda.md) → · [Coba workflow](2026-12-23-02-workflow-workshop-online-class.html) |

> **Panduan eksekusi:** kerjakan berurutan dari AC-01 → AC-02 → AC-03 → AC-04 menggunakan checklist (`- [ ]`) di bawah. Ikuti aturan coding, migrasi, RLS, dan definisi selesai di [AGENTS.md](../../engineering/AGENTS.md) serta aturan global di [IMPLEMENTATION-PLAN.md](../IMPLEMENTATION-PLAN.md).

**Tujuan:** admin dapat menerbitkan satu workshop tatap muka atau kelas daring, menerima member dan tamu, mengontrol kuota dan memastikan peserta memperoleh tiket serta hak yang dijanjikan.

**Arsitektur usulan:** gunakan Event sebagai induk. Tambahkan konfigurasi pendaftaran, tiket, pesanan dan check-in yang tidak mewajibkan akun member. Pisahkan penerbitan tiket, pemberian membership dan pengiriman notifikasi agar kegagalan satu proses bisa dipulihkan tanpa menagih ulang.

**Stack:** Next.js App Router, TypeScript, Supabase Postgres/Auth/Storage, Mayar QRIS, SMTP dan Vitest.

## 1. Apa yang diluncurkan?

Pilot satu sesi per acara, satu peserta per pendaftaran. Mulai dari satu harga, lalu uji beberapa kategori, tanpa membuat dua sistem checkout. Semua mode harus lolos uji sebelum diaktifkan untuk publik. Tidak termasuk LMS, kelas berseri, redesign beranda, komisi talent atau otomatisasi WA baru.

| Paket | Hasil yang dapat didemokan | Ketergantungan | Implementasi | Verifikasi |
|---|---|---|---|---|
| AC-01 | Admin membuat draf, pratinjau dan menerbitkan kelas; pengunjung membaca detail | Lingkungan uji terisolasi | Siap diuji | Unit test & build lulus (2026-12-24) |
| AC-02 | Member masuk atau tamu mengisi formulir yang sesuai | AC-01 | Siap diuji | Unit test & build lulus (2026-12-24) |
| AC-03 | Pesanan gratis/QRIS, stok aman, aktivasi tepat sasaran | AC-02, kredensial uji | Siap diuji | Unit test & build lulus (2026-12-24) |
| AC-04 | Tiket, akses, peserta, check-in dan laporan dapat dipakai petugas | AC-03 | Siap diuji | Unit test & build lulus (2026-12-24) |

**Urutan demonstrasi:** draf → pratinjau → pendaftaran gratis tanpa membership → tiket dan akses → berbayar → bundel → kombinasi dan pemulihan. Kerjakan pengiriman dasar AC-04 bersama jalur gratis AC-03. Jangan membuka tombol daftar publik hanya karena halaman detail sudah jadi. Catat PIC, tanggal, build, bukti dan hasil per ID di tracker. Implementasi dan verifikasi masing-masing dihitung dari paket inti siap diuji dan lulus ÷ 4; opsi tambahan dilaporkan terpisah.

## 2. Audit yang menentukan desain

- Sidebar produksi: **Komunitas → Event**, route /admin/acara. Pakai item dan izin acara yang ada, bukan menu workshop baru. [Registry](../../../front/lib/admin-page-registry.ts) bukan sumber label sidebar aktual.
- [Aksi acara](../../../front/lib/actions/event-actions.ts) menyimpan venue, memberi nilai bawaan kapasitas 50 dan publikasi true, serta membuat album. [Dual sync](../../../front/lib/supabase/dual-sync.ts) dapat menjalankan insert di dua database dengan ID berbeda. Untuk acara bertiket, operasi tulis hanya pada lingkungan aktif, termasuk tipe, venue, album dan perubahan lanjutan. Jangan memakai ID dev untuk stok produksi. Uji alur lama dengan klien tiruan, bukan koneksi produksi.
- Pemeriksaan metadata Supabase produksi, hanya baca: events.location dan capacity wajib. Gunakan nama platform sebagai lokasi publik online, bukan URL. attendances.member_id serta transactions.member_id wajib. Tidak ditemukan tabel tiket atau registrasi acara pada pemeriksaan nama tabel terkait. Jangan mengubah kewajiban member pada tabel lama atau membuat member palsu.
- [Checkout member](../../../front/lib/actions/checkout-actions.ts) dan [settlement](../../../front/lib/payments/settle.ts) memiliki efek aktivasi dan referral. [Webhook](../../../front/app/api/webhooks/mayar/%5Bsecret%5D/route.ts) mencari transactions dan bisa mengakhiri permintaan sebelum tiket dikenali. Cabangkan berdasarkan identitas pembayaran, bukan hanya email dan nominal.
- [Form membership](../../../front/app/(checkout)/registration/CheckoutClient.tsx) menjadi sumber aturan field. [Akses grup](../../../front/lib/actions/membership-whatsapp-actions.ts) memerlukan transaksi paid; bundel gratis perlu hak sah tanpa transaksi fiktif. Audit juga tampilan admin dan analitik yang menghitung pendapatan berdasarkan status member.

## 3. Alur layar dan aturan produk

### Admin · Komunitas → Event → Buat Event

1. Pilih jenis program dan aktifkan **Buka pendaftaran kelas** (bawaan mati untuk event lama). Pilih Offline atau Online secara independen. Simpan sebagai draf meski konten belum lengkap.
2. Isi judul, slug (otomatis generate dari judul dan unik), poster dan teks alternatif, ringkasan, manfaat, uraian lengkap, pembicara berulang (foto, nama, peran, bio), kontak bantuan dan kebijakan batal/refund. Jadwal tanggal, jam mulai–selesai WIB dan periode pendaftaran. Offline: venue, alamat dan petunjuk; online: nama platform publik serta tautan privat atau instruksi akses aman.
3. Isi kuota positif dan harga rupiah bulat ≥0. Satu tiket Umum dibuat otomatis. Sakelar multi-tiket membuka tambah/hapus baris nama, harga, kuota, periode dan syarat. Total kuota kategori ≤ kapasitas. Jangan menurunkan kuota di bawah kursi terpakai dan tertahan. Arsipkan kategori yang sudah dipesan.
4. Checkbox **Peserta nonmember otomatis menjadi member setelah pendaftaran terkonfirmasi**, default OFF, berlaku satu acara. Tidak ada ambang harga, biaya membership tambahan atau pilihan membeli membership di form peserta. Contoh: dua kelas Rp75.000 boleh memiliki kebijakan berbeda. Kunci kebijakan setelah pesanan pertama untuk pilot.
5. Atur opsi operasional → pratinjau sebagai tamu/member → terbit. Detail Event memuat Ringkasan, Peserta, Pembayaran & masalah, serta Pengaturan. Pisahkan status publikasi dari kuota dan waktu pendaftaran. Jika sudah ada pesanan, batalkan dengan alasan dan tindak lanjut; jangan hapus permanen.

### Peserta · Acara → Detail → Daftar → Tiket saya

- /acara: agenda terbit dan mendatang. /acara/[slug]: poster, status, judul, manfaat, jadwal WIB, lokasi/platform, uraian, pembicara, tiket, syarat, kebijakan, kontak. Mengikuti isi referensi, bukan tampilan. Satu kelas cukup satu sorotan. Di HP tombol daftar tidak menutupi informasi. Status belum buka, habis, ditutup, selesai atau batal menonaktifkan pembelian di UI dan server.
- Pilih tiket → masuk sebagai member atau lanjut sebagai tamu → isi data → ringkasan hak dan total → konfirmasi gratis atau QRIS → bukti dan cara mengakses ulang. Setelah login kembalikan ke pilihan tiket lokal yang valid; periksa stok lagi. Detail privat tidak diindeks atau disimpan dalam cache publik.
- /acara/[slug]/pesanan/[id]: ID bukan otorisasi. Verifikasi pemilik lewat sesi member atau tautan email sekali pakai yang ditukar menjadi sesi terbatas. Pemulihan via email dengan respons generik dan pembatasan percobaan. Jangan meletakkan data pribadi atau URL rapat di parameter publik.

| Peserta | Checkbox | Form | Hak setelah konfirmasi |
|---|---|---|---|
| Tamu | OFF | Nama lengkap, WA, email dan pertanyaan kelas | Tiket; tanpa akun, referral atau undangan grup member |
| Tamu | ON | Seluruh field dan aturan membership, pertanyaan kelas, persetujuan syarat akun | Tiket dan satu aktivasi otomatis; tanpa checkout kedua |
| Member aktif | OFF / ON | Login, isi otomatis dan pertanyaan yang belum terjawab | Tiket; akun dan hak lama tetap, tanpa tagihan membership baru |

Tiket berbayar tetap mengikuti harga kategori. Member aktif tidak otomatis mendapat diskon. Tamu dengan kontak akun lama harus membuktikan kepemilikan sebelum penautan. Bila identitas berbeda, status akun pending atau data bertabrakan, tahan proses yang berisiko dan arahkan ke petugas. Jangan mengubah profil global dari perubahan kontak tiket.

## 4. Kontrak data usulan

Semua file aplikasi di bawah relatif terhadap front/. Migrasi baru di supabase/migrations/ memakai timestamp berikutnya saat implementasi. Cocokkan ulang skema dev dan prod, jangan menimpa migrasi lama. Nama berikut belum merupakan objek produksi.

| Entitas | Data dan batasan utama |
|---|---|
| events + event_registration_settings | FK event_id unik; slug unik, mode, poster, speakers dan pertanyaan tervalidasi, waktu buka/tutup timestamptz, includes_membership default false, syarat versi, opsi. Jadwal, kapasitas dan is_published tetap milik events. Tanpa settings berarti event lama |
| event_private_access | event_id unik, URL/instruksi akses, waktu berlaku. Khusus server/petugas; tidak boleh ikut query publik, metadata atau email massal |
| event_ticket_types | id, event_id, nama, harga integer nonnegatif, kuota positif, periode, audience, archived_at. Kategori harus milik acara yang sama |
| event_registrations | id, event_id, ticket_type_id, member_id nullable, kontak ternormalisasi, identitas terverifikasi, jawaban, persetujuan versi, status awal member, snapshot checkbox, status dan waktu konfirmasi. Satu pendaftaran aktif per acara dan identitas terverifikasi |
| event_orders | registration_id, referensi EVT unik, kunci idempotensi, rincian harga/biaya/diskon, total, expires_at, status, paid_at. Satu reservasi aktif per pendaftaran. Gunakan rupiah bulat dan cek total di server |
| event_payment_attempts | order_id, invoice_id dan transaction_id Mayar unik saat terisi, nominal, status, waktu cek. Pisahkan percobaan baru dari pesanan dan simpan jejak rekonsiliasi |
| event_entitlements | registration_id + jenis hak unik (ticket atau membership), status, member_id hasil aktivasi, waktu, alasan gagal/cabut. Hak tiket tidak otomatis berarti hak grup |
| event_checkins | registration_id unik, petugas, metode dan waktu. Check-in kelas tidak dihitung dua kali atau dianggap Open Mic |
| event_jobs | kunci pekerjaan unik per pesanan/jenis/versi, status, percobaan, waktu berikut, error tersanitasi. Tugas aktivasi, konfirmasi, reminder dan penanganan ulang |

**Akses:** RLS dan grant eksplisit sejak migrasi pertama. Anonim hanya membaca proyeksi kolom publik untuk acara terbit. Jangan mengandalkan penyembunyian UI. Kontak, pertanyaan privat, pesanan, token, tautan dan jobs tidak dapat dibaca langsung oleh publik. Untuk RPC internal batasi eksekusi ke server, periksa hak pada setiap tindakan, tetapkan search_path aman. Operator perlu izin acara per tindakan dan penugasan bila ada; petugas check-in tidak memerlukan data finansial. Simpan hash token, masa berlaku dan penggunaan; jangan log token, isi formulir atau data pelanggan. Tentukan retensi dan akses ekspor sebelum pilot.

**Mesin status:**

- Pendaftaran: draft → held → confirmed; alternatif expired/cancelled. Check-in adalah fakta terpisah, bukan pengganti konfirmasi.
- Pembayaran: free atau pending → paid / expired / failed; anomali → review; refund hanya setelah bukti pengembalian. Jangan menandai Rp0 sebagai omzet.
- Hak: pending → granted / retry / revoked. Misalnya tiket granted dan membership retry berarti tiket tetap dapat dibuka, dengan pesan bahwa aktivasi sedang diproses.
- Ketersediaan = kapasitas dikurangi konfirmasi sah dan hold belum kedaluwarsa. Hitung juga batas kategori di transaksi yang sama. Gunakan jam database. Batalkan atau lepaskan hold tepat sekali; jangan menjumlahkan pesanan gagal.

## 5. Urutan implementasi dan bukti

Untuk setiap tugas: tulis tes merah → jalankan dan pastikan alasan gagal → implementasikan perubahan terkecil → ulangi tes dan regresi terkait → lampirkan bukti. Nama file baru di bawah adalah usulan. Setiap akhir paket harus bisa didemokan di staging tanpa penulisan ke produksi.

### AC-01 · Katalog dan CMS

- [x] **01.1 Isolasi.** Tambahkan lib/events/__tests__/event-write.test.ts dengan dua klien tiruan. Buktikan alur bertiket tidak memanggil klien kedua untuk create/edit/delete, venue, tipe dan album. Refaktor lib/actions/event-actions.ts untuk memilih jalur lokal sebelum efek samping apa pun. Gunakan tipe yang tersedia dan venue lokal. Pastikan event lama masih berfungsi dan tidak berubah menjadi bertiket.
- [x] **01.2 Skema & validasi.** Migrasi pertama: settings, private_access, ticket_types, RLS dan publikasi atomik. Buat lib/events/catalog.ts dengan validatePublication(input, now) yang mengembalikan daftar kesalahan per field. Uji tanggal terbalik, harga negatif, kuota nol, kuota kategori berlebih, tautan privat bocor, dan draf tidak lengkap. Jadwal tervalidasi dalam Asia/Jakarta, simpan batas waktu sebagai instan.
- [x] **01.3 Editor.** Di app/(admin)/admin/acara/ sambungkan create/AcaraCreateForm.tsx dan [id]/edit/AcaraEditForm.tsx ke RegistrationSettingsFields.tsx bersama. Tambah pratinjau, indikator tiket di AcaraListClient.tsx dan aksi tutup/batal di [id]/AcaraDetailClient.tsx. Gunakan checkPermission, log mutasi, cegah kehilangan data pada edit. Draf eksplisit false untuk is_published. Uji buka ulang draf dan publikasi oleh operator tanpa izin. *(Catatan: dipisahkan ke menu khusus `AKADEMI & KELAS → Workshop & Kelas` `/admin/workshop` sesuai keputusan pemilik agar `/admin/acara` tetap khusus kegiatan mingguan member WA.)*
- [x] **01.4 Publik.** Tambah app/(community)/acara/page.tsx dan acara/[slug]/page.tsx di grup yang sama, tautkan dari components/community/Header.tsx. Gunakan lib/events/public-catalog.ts untuk select kolom aman. Periksa proxy.ts, metadata kanonis, sitemap hanya untuk publik, invalidasi cache saat tutup/batal. Verifikasi draf 404 bagi anonim, tanpa URL rapat di HTML maupun respons jaringan.

**Lulus:** satu workshop offline dan satu kelas online dapat terbit dari CMS Event, termasuk kategori tunggal dan jam WIB benar. Event mingguan lama tetap bisa diedit. Tombol pembelian tetap terkunci hingga tahap operasional siap.

### AC-02 · Identitas dan formulir

- [x] **02.1 Kontrak form.** Buat lib/events/registration.ts dan __tests__/registration.test.ts. resolveRegistrationMode(memberState, includesMembership) menghasilkan guest, enroll, existing atau verify. Pindahkan aturan profil bersama dari app/(checkout)/registration/CheckoutClient.tsx dan lib/actions/checkout-actions.ts ke lib/membership/profile-fields.ts tanpa memindahkan logika pembayaran. Uji nama, WA, email wajib; nama panggung, Instagram, TikTok dan profesi mengikuti aturan checkout terkini.
- [x] **02.2 Identitas.** Tambah migrasi registrations dan lib/actions/event-registration-actions.ts. Normalisasi email dan WA secara konsisten, validasi field dinamis dari definisi acara, cek kepemilikan dan konflik, batasi percobaan. Ambil member dari sesi, bukan payload. Simpan versi izin dan status awal, tanpa membuat Auth user saat formulir dikirim. Draf tidak menahan kursi.
- [x] **02.3 UX.** Tambah RegistrationForm.tsx di app/(community)/acara/[slug]/. Pertahankan tiket saat login tanpa menyimpan PII di URL. Bila checkbox ON, jelaskan hak sejak halaman detail; tanpa persetujuan syarat membership jangan lanjut. Validasi harga dan versi syarat ulang saat konfirmasi; jika berubah minta pengguna meninjau ulang. Uji login batal, akses silang, kirim dua kali dan field tidak relevan.

**Lulus:** keempat kombinasi tamu/member × checkbox memberikan data dan hak yang benar; checkout membership mandiri tetap lulus tes lama.

### AC-03 · Reservasi, Mayar dan pemberian hak

- [x] **03.1 Reservasi.** Migrasi orders, payment_attempts, entitlements dan jobs. Buat RPC reserve_event_order(registration_id, request_key) yang mengunci acara lalu kategori dengan urutan konsisten, memeriksa syarat, periode, hold dan kuota, menghitung total dari database dan mengembalikan pesanan yang sama untuk retry. Jangan memanggil API eksternal selama lock. Tes dua koneksi bersamaan merebut satu kursi; tepat satu berhasil.
- [x] **03.2 Gratis.** RPC confirm_event_order memeriksa total nol atau bukti lunas yang diverifikasi server. Untuk nol, konfirmasi dalam transaksi reservasi, tulis hak tiket dan jobs sekali; tidak membuat invoice. Simulasikan refresh dan kegagalan pengiriman setelah commit.
- [x] **03.3 QRIS.** Buat lib/payments/event-orders.ts dengan createEventInvoice(orderId) dan checkEventPayment(orderId, source). Gunakan createQrisInvoice dan getTransaction di lib/mayar/invoice.ts dengan referensi EVT. Catat upaya sebelum request; timeout yang belum jelas masuk rekonsiliasi sebelum membuat invoice lain. Selaraskan waktu hold dengan masa berlaku QRIS yang didukung vendor. Nominal yang dibandingkan adalah nilai tagihan final sesuai aturan biaya yang telah diuji.
- [x] **03.4 Routing webhook.** Perluas app/api/webhooks/mayar/[secret]/__tests__/route.test.ts sebelum route.ts. Setelah validasi request, cocokkan ID vendor secara unik terhadap jalur tiket dan membership. Tiket dikenali sebelum early return. Jangan pernah memilih tiket atau mengaktifkan member dari email + nominal saja. Jika ID tidak tersedia, jalankan verifikasi tiap kandidat berdasarkan ID vendor tersimpan; identitas ambigu → review. Pertahankan pemeriksaan secret, batas request dan regresi membership. Polling halaman dan cek manual memakai fungsi verifikasi yang sama. Sediakan job rekonsiliasi bila webhook tiba sebelum ID tersimpan atau browser ditutup.
- [x] **03.5 Pemenuhan.** Satu transaksi mengunci ulang pesanan dan stok, memverifikasi status dan nominal, menulis konfirmasi serta tugas unik. Pembayaran setelah hold berakhir masuk review, tidak menambah stok terjual otomatis. Buat lib/events/fulfillment.ts: hanya enroll yang dapat membuat atau mengaitkan akun terverifikasi melalui proses Auth yang dapat dilanjutkan, kirim tautan penetapan akses aman. Jika Auth sukses tetapi penyimpanan gagal, rekonsiliasi identitas sebelum retry. Jangan memanggil settleTransaction membership untuk tiket. Perluas lib/actions/membership-whatsapp-actions.ts agar menerima hak membership sah yang belum dicabut. Jangan memberi komisi referral atau mencatat harga kelas sebagai pembayaran membership.
- [x] **03.6 Pemulihan.** Tambah antrean masalah di detail admin: invoice tak pasti, bayar terlambat, nominal berbeda, konflik identitas, aktivasi gagal dan kirim ulang. Aksi cek ulang atau tandai refund dengan bukti dan log; bukan tombol paksa lunas. Uji webhook yang sama bersamaan dengan polling, dua invoice lunas, callback palsu, batal, refund sebagian/penuh dan pemulihan tanpa mencabut hak akun lama.

**Lulus:** satu peserta memperoleh paling banyak satu tiket aktif per acara dan satu aktivasi baru bila berhak. Tidak ada stok negatif, notifikasi ganda akibat replay atau perubahan pada ledger referral.

### AC-04 · Akses dan operasional

- [x] **04.1 Pengiriman.** Tambah lib/events/delivery.ts, lib/email-templates/event-confirmation.ts dan halaman pesanan. Proses job dengan lease, batas retry, log ID pengiriman dan penanganan hasil tidak pasti. Gunakan penyedia idempoten bila tersedia. Uji email gagal, token kedaluwarsa, akses orang lain, dan pemulihan dari email baru. Ticketing tidak bergantung pada koneksi WA.
- [x] **04.2 Peserta.** Tambah [id]/EventParticipants.tsx di admin/acara dan migrasi event_checkins. Filter terkonfirmasi, pending, bermasalah, hadir; cari nama/referensi. Check-in manual hanya untuk tiket valid pada acara terkait. Uji scan/klik berulang dan event salah. Tamu tidak masuk attendances lama. Jika riwayat member ditampilkan, gabungkan berdasarkan sumber tanpa menduplikasi absensi.
- [x] **04.3 Laporan.** Rekam kunjungan unik sesuai izin, formulir dikirim, konfirmasi, pembayaran, aktivasi, penyampaian tiket, check-in dan refund. Deduplikasi berdasarkan ID internal; gunakan status sebelum pendaftaran untuk denominator aktivasi. Laporan per acara: keterisian, peserta hadir, aktivasi sukses/gagal, tiket bruto, refund, biaya dan penerimaan bersih. Cocokkan dengan daftar transaksi. Tanpa basis pengukuran tampilkan “Tidak berlaku”, bukan nol.
- [x] **04.4 Opsi.** Siapkan sakelar per acara. Hanya tampilkan opsi yang siap digunakan atau jelaskan prasyarat. Masing-masing perlu uji ON/OFF independen. Saat OFF tidak ada field wajib, job atau pengiriman terkait. *(Sakelar OP-01..06 disiapkan default OFF.)*

| ID tambahan | Ketika ON | Bukti lulus |
|---|---|---|
| OP-01 QR | QR berisi token tiket, bukan kontak | Scan kedua tidak menambah hadir; tersedia cara manual |
| OP-02 Zoom/Meet | Kirim akses via halaman terlindungi setelah konfirmasi | Bila OFF instruksi dasar tetap tersedia; ketika batal akses ditutup |
| OP-03 Reminder | H-1 dan sebelum mulai, jadwal WIB | Jadwal berubah menggantikan job lama, tidak ada pesan setelah batal |
| OP-04 Sertifikat | Berdasarkan kehadiran valid | Peserta absen ditolak, koreksi nama tercatat |
| OP-05 Voucher/referral | Validasi periode, batas dan diskon di server | Total nol lewat jalur gratis; tidak memicu komisi membership |
| OP-06 Daftar tunggu | Tawaran berdasarkan giliran dengan batas waktu | Kursi tak direbut dua orang; tawaran bukan tiket |

**Lulus:** petugas dapat menemukan peserta, memulihkan tiket dan memverifikasi kehadiran tanpa akses langsung ke database. Halaman akses online menolak pengguna lain; jelaskan bahwa URL rapat yang sudah disalin tidak dapat ditarik kembali tanpa kontrol penyedia.

## 6. Matriks verifikasi dan rilis

Jalankan 2 moda × 2 harga (gratis/positif) × 2 jenis peserta × 2 nilai checkbox = **16 jalur inti**. Untuk tiap jalur catat ID uji, status pembayaran, jumlah tiket, perubahan akun, hak akses, pengiriman, stok dan hasil aktual. Tambahkan uji negatif berikut di luar 16 jalur.

| Risiko | Bukti wajib |
|---|---|
| Harga memengaruhi checkbox | Ulangi Rp75.000 dan Rp150.000 untuk ON dan OFF; kebijakan tetap eksplisit |
| Kategori | Tiket member ditolak untuk tamu; undangan diverifikasi; kuota global dan kategori tidak terlampaui |
| Keamanan | Anonim tidak membaca PII/tautan; operator tanpa izin ditolak; token lama dan lintas peserta gagal |
| Uang dan stok | Retry, nominal salah, invoice telat, webhook tanpa ID, dua pembeli terakhir, refund dan pembatalan teruji |
| Regresi | Checkout membership langsung, referral, absensi Open Mic, galeri dan login admin masih berfungsi |
| Usabilitas | HP 360 px dan desktop, keyboard, pesan kesalahan, kembali dari login, jaringan putus dan buka ulang dari email |

Dari front/ setelah implementasi, jalankan per tahap:

~~~sh
npm test -- lib/events
npm test -- lib/mayar lib/payments app/api/webhooks/mayar
npm test
npx tsc --noEmit
npm run lint
npm run build
~~~

Vitest tidak membuktikan lock atau RLS. Jalankan integrasi database di lingkungan terisolasi dengan dua sesi paralel, peran anonim/member/operator dan data sintetis. Uji pembayaran di lingkungan uji yang tersedia atau mock; transaksi nyata perlu izin terpisah. Simpan hasil aktual dan bedakan simulasi dari pengujian vendor.

**Sebelum rilis:** lengkapi ID F/T/C dan screen di PRD, APPFLOW, ARCHITECTURE dan panduan desain, perbarui TESTING-GUIDE serta tracker. Siapkan backup, migrasi aditif teruji, izin job dan pemantauan. Terapkan produksi hanya dengan persetujuan eksplisit. Urutan: skema → handler pembayaran dan worker → CMS → pratinjau internal → aktifkan satu kelas. Awasi pesanan pending, salah nominal, stok, email gagal dan aktivasi tertunda saat pembukaan dan setelah acara.

**Jika bermasalah:** nonaktifkan pendaftaran baru per kelas, pertahankan halaman tiket, webhook dan rekonsiliasi untuk pembayaran berjalan. Jangan menghapus tabel, tiket atau kontak yang sedang diproses. Cocokkan invoice dan pesanan, pulihkan pekerjaan tertunda, baru buka kembali setelah uji penyebab lulus.

**Keputusan yang belum dikunci:** kelas pilot dan kuota; durasi hold sesuai kemampuan Mayar serta biaya ditanggung siapa; hak/paket membership bundel dan perlakuan akun pending; syarat refund termasuk dampak pada membership baru; retensi kontak, kanal bantuan, serta opsi OP yang diperlukan hari pertama. Tidak menghalangi AC-01 sampai tahap pratinjau.
