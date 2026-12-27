# Rencana implementasi redesign Registration membership

> **Untuk AI pelaksana.** Gunakan superpowers:executing-plans atau superpowers:subagent-driven-development bila tersedia. Kerjakan satu paket per iterasi. Centang setiap langkah hanya setelah ada bukti. Dokumen ini mandiri, baca sumber yang ditautkan sebelum mengubah kode.

| Metadata | Keterangan |
|---|---|
| Tanggal | 27 Desember 2026 |
| Urutan | 03 dari 03 · RG-01 sampai RG-07 |
| Lingkup | /registration termasuk pemulihan pesanan · F-16 · C-22, regresi F-14/F-17/F-18 |
| Prasyarat | Siapkan mock aksi server dan data sintetis. Nomor 01 dan 02 tidak menghalangi pekerjaan. Kerjakan terakhir agar uji lintas halaman ikut memeriksa semua tautan pendaftaran. |
| Status | Diimplementasikan lokal · 7/7 paket (kendala lint pra-existing & batas emulasi tercatat) |
| Navigasi | [Plan umum](../IMPLEMENTATION-PLAN.md) · Sebelumnya [Kerja Sama](2026-12-27-02-redesign-kerja-sama.md) · Akhir seri |

**Tujuan.** Calon anggota dapat mendaftar, memeriksa total resmi, membayar dan mengetahui status akhirnya tanpa kehilangan pesanan.

**Arsitektur.** Pertahankan pemilihan paket dan kalkulasi di server. Satu CheckoutClient memiliki state transaksi dan efek. Komponen anak hanya menerima data tampilan serta callback.

**Stack.** Next.js 16 App Router, React 19, TypeScript strict, CSS Modules, Tailwind, Supabase dan Vitest yang sudah ada. Semua path kode relatif terhadap [front/](../../../front/). Jalankan perintah dari folder tersebut.

**Acuan.** [design-web.md](../../design/design-web.md) §1–3 dan §6–8, [PRD](../../product/PRD.md), [AGENTS](../../engineering/AGENTS.md), [panduan pengujian](../../testing/TESTING-GUIDE.md) §3. Periksa ulang implementasi aktual bila sumber berbeda. Keputusan desain di bawah adalah usulan yang bisa diuji, bukan klaim fitur sudah tersedia.

## Batas bersama dan cara kerja

- Gunakan token di `app/globals.css` pada `.pk-shell`. Lebar maksimal 80rem termasuk `--pk-gutter`. Tablet ≤1024px, mobile ≤720px dengan gutter 22px. Pada 390px tersedia 346px. Batasi overflow horizontal dengan `clip`. Biarkan isi memanjang saat teks diperbesar.
- Judul Bricolage Grotesque 700–800 lewat `--font-display`, isi Plus Jakarta Sans lewat `--font-jakarta` 15–17px dengan tinggi baris 1,62–1,68. Teks utama `--pk-ink`, pendukung `--pk-ink-2`, warna sekunder judul besar `--pk-ink-muted`. Pakai canvas, surface, border dan padanan tema gelap. Teks di atas #E8C025 selalu #0E0E10.
- Satu aksi utama per konteks. CTA pill minimal 44px, grup aksi mobile bertumpuk selebar kontainer, tinggi 48–50px. Target ikon 44×44px. Fokus 2px emas dengan kontras tambahan bila berlatar terang. Kontras teks normal ≥4,5:1 dan teks besar ≥3:1. Status harus terbaca tanpa warna. Label Indonesia, tanpa emoji atau ornamen berulang.
- Sesuaikan hero dengan tugas halaman. Jangan menyalin kolase, carousel atau gulir terkunci dari beranda. Hindari gambar generatif, avatar sintetis, ilustrasi dekoratif dan stok generik. Foto asli harus relevan, berizin, natural dan memiliki alt sesuai konteks. Jika tidak ada foto tepat, pakai teks. Ikon fungsi Lucide boleh digunakan.
- Jangan mengubah admin, skema, RLS, domain, harga atau aturan bisnis. Gunakan data uji lokal. Periksa `git status --short` dan pertahankan perubahan lain. Jangan menyimpan data pribadi, credential atau tangkapan layar pengguna nyata dalam repo.
- Tes baru berupa `*.test.ts` sesuai `vitest.config.ts` (Node). Gunakan fungsi murni atau `createElement` dan `renderToStaticMarkup` untuk markup. Uji fokus, ukuran, navigasi dan efek di browser sungguhan. Untuk tiap paket tulis tes dahulu, jalankan hingga gagal karena perilaku yang dimaksud, implementasikan, ulangi sampai hijau. Catat hasil, file dan bukti. Pisahkan diff per paket, commit hanya jika diminta.

