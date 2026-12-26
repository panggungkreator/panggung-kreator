# Ekosistem komunitas: dari peserta acara sampai talent profesional

| Atribut | Nilai |
|---|---|
| **Tanggal** | 2026-12-23 |
| **Urutan** | `01` — Roadmap induk & tracker lintas fase (Fase 1–5 + Paralel) |
| **Prasyarat** | — (baca dokumen ini terlebih dahulu sebelum mengeksekusi `02`–`04`) |
| **Status** | Fase 1 (AC-01–04), Fase 2 (WA-01–02) & Fase 3 (UX-01–02) siap diuji; Fase 4–5 belum dimulai |
| **Navigasi** | [Plan umum](../IMPLEMENTATION-PLAN.md) · Lanjut → [`02` Workshop & Online Class](2026-12-23-02-workshop-online-class.md) |

**Keputusan arah:** dahulukan menu acara, kemudian onboarding pembayaran membership, lalu redesign. Pembayaran tiket termasuk fase acara, bukan menunggu fase membership. Siapkan domain secara paralel; jangan menggabungkan perpindahan domain dan peluncuran desain dalam satu rilis. Nomor paket di sini berlaku untuk inisiatif ini, bukan penomoran ulang fase di [plan umum](../IMPLEMENTATION-PLAN.md).

## Urutan dokumen plan (`2026-12-23`)

| Urutan | Dokumen | Lingkup & Fase | Prasyarat |
|---|---|---|---|
| `01` | [2026-12-23-01-ekosistem-komunitas.md](2026-12-23-01-ekosistem-komunitas.md) *(dokumen ini)* | Audit, keputusan arah, urutan dan tracker Fase 1–5 + Paralel | — |
| `02` | [2026-12-23-02-workshop-online-class.md](2026-12-23-02-workshop-online-class.md) · [Simulasi workflow](2026-12-23-02-workflow-workshop-online-class.html) | Detail implementasi **Fase 1 (AC-01–04)**: CMS acara, formulir, tiket Mayar & operasional | `01` + acara pilot dipilih |
| `03` | [2026-12-23-03-acara-pembayaran-beranda.md](2026-12-23-03-acara-pembayaran-beranda.md) | Spesifikasi produk **Fase 1–3**: aturan AC-01–04, **Fase 2 (WA-01–02)** & **Fase 3 (UX-01–02)** | AC-01–04 via `02`; WA-01 setelah AC-03; UX-01 setelah AC-01 & WA-02 |
| `04` | [2026-12-23-04-talent-latihan-domain.md](2026-12-23-04-talent-latihan-domain.md) · [Simulasi workflow](2026-12-23-04-workflow-talent.html) | Spesifikasi **Fase 4 (TA-01–02)**, **Fase 5 (GA-01–02)**, **Paralel (DM-01–02)** & metrik pitch deck | TA-01: validasi absensi & consent; GA-01: akses member; DM-01: paralel terpisah dari rilis desain |

## Audit dan keputusan

Audit kode lokal, bukan konfirmasi perilaku produksi, konfigurasi vendor atau tampilan situs eksternal. Tautan kode adalah titik pemeriksaan. Nilai ambang, skema teknis dan batas pilot di bawah adalah usulan sampai diuji.

| Area | Bukti saat ini | Keputusan dan gap |
|---|---|---|
| Acara | [Form admin](../../../front/app/(admin)/admin/acara/create/AcaraCreateForm.tsx) dan [tipe dinamis](../../../front/supabase/migrations/20260908120000_dynamic_event_types_and_venue_use_count.sql) sudah mengenal kapasitas dan workshop | Gunakan kalender bersama. Pisahkan pendaftaran, reservasi tiket, kehadiran dan akses online. Tamu tidak wajib menjadi member. |
| Pembayaran | [Checkout](../../../front/lib/actions/checkout-actions.ts) mengirim mobile ke Mayar; [settlement](../../../front/lib/payments/settle.ts) mengaktifkan member dan memproses referral; [akses WA](../../../front/lib/actions/membership-whatsapp-actions.ts) mensyaratkan transaksi dan member paid | Jangan gunakan settlement membership apa adanya untuk tiket. Hak grup untuk bundel gratis perlu aturan eksplisit. Belum terbukti nomor tampil di email Mayar. |
| Beranda | [Halaman komunitas](../../../front/app/(community)/page.tsx) sudah punya program, perjalanan, membership, galeri dan mitra | Pisahkan penjelasan program tetap dari agenda aktual. Satu kelas menjadi sorotan tunggal. |
| Talent | [Daftar](../../../front/app/(community)/talent/page.tsx) mengambil seluruh kolom member ber-username, menyaring di browser. [Detail](../../../front/app/(community)/talent/[username]/page.tsx) membaca pengalaman dan portfolio. [Absensi](../../../front/app/(admin)/admin/acara/[id]/page.tsx) memiliki relasi acara-member. | Username bukan izin publikasi. Butuh kurasi, agregasi kehadiran, pengelolaan permintaan klien dan pembukuan per pekerjaan. |
| Latihan | [Blueprint](../../product/BLUEPRINT-PANGKRE.md) mencakup enam Stage, mentor, rekaman serta paket belajar | Ambil mekanisme latihan untuk membership. Platform belajar tetap terpisah, tanpa mewajibkan perekaman di MVP. |
| Domain | [Proxy](../../../front/proxy.ts), [login](../../../front/app/(auth)/login/page.tsx), [callback](../../../front/app/auth/callback/route.ts) dan [SEO](../../../front/lib/seo.ts) bergantung pada host | Tujuan panggungkreator.com, tanpa tenggat tetap. Inventaris host, autentikasi, integrasi dan URL terindeks sebelum pindah. |

