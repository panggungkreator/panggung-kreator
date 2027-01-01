# Tiket Workshop Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Admin melihat pratinjau Tiket atau Poster dan peserta menerima tiket dengan QR yang bisa dipindai petugas dari email.

**Architecture:** Gunakan kode unik event_entitlements.ticket_code yang sudah diterbitkan untuk pesanan gratis dan berbayar. Satu model data mengisi tiket web dan email. Check-in memakai izin acara dan tabel event_checkins yang sudah ada.

**Tech Stack:** Next.js App Router, TypeScript, qrcode.react, Nodemailer, Supabase, Vitest. Tambahkan qrcode dan @types/qrcode untuk PNG di server.

**Spec:** [Kebutuhan 30 Desember, butir 4](2026-12-30-form-workshop.md#kebutuhan-30-desember), [AC-03 dan AC-04](../../plan/2026-12-23/2026-12-23-02-workshop-online-class.md) serta acuan visual berikut.

## Global Constraints

- Tab admin bernama **Tiket** dan **Poster**. QR di bawah menggantikan barcode. Pratinjau selalu memakai kode contoh yang ditolak server.
- Email menyimpan tiket di badan pesan dengan QR PNG tersemat. Kode teks tetap terbaca ketika gambar diblokir. Akses rapat privat tetap di halaman pesanan terproteksi.
- Semua perintah dan jalur tugas relatif ke `front/`. Gunakan stub SMTP, Mayar dan Supabase saat tes. Stage hanya perubahan tugas setelah memeriksa diff awal.
- Poster draf memakai blob lokal sesuai AGENTS.md. QR dihasilkan dalam memori tanpa unggahan, layanan QR eksternal, atau bucket baru.

## Review Focus

1. Draf tanpa poster dan judul sangat panjang tetap terbaca pada lebar 360 px.
2. Kode contoh, tiket dicabut dan acara batal tidak memberi hak masuk.
3. Email tetap berguna saat gambar diblokir dan tautan akses pesanan kedaluwarsa.
4. Webhook dan polling bersamaan atau kegagalan SMTP tidak menggandakan pemrosesan normal.
5. Pemindaian serentak, tiket beda acara dan petugas tanpa izin tidak menghasilkan kehadiran ganda atau salah acara.

---

## Acuan visual dan peta berkas

Gambar ketiga mengganti pilihan Tamu/Member dengan Tiket/Poster. Adaptasi gambar keempat menjadi kartu putih vertikal selebar maksimal 380 px, latar biru, sudut membulat, poster acara 4:3 utuh, judul, garis putus-putus dengan lekukan kiri dan kanan, jadwal WIB, lokasi/platform, peserta dan kategori tiket. Di bawah garis kedua letakkan QR hitam di atas putih, margin kosong empat modul dan kode teks. Gunakan identitas Panggung Kreator. Abaikan bingkai ponsel, nomor kursi, tombol berbagi dan ilustrasi festival pada contoh. Email menggunakan tabel dan CSS inline dengan urutan informasi yang sama.

- `components/WorkshopTicket.tsx` dan `lib/events/workshop-ticket.ts` baru untuk tampilan serta aturan tiket.
- `app/(admin)/admin/workshop/WorkshopForm.tsx` dan `app/(community)/acara/[slug]/pesanan/[id]/page.tsx` mengisi versi contoh dan versi peserta.
- `lib/events/delivery.ts`, `lib/email-templates/event-confirmation.ts`, `lib/actions/event-order-actions.ts` dan `lib/payments/event-orders.ts` menangani penerbitan email serta percobaan ulang.
- `lib/actions/event-checkin-actions.ts` dan `app/(admin)/admin/acara/[id]/EventParticipants.tsx` menjadi pintu masuk petugas. Panel ini juga dipakai detail workshop.

### Task 1: Pratinjau dan tiket pemilik pesanan

**Files:** Buat dua berkas tiket pada peta, ubah WorkshopForm dan halaman pesanan. Buat `lib/events/__tests__/workshop-ticket.test.tsx`.

**Interfaces:** Ekspor `WorkshopTicketData = { eventTitle: string; posterUrl: string | null; posterAlt: string; scheduleWib: string; locationLabel: string; participantName: string; ticketName: string; ticketCode: string }`, `isActiveTicket(order: string, registration: string, entitlement: string, event: string, code: string | null): boolean` serta `WorkshopTicket({ data, preview }: { data: WorkshopTicketData; preview: boolean }): React.ReactElement`.

- [x] **1. Tulis tes** dengan renderToStaticMarkup dan fixture data lengkap memakai kode TKT-99887766.

```tsx
it("renders a sample without exposing a valid code", () => {
  const html = renderToStaticMarkup(<WorkshopTicket preview data={{ ...data, posterUrl: null, eventTitle: "Lokakarya ".repeat(20) }} />);
  expect(html).toContain("CONTOH");
  expect(html).not.toContain("TKT-99887766");
  expect(html).toContain("<svg");
  expect(html).not.toContain('src=""');
});
it("requires a confirmed registration and a granted ticket", () => {
  for (const status of ["free", "paid"]) expect(isActiveTicket(status, "confirmed", "granted", "published", "TKT-99887766")).toBe(true);
  expect(isActiveTicket("paid", "confirmed", "revoked", "published", "TKT-99887766")).toBe(false);
  expect(isActiveTicket("paid", "confirmed", "granted", "cancelled", "TKT-99887766")).toBe(false);
  expect(isActiveTicket("paid", "confirmed", "granted", "published", "CONTOH")).toBe(false);
});
```

- [x] **2. Jalankan** `npm test -- lib/events/__tests__/workshop-ticket.test.tsx`. Harapkan gagal karena modul belum ada.
- [x] **3. Implementasikan kartu.** Validasi status free/paid, confirmed, granted, acara published/closed dan format kode TKT- diikuti delapan digit heksadesimal kapital. Gunakan QRCodeSVG ukuran 192, level M, marginSize 4. Dalam mode contoh paksa payload dan teks CONTOH serta nama “Contoh Peserta”. Gunakan formatWibSchedule untuk data lengkap dan placeholder untuk draf.
- [x] **4. Ganti previewRole** dengan `previewMode: "ticket" | "poster"`. Gunakan tombol berlabel dengan aria-pressed. Tiket menampilkan kategori pertama dan pilihan kategori bila lebih dari satu. Poster menampilkan gambar aktif utuh atau “Belum ada poster” dan aksi membuka input poster. Saat beralih, pertahankan draf, fokus dan tombol tutup modal.
- [x] **5. Pasang kartu di halaman pesanan** sesudah verifyOrderAccess dan isActiveTicket. Tambahkan poster_url dan poster_alt ke select pengaturan. Pertahankan status pembayaran, akses privat, info membership dan bantuan. Sembunyikan kode aktif saat hak dicabut atau acara batal.
- [x] **6. Verifikasi.** Ulangi langkah 2 sampai PASS. Periksa lebar 360 dan 1280 px, judul 200 karakter, draf tanpa gambar, penggantian poster lokal serta pemindaian contoh yang menghasilkan CONTOH.
- [x] **7. Commit** dengan `git commit -m "Pratinjau tiket dan poster workshop serta tampilkan QR pemilik"`.

### Task 2: Tiket di email gratis dan berbayar

**Files:** Ubah empat berkas pengiriman dan EventParticipants pada peta, `package.json`, `package-lock.json`, `lib/events/__tests__/delivery.test.ts` dan buat `lib/payments/__tests__/event-order-delivery.test.ts`.

**Interfaces:** Konsumsi WorkshopTicketData dan isActiveTicket dari tugas 1. Pertahankan `buildEventConfirmationEmail(input: EventConfirmationEmailInput): { subject: string; html: string; text: string }` dengan posterUrl, posterAlt dan qrCid opsional. Ubah `processConfirmationDelivery(orderId: string): Promise<{ sent: boolean; messageId?: string; error?: string }>` agar mengambil slug dari pengaturan acara. Ekspor `buildTicketQr(ticketCode: string): Promise<{ filename: string; cid: string; contentType: string; content: Buffer }>` di delivery.ts.

- [x] **1. Tambah tes** memakai fixture email yang sudah ada. Buat stub createServiceRoleClient dengan satu job queued dan update bersyarat, mock transporter.sendMail dan confirm_event_order.

```ts
it("embeds the QR and preserves a readable ticket", async () => {
  const qr = await buildTicketQr("TKT-99887766");
  expect(qr.content.subarray(1, 4).toString()).toBe("PNG");
  const mail = buildEventConfirmationEmail({ ...input, qrCid: qr.cid });
  expect(mail.html).toContain("cid:" + qr.cid);
  expect(mail.text).toContain("TKT-99887766");
  expect(mail.html).not.toContain("zoom.us/j/");
});
it("claims a single job during simultaneous confirmations", async () => {
  await Promise.all([checkEventPayment("ord-1", "webhook"), checkEventPayment("ord-1", "polling")]);
  expect(sendMail).toHaveBeenCalledTimes(1);
});
it("preserves the payment when SMTP fails", async () => {
  sendMail.mockRejectedValueOnce(new Error("SMTP timeout"));
  expect((await checkEventPayment("ord-1", "webhook")).status).toBe("paid");
  expect(job.status).toBe("retry");
});
```

- [x] **2. Jalankan** `npm test -- lib/events/__tests__/delivery.test.ts lib/payments/__tests__/event-order-delivery.test.ts`. Harapkan gagal pada ekspor QR dan pengiriman berbayar.
- [x] **3. Render email.** Pasang qrcode dan tipe pengembangnya. Buat PNG 384 px, level M, margin 4, dengan hanya ticket_code sebagai payload. Sertakan lewat Nodemailer attachments dengan CID unik dan nama tiket.png. Gunakan tabel tiket, escape semua teks, gunakan poster HTTPS tepercaya bila tersedia, tautan lokasi dari googleMapsUrl untuk tatap muka, serta kode cadangan di HTML dan teks. Pertahankan tautan akses terlindungi secara terpisah. Periksa hasil insert token sebelum pengiriman.
- [x] **4. Amankan pengiriman.** Setelah klaim, muat data milik order dan periksa isActiveTicket. Hapus fallback order_reference sebagai kode. Klaim job confirm:<orderId>:v1 dengan satu UPDATE bersyarat pada id, status, attempts dan waktu jatuh tempo, termasuk lease kedaluwarsa. Hanya pemilik hasil UPDATE yang boleh mengirim dan menutup percobaan itu. Pertahankan lease dua menit, retry lima menit dan max_attempts. Tangani galat penyimpanan status, termasuk kondisi SMTP menerima pesan lalu koneksi putus yang masih berisiko duplikasi.
- [x] **5. Sambungkan pemicu.** Perbarui pemanggil gratis. Panggil pengirim di checkEventPayment setelah confirmed/already_confirmed serta saat pemeriksaan ulang pesanan paid/free untuk memproses retry yang sudah jatuh tempo. Pisahkan kegagalan email dari hasil pembayaran dan membership. Di EventParticipants tampilkan “Coba lagi pengiriman tiket” untuk pesanan paid/free melalui adminRecheckEventOrderAction dengan pemeriksaan izin dan kecocokan eventId. Sampaikan hasil pengiriman dari action. Lewati job done, belum jatuh tempo, atau habis batas. Retry berjalan pada pemeriksaan berikutnya, tanpa asumsi ada worker terjadwal.
- [x] **6. Verifikasi.** Ulangi langkah 2 sampai PASS. Uji pesanan gratis, berbayar, pending, refund, dan kirim ulang setelah lima menit dengan jam tiruan. Buka pesan hasil SMTP lokal dalam mode gambar aktif dan diblokir. Pindai QR PNG dan cocokkan dengan ticket_code meskipun tautan pesanan kedaluwarsa.
- [x] **7. Commit** dengan `git commit -m "Kirim tiket QR lewat email untuk konfirmasi gratis dan berbayar"`.

### Task 3: Validasi hasil pindai petugas

**Files:** Ubah EventParticipants, event-checkin-actions dan WorkshopForm pada peta serta `app/(admin)/admin/workshop/[id]/page.tsx` untuk mengaktifkan input lewat prop opsional `allowTicketScan?: boolean` yang default-nya false. Buat `lib/actions/__tests__/event-checkin-actions.test.ts`.

**Interfaces:** Gunakan isActiveTicket dari tugas 1. Tambahkan `checkinTicketCodeAction(eventId: string, code: string): Promise<Awaited<ReturnType<typeof checkinEventParticipantAction>>>`. Pertahankan checkinEventParticipantAction untuk input manual. Gunakan satu fungsi internal untuk pencatatan dengan metode manual atau qr.

- [x] **1. Tambah tes** dengan mock izin acara, sesi petugas, tiket granted dan tabel check-in berindeks unik registration_id.

```ts
it("rejects sample, wrong event and missing permission", async () => {
  expect((await checkinTicketCodeAction("evt-1", "CONTOH")).success).toBe(false);
  expect((await checkinTicketCodeAction("evt-2", "TKT-99887766")).success).toBe(false);
  vi.mocked(checkPermission).mockResolvedValueOnce(false);
  expect((await checkinTicketCodeAction("evt-1", "TKT-99887766")).success).toBe(false);
  expect(checkins).toHaveLength(0);
});
it("records two simultaneous scans once", async () => {
  const scan = () => checkinTicketCodeAction("evt-1", "TKT-99887766");
  const results = await Promise.all([scan(), scan()]);
  expect(checkins).toHaveLength(1);
  expect(results.filter(result => result.alreadyCheckedIn)).toHaveLength(1);
});
```

- [x] **2. Jalankan** `npm test -- lib/actions/__tests__/event-checkin-actions.test.ts`. Harapkan gagal pada action baru.
- [x] **3. Implementasikan validasi server.** Verifikasi izin acara/edit dan sesi dahulu. Cocokkan kode persis ke hak ticket, order, pendaftaran dan event yang sama. Validasi ulang status saat check-in. Gunakan UNIQUE(registration_id), baca ulang waktu check-in jika terjadi konflik 23505. Kembalikan hasil “sudah hadir” pada scan ulang. Pertahankan revalidasi kedua halaman admin dan pisahkan kehadiran Open Mic.
- [x] **4. Tambahkan input “Pindai atau masukkan kode tiket”** di panel peserta workshop untuk pemindai yang mengetik kode lalu Enter. Tampilkan hasil, kosongkan dan fokuskan kembali input. Pertahankan check-in manual. Karena tiket selalu memiliki QR, hilangkan switch QR yang membingungkan dari form workshop dan pertahankan nilai lama di options. Kamera ponsel langsung di dashboard merupakan lingkup terpisah.
- [ ] **5. Verifikasi.** Ulangi langkah 2, `npm test`, `npx tsc --noEmit` dan `npm run build` sampai keluar 0. Pindai dari pesan lokal ke panel, ulangi dan uji pada acara lain. Cocokkan satu baris kehadiran dengan metode qr.
  - Hasil lokal: Tes izin, tiket lintas acara, kode contoh, pembatalan, pencabutan, dan scan serentak lulus. QR email berhasil dibaca dan mock database mencatat satu baris qr. Pemindai fisik serta koneksi ke database uji belum diverifikasi.
- [x] **6. Commit** dengan `git commit -m "Validasi kode tiket workshop saat check-in petugas"`.