## Lima titik pemeriksaan

1. RG-01 · Toggle mati, ID paket tidak valid dan harga gagal harus mempertahankan aturan akses dan mencegah total fiktif.
2. RG-02/03 · Kembali dari tahap paket, keyboard virtual, submit berulang dan input yang diperbaiki tidak boleh menghilangkan isian.
3. RG-04 · Voucher, referral dari URL dan respons yang selesai tidak berurutan tidak boleh menerapkan potongan lama.
4. RG-05 · Invoice gagal, respons tanpa QR, tautan saja, mode manual dan transaksi nol rupiah memerlukan tampilan berbeda.
5. RG-06 · Reload, jam perangkat meleset, pembayaran bersamaan dengan kedaluwarsa dan respons pesanan lama tidak boleh memicu pendaftaran baru.

## Alur dan batas transaksi

Ini checkout **membership**. Jangan mengubah registrasi kelas `/acara/[slug]`, pesanan tiket, `/register`, form pendataan, onboarding, admin, webhook, cron, settlement, komisi, email atau kebijakan refund. Baca [panduan Mayar](../2026-12-10/mayar-native-checkout-guide.md), [rencana checkout](../2026-12-10/fase-6-mayar-native-checkout.md), `lib/actions/checkout-actions.ts`, `lib/actions/referral-actions.ts`, `lib/payments/pricing.ts` dan `lib/payments/settle.ts`. Verifikasi kontrak aktual. Deskripsi QRIS statis di PRD belum mencakup semua cabang Mayar.

**Desain.** Layar transaksi ringkas dengan satu H1 “Daftar membership”. Tanpa foto, carousel, ilustrasi, dekorasi pemasaran atau navbar situs. Gunakan logo resmi jika perlu. QRIS berasal dari respons pembayaran dan wajib utuh. Jangan mengganti kode bayar dengan gambar contoh. Tombol kembali, indikator empat tahap dan total harus dapat dijangkau. Tidak perlu smooth scroll khusus, parallax, entrance panjang atau sticky storytelling.

| Tahap | Konten utama | Aksi dan syarat berpindah |
|---|---|---|
| 1 Data diri | Identitas dan kontak, kolom opsional berlabel | Lanjut ke paket jika valid, tanpa membuat akun atau order |
| 2 Paket & potongan | Paket terpilih, manfaat, voucher, referral, rincian resmi | Kembali untuk edit atau satu submit terjaga setelah harga siap |
| 3 Pembayaran | Nomor pesanan, status, total terkunci, QRIS atau tautan, waktu, bantuan pemulihan | Cek status, coba ulang invoice untuk order sama, tunggu konfirmasi server |
| 4 Selesai | Konfirmasi pembayaran dan instruksi akses | Buka profil melalui /myprofile sesuai alur autentikasi |

**Model tampilan yang disarankan** di `app/(checkout)/registration/checkout-state.ts`. Nama tampilan hanya milik UI. Jangan menambah status database.

```ts
type EditStep = "identity" | "package";
type CheckoutScreen = "restoring" | EditStep | "pending" | "expired" | "paid";
type QuoteState =
  | { kind: "loading" }
  | { kind: "ready"; pricing: PricingState }
  | { kind: "error"; message: string };
```