## Urutan dan pelacakan

**Fokus AC-01–04:** [Workflow interaktif](2026-12-23-02-workflow-workshop-online-class.html) · [Detail implementation plan](2026-12-23-02-workshop-online-class.md).

Baca [spesifikasi acara, pembayaran dan desain](2026-12-23-03-acara-pembayaran-beranda.md) serta [talent, latihan, domain dan metrik](2026-12-23-04-talent-latihan-domain.md). Mulai dari AC-01. Jangan menunggu semua fitur opsional untuk menguji satu kelas nyata.

| Fase / ID | Hasil yang harus dibuktikan | Prasyarat | Implementasi | Verifikasi |
|---|---|---|---|---|
| 1 · AC-01 | Admin menerbitkan satu kelas dengan satu harga tanpa menambah kategori | Pilih acara pilot | Siap diuji | Unit test & build lulus (2026-12-24); uji E2E menyusul |
| 1 · AC-02 | Checkbox admin menentukan form membership dan hak aktivasi tanpa bergantung pada harga | AC-01 | Siap diuji | Unit test & build lulus (2026-12-24); uji E2E menyusul |
| 1 · AC-03 | Tiket gratis/berbayar dan bundel lolos matriks; stok tidak negatif | AC-02 | Siap diuji | Unit test & build lulus (2026-12-24); uji E2E/Mayar menyusul |
| 1 · AC-04 | Akses peserta terkonfirmasi terkirim; opsi acara dapat dimatikan | AC-03 | Siap diuji | Unit test & build lulus (2026-12-24); uji E2E menyusul |
| 2 · WA-01 | Pembayaran sah memicu halaman sukses, email dan undangan WA member | AC-03, kanal resmi | Siap diuji | Unit test & build lulus (2026-12-24); uji kanal resmi menyusul |
| 2 · WA-02 | Admin menerima nomor WA dan menindaklanjuti kegagalan tanpa menagih ulang | WA-01 | Siap diuji | Unit test & build lulus (2026-12-24); uji email/WA live menyusul |
| 3 · UX-01 | Beranda menampilkan 0/1/2/3+ agenda secara tepat di HP dan desktop | AC-01, WA-02 untuk rilis | Siap diuji | Unit test & build lulus (2026-12-24); uji viewport 360/768/1440 menyusul |
| 3 · UX-02 | Lima tujuan navigasi, aksesibilitas dan performa teruji | UX-01 | Siap diuji | Unit test & build lulus (2026-12-24); uji CWV/a11y browser menyusul |
| 4 · TA-01 | [Usulan tab Publikasi Talent](2026-12-23-04-workflow-talent.html) di Data Center → Member: izin pemilik wajib, approval admin opsional (OFF) | Validasi data absensi dan consent | Belum | Belum |
| 4 · TA-02 | Booking lanjutan dan sakelar komisi terpisah (OFF); perubahan tidak berlaku surut | TA-01 | Belum | Belum |
| 5 · GA-01 | Member menyelesaikan latihan teleprompter tanpa unggah rekaman | Akses member | Belum | Belum |
| 5 · GA-02 | Misi berulang dan bukti tampil terhubung tanpa memengaruhi ranking komersial | GA-01, absensi valid | Belum | Belum |
| Paralel · DM-01 | Seluruh host dan integrasi punya hasil uji serta penanggung jawab | Konfirmasi kepemilikan domain | Belum | Belum |
| Paralel · DM-02 | Perpindahan, pemantauan dan pemulihan tervalidasi | DM-01, persetujuan cutover | Belum | Belum |

**Cara pakai:** implementasi = Belum / Berjalan / Siap diuji. Verifikasi = Belum / Gagal / Lulus. Saat memulai, catat PIC dan tanggal; saat menutup, lampirkan bukti staging, hasil aktual, versi rilis dan sisa risiko per ID. Laporkan jumlah siap diuji dan jumlah lulus secara terpisah. Opsi AC-04 yang belum diaktifkan dicatat per opsi, bukan otomatis lulus. Jangan melabeli pilot sebagai rilis seluruh fitur.

## Keputusan sebelum rilis, bukan penghambat seluruh roadmap

- **Founder dan operasional, sebelum AC-03:** pilih kelas pilot, harga, hak member lama, kebijakan refund, masa reservasi dan apakah ada komisi bundel. Rekomendasi awal: tanpa perpanjangan atau komisi otomatis.
- **Operasional, sebelum WA-01:** tentukan nomor organisasi, penyedia resmi, persetujuan pesan, serta penerima email internal. Tidak menggunakan nomor pribadi.
- **Founder, sebelum membuka komisi TA-02:** sepakati persentase jasa, kontrak, pajak, pembatalan, hak penggunaan karya dan jadwal pembayaran talent. Bukan syarat untuk memulai pilot tanpa komisi.
- **Teknis, sebelum DM-02:** pastikan akses registrar, DNS, hosting dan pihak yang dapat memulihkan layanan. Tidak menetapkan tanggal berdasarkan asumsi Januari.

Untuk inisiatif berikutnya gunakan folder tanggal dan penomoran urutan implementasi sesuai konvensi `docs/plan/YYYY-MM-DD/YYYY-MM-DD-<urutan>-<nama-plan>.md` (lihat [IMPLEMENTATION-PLAN.md](../IMPLEMENTATION-PLAN.md) aturan G-7). Pertahankan indeks ini sebagai rekam keputusan, bukan berkas tahunan yang ditimpa.
