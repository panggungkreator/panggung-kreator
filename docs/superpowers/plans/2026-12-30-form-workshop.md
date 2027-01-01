# Form Workshop Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Admin dapat menulis satu deskripsi, memilih titik di Google Maps, dan membaca harga rupiah saat mengetik.

**Architecture:** Pertahankan WorkshopForm dan kontrak penyimpanan acara yang sudah dipakai halaman publik. Pisahkan pemilih titik yang memuat Google Maps saat diperlukan. Rencana tiket dapat dikerjakan terpisah.

**Tech Stack:** Next.js App Router, React 19, TypeScript, Tiptap 3, Google Maps JavaScript API, Supabase, Vitest.

**Spec:** [Kebutuhan 30 Desember](#kebutuhan-30-desember) dan [alur AC-01](../../plan/2026-12-23/2026-12-23-02-workshop-online-class.md).

## Global Constraints

- Pertahankan draf, edit, publikasi, jadwal WIB, nomor bantuan, serta shortcut blok. Uji dengan data lokal.
- Jalankan perintah dari `front/`. Semua jalur pada bagian tugas relatif ke sana. Periksa diff awal dan stage hanya perubahan tugas. Ada perubahan lokal dari iterasi sebelumnya.
- Ikuti AGENTS.md. Poster tetap memakai draf lokal, unggah setelah validasi lewat `saveWithWorkshopImages`, dengan pembersihan file sesuai hasil simpan.

## Review Focus

1. Menyisipkan angka di tengah nominal mempertahankan posisi kursor.
2. Contoh Rp10 miliar tetap terbaca dan mendapat pesan batas penyimpanan.
3. Koordinat nol sah. Mengganti venue tidak boleh membawa pin lama ke lokasi baru tanpa konfirmasi.
4. Peta gagal dimuat saat kunci atau jaringan bermasalah. Admin tetap dapat memasukkan koordinat.
5. Workshop lama dengan dua teks berbeda mempertahankan isi dan format setelah diedit.

---

## Kebutuhan 30 Desember

1. Harga pada gambar pertama harus langsung berubah dari `10000000000` menjadi `10.000.000.000` di sebelah prefiks Rp, termasuk ketika fokus.
2. Gambar kedua menunjukkan dua kolom manual. Admin ingin memilih titik Google Maps dari form. Usulan utama berupa peta yang bisa diklik dan satu input tempel koordinat.
3. Tampilkan satu editor **Deskripsi Workshop** untuk ringkasan dan uraian.
4. [Pratinjau Tiket dan Poster, QR serta email](2026-12-30-tiket-workshop.md) mengikuti gambar ketiga dan keempat.
5. Kurangi isian rutin. Pertahankan kontrol yang dibutuhkan untuk terbit, akses peserta, harga dan kuota.

## Peta berkas

- `app/(admin)/admin/workshop/WorkshopForm.tsx` mengatur input, validasi sebelum unggah, dan susunan form buat/edit.
- `lib/events/workshop-details.ts` dan `lib/events/__tests__/workshop-details.test.ts` menampung transformasi murni dan pengujiannya.
- `lib/actions/event-actions.ts`, `lib/actions/event-order-actions.ts` dan `lib/events/catalog.ts` menjaga batas nilai saat tulis, checkout, dan publikasi.
- `app/(admin)/admin/workshop/WorkshopMapPicker.tsx` baru menangani peta. `app/(community)/acara/[slug]/page.tsx` menampilkan deskripsi satu kali.

### Task 1: Format rupiah saat mengetik

**Files:** Ubah WorkshopForm, workshop-details, kedua action, catalog dan tes workshop-details di peta berkas.

**Interfaces:** Gunakan `calculateDynamicFee` dari `lib/payments/fee-config.ts`. Ekspor `formatTicketInput(raw: string, caret: number): { display: string; caret: number; price: number }` dan `ticketAmountFits(price: number, fee: number): boolean` dari workshop-details.

- [x] **1. Tambah pengujian berikut** dengan impor dari `../workshop-details`.

```ts
it("formats while typing and anchors the caret to digits", () => {
  expect(formatTicketInput("10000000000", 11)).toEqual({ display: "10.000.000.000", caret: 14, price: 10000000000 });
  expect(formatTicketInput("192.345", 2)).toMatchObject({ display: "192.345", caret: 2 });
  expect(formatTicketInput("Rp 75.000", 9).price).toBe(75000);
  expect(formatTicketInput("", 0)).toEqual({ display: "", caret: 0, price: 0 });
  expect(ticketAmountFits(10000000000, 0)).toBe(false);
  expect(ticketAmountFits(2147483647, 1)).toBe(false);
  expect(ticketAmountFits(2147483647, 0)).toBe(true);
});
```

- [x] **2. Jalankan** `npm test -- lib/events/__tests__/workshop-details.test.ts`. Harapkan gagal karena kedua ekspor baru belum ada.
- [x] **3. Implementasikan format.** Hapus `focusedPrice` yang memaksa `String(ticket.price)` saat fokus. Format bilangan bulat dengan locale id-ID, hitung jumlah digit di kiri kursor, kembalikan seleksi setelah React merender. Tangani Backspace/Delete di batas titik sehingga digit terdekat terhapus. Pertahankan Rp sebagai addon. Tolak nilai negatif, pecahan dan angka tidak aman dengan pesan. Kosong atau nol tetap gratis.
- [x] **4. Validasi batas.** Kolom price, fee_amount dan total_amount memakai PostgreSQL integer. Validasi bilangan bulat nonnegatif dan total maksimal 2.147.483.647 sebelum unggah, sebelum create/update menulis induk acara, saat validasi terbit dan sebelum reserve_event_order dengan biaya aktual. Tampilkan pesan pada tiket terkait tanpa memotong nilai. Perubahan tipe uang dan batas penyedia pembayaran memerlukan keputusan terpisah bila nominal tersebut memang akan dijual.
- [x] **5. Verifikasi.** Ulangi perintah langkah 2 dan `npm test -- lib/events/__tests__/catalog.test.ts lib/payments/__tests__/fee-config.test.ts` sampai PASS. Di form ketik 1000, sisipkan digit, hapus di samping titik, tempel nilai contoh, lalu kosongkan. Periksa posisi kursor, estimasi biaya dan validasi sebelum simpan.
- [x] **6. Commit** bagian yang diperiksa dengan `git commit -m "Format harga workshop saat diketik dan validasi total rupiah"`.

### Task 2: Pilih titik Google Maps

**Files:** Buat WorkshopMapPicker, ubah WorkshopForm, workshop-details, tes workshop-details dan event-actions. Tambahkan `@types/google.maps` sebagai dev dependency di `package.json` dan `package-lock.json` bila tipe belum tersedia.

**Interfaces:** Konsumsi `WorkshopCoordinates`, `googleMapsUrl` dan `options.workshop.coordinates`. Ekspor `parseMapPoint(raw: string): WorkshopCoordinates | null` dan `WorkshopMapPicker({ value, onChange }: { value: WorkshopCoordinates | null; onChange: (point: WorkshopCoordinates | null) => void }): React.ReactElement`.

- [x] **1. Tambah tes** di workshop-details.test.ts.

```ts
it("accepts a pasted Google Maps point and rejects incomplete coordinates", () => {
  expect(parseMapPoint("-6.9175, 107.6191")).toEqual({ latitude: -6.9175, longitude: 107.6191 });
  expect(parseMapPoint("0, 0")).toEqual({ latitude: 0, longitude: 0 });
  for (const raw of ["", ", 107", "91, 1", "0, -181", "1,2,3"]) expect(parseMapPoint(raw)).toBeNull();
});
```

- [x] **2. Jalankan** `npm test -- lib/events/__tests__/workshop-details.test.ts`. Harapkan gagal pada parseMapPoint.
- [x] **3. Buat pemilih titik.** Saat toggle aktif di Tatap Muka, tampilkan input “Titik Google Maps” dan tombol “Cari lokasi di peta” memakai nama/alamat venue. Muat Maps JavaScript API sekali lewat next/script dan NEXT_PUBLIC_GOOGLE_MAPS_API_KEY. Gunakan Geocoder untuk memusatkan pencarian, klik peta untuk menetapkan titik, Circle kecil untuk menandainya. Pusat awal dari titik tersimpan, hasil pencarian atau Bandung. Hanya pilihan eksplisit yang disimpan. Bersihkan listener saat unmount dan abaikan hasil pencarian usang.
- [x] **4. Hubungkan nilai.** Satu input dapat menerima pasangan desimal dari Google Maps, menyelaraskan penanda serta tautan “Buka di Google Maps”. Saat SDK gagal, pertahankan input, tautan pencarian eksternal dan pesan pemulihan. Saat venue berubah, minta pilih ulang atau konfirmasi titik sebelumnya. Tolak titik kosong/invalid saat aktif. Server validasi rentang, simpan null saat dinonaktifkan atau online.
- [ ] **5. Verifikasi.** Ulangi langkah 2 sampai PASS. Uji klik, tempel, ganti venue, simpan dan buka ulang, mode online, blokir permintaan SDK serta navigasi keyboard. Pastikan titik sama pada halaman publik. Verifikasi izin domain, Maps JavaScript API dan Geocoding API dengan kunci lingkungan uji.
  - Hasil lokal: Tes parser, klik dan geocoding dengan SDK tiruan, koordinat nol, konfirmasi venue, moda online, dan fallback browser lulus. Izin domain serta kedua API Google menunggu kunci lingkungan uji.
- [x] **6. Commit** dengan `git commit -m "Pilih titik Google Maps dari form workshop"`.

### Task 3: Satu deskripsi dan isian bertahap

**Files:** Ubah WorkshopForm, workshop-details, tes workshop-details, `app/(admin)/admin/acara/RegistrationSettingsFields.tsx` dan halaman publik pada peta berkas. Gunakan kembali `app/(admin)/admin/workshop/WorkshopTextEditor.tsx`.

**Interfaces:** Ekspor `mergeWorkshopText(summary: string, detail: string, formats?: WorkshopDetails): { text: string; html: string | null }`. Gunakan `safeWorkshopHtml` dan `buildRegistrationPayload` dari `app/(admin)/admin/acara/RegistrationSettingsFields.tsx` untuk kontrak lama.

- [x] **1. Tambah tes** di workshop-details.test.ts.

```ts
it("combines legacy text once and retains rich blocks", () => {
  expect(mergeWorkshopText("A", "A").text).toBe("A");
  expect(mergeWorkshopText("", "B").text).toBe("B");
  const result = mergeWorkshopText("A", "B", { descriptionHtml: "<p><strong>B</strong></p>" });
  expect(result.text).toBe("A\n\nB");
  expect(result.html).toContain("<strong>B</strong>");
  expect(mergeWorkshopText("<img>", "B", { descriptionHtml: "<p>B</p>" }).html).toContain("&lt;img&gt;");
});
```

- [x] **2. Jalankan** `npm test -- lib/events/__tests__/workshop-details.test.ts`. Harapkan gagal pada mergeWorkshopText.
- [x] **3. Satukan editor.** Muat sumber lama sesuai urutan ringkasan lalu uraian unik. Escape teks polos saat dicampur HTML. Gunakan events.description sebagai cadangan ketika keduanya kosong. Jika editor belum diubah pada edit, pertahankan kolom lama. Untuk input baru atau yang diubah, simpan teks utuh di full_description, format di descriptionHtml, dan cuplikan otomatis maksimal 160 karakter di summary serta events.description. Kosongkan summaryHtml lama dan tandai `WorkshopDetails.singleDescription?: boolean`. Saat buka ulang, gunakan full_description langsung bila bertanda. Jika mengedit salah satu teks lewat RegistrationSettingsFields, hapus penanda itu agar kedua kolom lama kembali terbaca. Tampilkan uraian sekali di halaman detail dan gunakan cuplikan untuk katalog serta metadata.
- [x] **4. Kurasi form.** Urutan utama berupa judul, jenis dan moda, deskripsi, jadwal, tempat/platform, harga serta kuota. Tampilkan satu tiket Umum dengan satu kuota yang mengisi kapasitas saat membuat draf. Tampilkan kapasitas terpisah jika banyak kategori atau nilai lama berbeda. Buka nama, syarat peserta dan biaya khusus lewat “Atur tiket” serta otomatis untuk data nonstandar. Ringkas pembicara, manfaat, periode, membership, fitur operasional dan petunjuk lokasi dalam bagian yang bisa dibuka. Pertahankan nilai saat ditutup.
- [x] **5. Pisahkan syarat terbit dari opsi.** Tampilkan poster dan teks alternatif yang bisa diedit, kontak bantuan, refund serta akses privat untuk online di “Sebelum terbit”. Isi alt awal dari judul bila kosong. Buka bagian yang belum lengkap saat validasi dan fokuskan kolom terkait. Draf boleh belum lengkap. Pertahankan seluruh validasi publikasi dan slug otomatis.
- [ ] **6. Verifikasi.** Ulangi langkah 2 sampai PASS, lalu `npm test` dan `npx tsc --noEmit` harus keluar 0. Uji buat/edit pada 360 px dan desktop, data lama dua teks, simpan dua kali, draf satu tiket dan banyak kategori. Pastikan isi tidak bertambah ganda, kapasitas lama terjaga dan semua syarat terbit dapat dilengkapi.
  - Hasil lokal: Suite 188 tes, TypeScript, dan tampilan 360/1280 px lulus. Tampilan teks lama dan kapasitas 30 dengan kuota 20 diperiksa. Simpan dan buka ulang pada Supabase nyata masih perlu diuji.
- [x] **7. Commit** dengan `git commit -m "Ringkas form workshop menjadi satu deskripsi dan pengaturan bertahap"`.