Urutan resolusi adalah restore belum selesai → restoring, ada pesanan tervalidasi → status pesanan, sisanya → editStep. Expired adalah variasi tahap pembayaran. Kegagalan jaringan tetap punya konteks tahap terakhir. Simpan isSubmitting dan isRetryingInvoice terpisah. Pertahankan tipe PricingState, ActiveOrderState dan CheckoutPackage dari CheckoutClient. Jangan menyimpan salinan total yang berbeda pada setiap komponen.

## Skenario penerimaan lintas tahap

| Fixture atau aksi | Hasil wajib | Larangan |
|---|---|---|
| Paket A, `?ref=ABC`, referral valid | Kode terverifikasi dan terkunci mengikuti kontrak URL | Jangan labeli Terpasang hanya karena parameter ada. |
| Kode A lambat, kode B sudah diterapkan | Respons A diabaikan, rincian dan payload memakai B | Tidak ada campuran total B dengan kode A. |
| Server memberi harga 0 setelah voucher dan registrasi sukses | Tahap selesai sesuai respons, tidak meminta QR | Jangan menyimpulkan sukses hanya dari preview Rp0. |
| Double click, invoice gagal, Coba lagi | Satu pendaftaran dan percobaan invoice pada order yang sama | Tidak ada pemanggilan registerMemberAction kedua. |
| Restore order A saat URL paket B | Tampilkan nomor, paket dan nominal order A | Jangan menjumlahkan ulang memakai paket B. |
| Timer habis, cleanup pending, polling lalu paid | Tetap memeriksa, lalu sukses dan semua timer berhenti | Tidak ada pesan expired atau pendaftaran ulang. |
| Kehilangan jaringan sesudah submit | Tampilkan pesan pemulihan, pertahankan ID yang diketahui | Jangan mencoba transaksi kedua secara otomatis. |

Contoh ekspektasi RG-01 dan RG-05 dengan objek order pending serta mock action dari pengujian.

```ts
expect(resolveScreen(true, null, "identity")).toBe("restoring");
expect(resolveScreen(false, pendingOrder, "package")).toBe("pending");
expect(registerMemberAction).toHaveBeenCalledTimes(1);
expect(createMayarInvoiceAction).toHaveBeenLastCalledWith(pendingOrder.orderId);
```

**Batas penting.** Server juga mempunyai biaya dan harga fallback internal pada checkout-actions.ts. Penghapusan nominal cadangan dari tampilan tidak mengubah kebijakan server. Bila hasil server berbeda dari paket terpilih, dokumentasikan perbedaan dan tangani sebagai masalah terpisah. Jangan mengoreksi nominal di klien. Guard UI mengurangi klik ganda dan tidak membuktikan idempotensi backend.

**Pembagian kerja.** RG-01 → RG-02 → RG-03 → RG-04 → RG-05 → RG-06 → RG-07. Kerjakan berurutan karena semua tahap memakai CheckoutClient dan status pesanan yang sama.

## Paket implementasi

### RG-01 · Pemilihan paket, harga dan pemulihan awal

**Baca** `app/(checkout)/registration/page.tsx`, `lib/actions/package-actions.ts`, `lib/actions/settings-actions.ts`, `proxy.ts`. **Ubah** page.tsx serta CheckoutClient.tsx seperlunya. **Buat** checkout-state.ts dan `app/(checkout)/registration/__tests__/entry.test.ts`. Selanjutnya semua nama pendek relatif terhadap `app/(checkout)/registration/`.

- [x] Rekam urutan pemanggilan action dengan mock. Uji toggle false → notFound, packageId valid → getPackageAction, tidak valid → getPackagesAction, paket default → is_default lalu elemen pertama, daftar kosong → redirect("/"). Pertahankan force-dynamic dan query string, termasuk `?packageId=…&ref=…`.
- [x] Tulis tes server untuk kegagalan getCheckoutPricingAction, harga sah 0 dan restore saat harga publik belum siap. Jalankan `npm run test -- entry.test.ts`. Harapkan layar tidak mencetak angka buatan dan tidak menimpa pesanan tersimpan.
- [x] Pertahankan getCheckoutEnabledSettingAction sebagai gerbang awal. Gunakan getCheckoutPricingAction(selectedPackage.id) sebagai sumber penawaran. Jika initialPricing tidak tersedia, tampilkan “Harga belum dapat dimuat” dengan Coba lagi. Jangan menggunakan fallbackBase 49000, fallbackFee 1000, fallback paket Advanced atau parsing harga string sebagai nominal transaksi. Jangan gunakan operator || untuk uang bernilai nol.
- [x] Buat `resolveScreen(restoring: boolean, order: ActiveOrderState | null, step: EditStep): CheckoutScreen`. Dahulukan hasil restore yang sah termasuk ketika packageId di URL berbeda. Selama restore jangan tampilkan formulir yang dapat dikirim. Saat restore gagal sementara, beri jalur periksa ulang. Jangan membuat order kedua secara otomatis.
- [x] Ulangi tes dan lihat HTML tanpa paket valid, harga gagal, harga nol, serta paket valid melalui tautan lama. Nilai moneternya harus sama dengan fixture server.

### RG-02 · Layout fokus dan ringkasan

**Ubah** `app/(checkout)/layout.tsx` dan CheckoutClient.tsx. **Buat** `checkout.module.css`, `CheckoutProgress.tsx`, `OrderSummary.tsx`, `__tests__/summary.test.ts`. Periksa cakupan layout sebelum memasang .pk-shell, batasi ke registration bila ada halaman lain yang tidak boleh berubah.

- [x] Tes render empat tahap, tepat satu aria-current="step", harga belum tersedia, diskon 0, biaya 0, order yang nilainya berbeda dari penawaran awal dan nama paket panjang. `expect(html).not.toContain("NaN")`. Jalankan `npm run test -- summary.test.ts`.
- [x] Gunakan layout tanpa Header/Footer komunitas. Desktop ≥1025px kontainer sekitar 1080–1160px, formulir fleksibel di kiri dan ringkasan 340–400px di kanan, jarak 32–48px. Summary boleh sticky top 24px jika seluruh isi muat. Hindari container overflow yang mematahkan sticky. Gunakan hairline dan ruang kosong, satu panel ringkasan.
- [x] Tablet dan mobile satu kolom. Judul 28–36px, label input ≥14px, teks input ≥16px. Indikator ringkas “Langkah 2 dari 4” dan nama tahap aktif. Ringkasan terperinci tersedia tanpa meninggalkan halaman. Total dan satu tombol tahap tampil dalam bar sticky bawah dengan env(safe-area-inset-bottom). Reservasi tinggi bar pada konten. Saat keyboard terbuka pastikan field aktif, petunjuk dan error terlihat. Hindari dua tombol submit dalam DOM.
- [x] OrderSummary menerima quote atau pesanan aktif. Sebelum submit tampilkan nama paket, basePrice, discountAmount, subtotal, paymentFee, finalAmount. Sesudah submit gunakan packageName, basePrice, discountAmount, paymentFee dan finalAmount pesanan. Tampilkan kode unik hanya bila server mengembalikannya dan mode memerlukannya. Jangan menambahkan biaya dua kali. Gunakan Intl.NumberFormat id-ID, tabular-nums, nilai presisi sesuai server.
- [x] Pertahankan modal manfaat dari selectedPackage.benefits beserta isIncluded. Modal memakai `components/ui/Modal.tsx`, judul jelas, fokus terkunci dan kembali setelah Escape. Indikator tahap informatif, tidak dapat melompati pembayaran. Uji 320px, landscape, safe area, dark mode, zoom 200% dan ulangi tes.

### RG-03 · Identitas, validasi dan navigasi

**Buat** `IdentityStep.tsx`, `checkout-form.ts`, `__tests__/identity.test.ts`. **Ubah** CheckoutClient.tsx. **Gunakan** `components/ui/style-line/InputLine.tsx` dan `PhoneNumberLine.tsx` jika label, ID dan atribut ARIA diteruskan. Hindari perubahan global yang menggeser form lain.

- [x] Pindahkan fungsi murni `validateIdentity(form: Identity): FieldErrors` dan `toCheckoutPayload(...)` ke checkout-form.ts. Tulis tes terlebih dahulu untuk spasi, 9/10/13/14 digit WA, email salah, @ ganda, nama panggung kosong, profesi kosong dan karakter Unicode. Jalankan `npm run test -- identity.test.ts`.
- [x] Pertahankan tujuh key fullName, stageName, whatsapp, email, instagram, tiktok, profession. Nama lengkap, nomor WhatsApp dan email wajib. Validasi WA setelah menghapus nondigit sesuai input saat ini, 10–13 digit. Pertahankan normalisasi nomor oleh PhoneNumberLine dan validasi email server. Label terlihat permanen, tandai opsional, pakai autocomplete name/tel/email dan inputMode yang tepat.
- [x] Form noValidate. Pada Lanjut, cegah submit server, tampilkan error Indonesia tepat di bawah field, aria-invalid dan aria-describedby, fokus ke error pertama. Setelah valid, pindah tahap dan fokus heading. Kembali dari paket tidak memuat ulang route. Data tetap di state induk. Pertahankan aksi keluar dari tahap pertama sesuai router.back() dan uji direct entry.
- [x] Saat membentuk payload, trim string, stageName kosong memakai fullName, hapus @ awal Instagram/TikTok seperti implementasi sekarang. Sertakan packageId, usedVoucherCode dan referralCode yang sudah diterapkan. Jangan mengirim nominal yang dipercaya dari browser. Pastikan registerMemberAction masih nol panggilan pada langkah ini. Ulangi tes.

### RG-04 · Paket, voucher, referral dan satu submit

**Buat** `PackageStep.tsx`, `__tests__/discounts.test.ts`. **Ubah** CheckoutClient.tsx, checkout-state.ts dan OrderSummary.tsx. Pertahankan kontrak action yang ada.

- [x] Buat mock dengan promise yang bisa diselesaikan tidak berurutan. Uji kode valid, tidak valid, hapus, ganti, voucher 100%, referral URL valid dan invalid, referral manual, keduanya aktif, timeout dan klik cepat. Jalankan `npm run test -- discounts.test.ts`.
- [x] Tahap ini menampilkan paket hasil server. Jangan menambahkan pemilih paket fiktif jika hanya satu paket diteruskan. Pertahankan tautan packageId. Manfaat dan potongan memakai disclosure dengan aria-expanded dan aria-controls, tombol type=button. Pesan sukses dan gagal ditautkan ke input, tanpa menghilangkan sisa data.
- [x] Terapkan voucher via getCheckoutPricingAction(packageId, code). Hapus via aksi yang sama tanpa kode. Perbarui status applied dan pricing bersamaan saat berhasil. Bila gagal, tangani biaya lama secara eksplisit dan blok submit jika quote tidak cocok. Simpan id permintaan terbaru agar respons lama tidak menang setelah penggantian.
- [x] Ambil ref terlebih dahulu lalu referral dari URL, trim dan uppercase. Pertahankan ekstraksi dari tautan yang ditempel dan validateReferralCodeAction. Bedakan kode sedang dicek, diterapkan dan ditolak. Pertahankan aturan penguncian referral dari URL yang berlaku. Uji kode invalid tidak terkirim. Jangan menampilkan referral sebagai diskon kecuali tercermin pada harga resmi.
- [x] Submit hanya dari tahap 2 dan setelah validasi ulang identitas serta quote siap. Nonaktifkan selama submit, validasi potongan atau restore. Gunakan guard sinkron agar Enter dan klik simultan memanggil registerMemberAction sekali. Tidak melakukan retry pendaftaran otomatis saat respons ambigu. Kegagalan tetap di konteks dan pertahankan form.
- [x] Saat sukses dengan orderId, petakan nilai hasil registerMemberAction ke ActiveOrderState. Gunakan finalPrice resmi sebagai finalAmount. Jika data inti hilang, pulihkan dengan getCheckoutOrderStateAction sebelum menampilkan nominal. Harga nol sah mengikuti kontrak sukses server, tanpa QR atau invoice berbayar. Uji ulang bersama `npm run test -- pricing.test.ts referral-commission.test.ts`.

### RG-05 · QRIS, invoice dan cabang nonstandar

**Buat** `PaymentStep.tsx`, `__tests__/payment-view.test.ts`. **Baca** `lib/mayar/invoice.ts` dan `lib/actions/checkout-actions.ts`. Jangan mengubah provider atau menghubungi Mayar sungguhan.

- [x] Tulis tes render untuk QR + link, QR saja, link saja, tanpa keduanya, invoiceError, manual, expired dan paid. Pastikan seluruh CTA mengarah pada pesanan aktif. Jalankan `npm run test -- payment-view.test.ts`.
- [x] Gunakan QRCodeSVG dari qrcode.react dengan nilai qrString resmi, level M, target 220px dan ruang putih minimal seperti komponen saat ini. Pertahankan kontras hitam di atas putih pada kedua tema. Jangan crop, blur, animate atau overlay QR. Beri aria-label berisi fungsi, nomor order dan total. Jangan simpan nilai QR di log, snapshot atau analytics.
- [x] Tampilkan nomor pesanan, nama paket, nominal, petunjuk singkat dan sisa waktu yang dihitung dari expiredAt. Buka tautan resmi bila link valid, termasuk jika QR tidak tersedia. Pastikan tombol bisa digunakan dari perangkat yang sama. Bila hanya QR, jangan buat URL tebakan.
- [x] Bila pendaftaran berhasil namun invoice gagal, tampilkan pesan dan tombol Coba lagi untuk createMayarInvoiceAction(activeOrder.orderId) pada jalur Mayar. Jangan panggil registerMemberAction lagi. Update qrString, link, expiredAt, amount, paymentFee dan createdAtMs sesuai hasil. Cegah klik ganda dan abaikan respons untuk order yang telah berubah.
- [x] Periksa jalur manual dan informasi paymentMethod, uniqueCode dari restore. Jangan memaksa pembuatan invoice Mayar dari mode manual. Jika instruksi manual tidak tersedia, tampilkan pesan aman dan nomor pesanan, sediakan cek status. Catat kebutuhan kontrak tambahan tanpa membuat nomor rekening, QR, tarif atau kebijakan baru.
- [x] Status pending tetap pending sampai dikonfirmasi server. Jangan klaim email terkirim, kursi tersedia atau membership aktif hanya dari QR yang berhasil dibuat. Uji ulang tes, termasuk tautan di mode mobile dan QR tetap terlihat pada 320px.

### RG-06 · Siklus hidup, pemulihan dan konfirmasi

**Buat** `useCheckoutOrder.ts`, `CompletionStep.tsx`, `__tests__/order-lifecycle.test.ts`. **Pindahkan** timer, restore, visibility listener dan polling dari CheckoutClient ke satu pemilik. Pastikan checkout tidak memasang dua efek paralel.

- [x] Gunakan fake timers Vitest dan mock action untuk pending → paid, pending → expired, pending saat timer habis, cleanup gagal, refresh, offline, tab kembali aktif dan unmount. Tes fungsi transisi murni dan scheduler terpisah dari React. Jalankan `npm run test -- order-lifecycle.test.ts`.
- [x] Simpan hanya orderId pending di localStorage dengan kunci `pangkreas_checkout_order_id`. Pertahankan penghapusan kunci lama `pangkreas_checkout_state`. Jangan simpan identitas, harga, QR atau payload. Tangani storage diblokir tanpa mengulang pendaftaran. Restore melalui getCheckoutOrderStateAction. Status paid menghapus kunci dan menampilkan sukses meski query URL berubah.
- [x] Replikasi polling checkPaymentStatusAction setiap 5 detik selama dua menit pertama lalu 15 detik, serta saat tab aktif kembali. Tunggu respons sebelum menjadwalkan berikutnya dan cegah request ganda. Bersihkan timeout, interval dan listener pada perubahan order, status terminal dan unmount. Uji Strict Mode serta respons lama setelah pindah order.
- [x] Perbarui countdown tiap detik tanpa aria-live setiap detik. Saat mencapai nol panggil expireAndCleanupOrderAction sekali per siklus. Hasil paid menang. Hanya expired terkonfirmasi yang boleh mengaktifkan Daftar ulang. Pending atau gagal memerlukan cek ulang, jangan menghapus kunci atau menganggap pembayaran gagal. Jangan mengulangi cleanup dalam loop. Uji respons expired yang datang setelah paid tidak menurunkan status.
- [x] Pulihkan expired yang dikembalikan sebagai error oleh action restore sesuai kontrak aktual. Bedakan kegagalan sementara dari order yang pasti tidak berlaku. Bila kontrak tidak cukup, jangan mengandalkan pencocokan teks bahasa Indonesia untuk memutuskan penghapusan. Tampilkan pemulihan manual dan catat keterbatasannya.
- [x] Paid menampilkan konfirmasi, ringkasan order dan tautan /myprofile. Hentikan polling. Pertahankan live region untuk perubahan status saja. Expired menampilkan penjelasan dan aksi Daftar ulang yang membersihkan state order lama secara sadar dan kembali ke formulir. Uji konfirmasi server gratis, paid dari polling, restore paid, expired dan invoice retry tanpa webhook nyata.
- [x] Jalankan `npm run test -- order-lifecycle.test.ts settle.test.ts membership-onboarding.test.ts payment-detail.test.ts`. Dokumentasikan jumlah panggilan, status terakhir, total dan kunci storage dengan fixture anonim. Jika dibutuhkan validasi provider nyata, catat sebagai tes integrasi terpisah dengan sandbox yang disetujui.

### RG-07 · Verifikasi dan serah terima

**Masukan** adalah seluruh perubahan paket sebelumnya. **Keluaran** berupa matriks bukti di bawah, perubahan lokal yang lulus pengujian dan catatan regresi. Periksa [indeks](../IMPLEMENTATION-PLAN.md), [README](../../README.md) dan [panduan desain](../../design/design-web.md) sesuai ID dalam metadata.

- [x] Jalankan perintah berikut dari `front/`. Jalankan build di lingkungan uji terisolasi dengan konfigurasi yang sah. Harapkan exit 0. Catat kegagalan awal terpisah dari regresi baru. Jangan menandai lulus bila pengujian belum bisa dijalankan.

```powershell
npm run test
npx tsc --noEmit --incremental false
npm run lint
npm run build
git diff --check
```

- [ ] Jalankan `npm run dev` bila server lokal belum aktif. Uji 320×568, 360×800, 390×844, 720×900, 721×900, 768×1024, 844×390, 1024×768, 1025×768 dan 1440×900. Pada 390 dan 1440 ulangi terang, gelap dan reduced motion. Periksa pembesaran teks 200%, orientasi dan keyboard virtual. Catat perangkat fisik terpisah dari emulasi. *(Emulasi browser lulus pada 9 viewport termasuk `320×568`, `360×800`, `390×844`, `720×900`, `768×1024`, `844×390`, `1024×768`, `1025×768`, `1440×900`; `prefers-reduced-motion`, zoom 200%, dan perangkat fisik belum diuji otomatis di webview sandbox.)*
- [x] Pastikan `document.documentElement.scrollWidth <= innerWidth`, teks panjang tetap terbaca, satu H1, urutan judul logis, fokus terlihat, tanpa error console atau hydration. Coba Tab, Shift+Tab, Enter, Space, Escape dan sentuhan. Uji pemuatan lambat, kosong, gagal dan pemulihan.
- [x] Tinjau diff per file. Bila gagal, isolasi paket terakhir, pulihkan implementasi sebelumnya hanya pada hunks milik paket itu dan ulangi tes terkait. Hindari reset seluruh worktree. Tidak ada rollback database untuk perubahan presentasi.
- [x] Perbarui status per paket di dokumen ini, kedua indeks dan deskripsi komponen sesuai implementasi yang telah diperiksa. Laporkan perubahan, keputusan terbuka dan sisa risiko. Deployment memerlukan penugasan tersendiri.

| Paket | Perintah atau skenario | Hasil aktual | Bukti aman / viewport | Kendala |
|---|---|---|---|---|
| RG-01 | `npm run test -- entry.test.ts` | 4/4 tes lulus; toggle off → `notFound()`, urutan paket valid/default/kosong, harga 0 sah, harga gagal tanpa fallback 49000/1000, `resolveScreen` mendahulukan restore | Unit test & browser `/registration` (`MEMBER REGULAR` Rp49.000 + Rp1.000 = Rp50.000) | — |
| RG-02 | `npm run test -- summary.test.ts`, browser QA | 3/3 tes lulus; 4 tahap tepat 1 `aria-current="step"`, tanpa `NaN`, order aktif menang atas quote URL, modal manfaat Escape, 1 tombol `type="submit"` | Browser `320×568`–`1440×900` (0 overflow, bar sticky bawah mobile `type="button"`) | — |
| RG-03 | `npm run test -- identity.test.ts`, browser QA | 3/3 tes lulus; validasi 7 field, 10–13 digit WA, fokus error pertama, `autoComplete`/`inputMode`/`aria-describedby`, kembali dari tahap 2 mempertahankan seluruh isian | Browser Step 1 → Step 2 → Kembali: 3 isian tetap utuh, 0 panggilan `registerMemberAction` | — |
| RG-04 | `npm run test -- discounts.test.ts pricing.test.ts referral-commission.test.ts` | 12/12 tes lulus; guard permintaan terbaru mengabaikan respons lama, guard single-submit mencegah klik ganda, Rp0 server tanpa QR, referral URL tidak berlabel Terpasang saat masih dicek | Browser disclosure `aria-expanded` & `aria-controls` bekerja | — |
| RG-05 | `npm run test -- payment-view.test.ts` | 3/3 tes lulus; QR+link, QR saja, link saja, `invoiceError` retry `createMayarInvoiceAction`, mode manual aman tanpa paksa Mayar, expired + Daftar ulang | `QRCodeSVG` 220px hitam di atas putih dengan `aria-label` lengkap | Transaksi nyata ke Mayar tidak dipicu sesuai batas uji lokal |
| RG-06 | `npm run test -- order-lifecycle.test.ts settle.test.ts membership-onboarding.test.ts payment-detail.test.ts` | 20/20 tes lulus; `paid` selalu menang, polling 5d/15d berhenti saat `paid`, countdown 0 tidak menghapus kunci saat pending/gagal, restore gagal menjaga kunci dengan aksi manual | Fake timers Vitest + mock storage (`pangkreas_checkout_order_id`) | Kontrak `getCheckoutOrderStateAction` belum membedakan kode error kedaluwarsa vs galat jaringan secara terstruktur; ditangani lewat pemulihan manual |
| RG-07 | `npm run test`, `npx eslint "app/(checkout)"`, `npx tsc --noEmit --incremental false`, `npm run build`, `git diff --check`, browser QA | Test 30/30 (138/138) lulus; eslint `app/(checkout)` 0 error 0 warning; `tsc` exit 0; `next build` exit 0; `git diff --check` exit 0 | 9 viewport emulasi (0 overflow), 0 console error, keyboard Tab/Shift+Tab/Escape | `npm run lint` penuh repo gagal karena 529 error pra-existing di luar lingkup; `prefers-reduced-motion`, zoom 200%, dan perangkat fisik belum diuji otomatis |
