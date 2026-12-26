# Implementation plan folder dokumentasi Google Drive untuk acara

Admin bisa membuka folder dokumentasi dari daftar `/admin/acara` dan langsung mengunggah file di Drive. Saat acara dibuat, aplikasi menyiapkan folder `[YYYY-MM-DD] Nama Event` dan mencatat tautannya pada data yang terhubung ke acara.

**Status:** Siap ditinjau founder. Implementasi, otorisasi Google, dan perubahan production menunggu persetujuan sesuai bagian rilis.

Folder induk dokumentasi berada di **Drive Saya** milik akun Google Panggung Kreator. Usulan untuk disetujui adalah membuat satu folder induk baru **Dokumentasi Acara** saat konfigurasi. Ini memungkinkan penggunaan izin `drive.file` tanpa Google Picker.

## Audit alur saat ini

- Pembuatan acara sudah sekaligus membuat draf album galeri, dengan `album_link` kosong. Admin perlu membuat atau mencari folder di Drive, menyalin tautannya, lalu mengisi dan menyimpan tautan di modal Galeri. Kalau tautan sudah tersimpan, admin perlu membuka modal itu untuk mengaksesnya dari daftar acara. [Pembuatan acara](../../../front/lib/actions/event-actions.ts#L173) · [Aksi Galeri di daftar acara](../../../front/app/(admin)/admin/acara/AcaraListClient.tsx#L557) · [Form tautan di modal](../../../front/components/admin/EventGalleryModal.tsx#L478)
- Album publik memakai `album_link` sebagai tujuan klik. Baris `events` yang terbit juga bisa dibaca publik menurut kebijakan di migrasi repo. Tautan folder kerja perlu disimpan pada data terkait acara yang dibatasi untuk admin berwenang. [Galeri publik](../../../front/components/galeri/GaleriFilterSection.tsx#L131) · [Kebijakan baca acara](../../../front/supabase/migrations/20260705002746_remote_schema.sql#L1254)
- Pembuatan acara berjalan di callback sinkronisasi yang dapat dipanggil untuk dua database. Pemanggilan Drive di dalam callback itu bisa membuat dua folder untuk satu acara. Jalur muat ulang daftar di klien juga perlu membawa data shortcut agar tautan tetap tersedia setelah daftar diperbarui. [Sinkronisasi database](../../../front/lib/supabase/dual-sync.ts#L31) · [Muat ulang daftar](../../../front/app/(admin)/admin/acara/AcaraListClient.tsx#L142)
- ID acara dan album dibuat oleh masing-masing database. Saat sinkronisasi aktif, pasangan salinan perlu dikenali lewat ID bersama untuk acara baru atau pemetaan eksplisit. Galeri juga memiliki kebijakan baca yang luas untuk akun yang sudah login dan menampilkan tautan album terbit di riwayat kehadiran. Status draf saja tidak membatasi akses folder kerja. [Insert acara](../../../front/lib/actions/event-actions.ts#L173) · [Kebijakan album](../../../front/supabase/migrations/20260705002746_remote_schema.sql#L1212) · [Riwayat kehadiran](../../../front/app/myprofile/components/AttendanceHistory.tsx#L69)

Audit berdasarkan kode dan migrasi di repo. Akses ke folder induk Drive, hak unggah akun admin, dan perilaku deployment belum diverifikasi.

## Perilaku yang akan dirilis

| Skenario | Hasil di `/admin/acara` |
| --- | --- |
| Acara baru, draf maupun terbit | Folder seperti `[2026-12-20] Open Mic Panggung Kreator` dibuat memakai tanggal acara. Saat siap, tombol **Buka Folder Drive** membuka folder di tab baru. |
| Drive lambat, izin dicabut, atau hasil belum tercatat | Acara tetap tersimpan. Admin melihat status folder dan dapat memilih **Coba lagi**. Percobaan ulang memakai identitas folder yang sama. |
| Acara lama | Gunakan shortcut jika album yang terhubung lewat `event_id` sudah punya URL folder Drive yang valid. Tanpa tautan, admin tetap dapat memakai alur Galeri. Rilis ini tidak membuat folder massal. |
| Acara diedit atau dihapus | Edit judul atau tanggal tidak mengganti nama maupun URL folder yang sudah dibuat. Penghapusan acara menghapus catatan keterkaitan, dan folder beserta file tetap berada di Drive. |
| Album diterbitkan | Galeri publik tetap membuka tautan album yang dipilih admin. Shortcut folder kerja tersimpan privat dan izin unggah tetap dikelola di Drive. |

## 1. Siapkan Google Cloud dan folder induk

- [ ] Pemilik akun mengaktifkan **Google Drive API**, menyiapkan OAuth consent screen dan OAuth client **Web application**, lalu mendaftarkan redirect URI yang tepat untuk alat penyiapan sekali pakai. Lakukan consent dari akun Panggung Kreator dengan `access_type=offline` dan scope `https://www.googleapis.com/auth/drive.file`. Gunakan OAuth `state` dan pertukarkan kode di server. Pastikan status consent sesuai untuk penggunaan rutin. Refresh token eksternal dalam status **Testing** untuk scope Drive dapat berakhir setelah tujuh hari.
- [ ] Buat folder induk baru lewat Drive API dengan identitas OAuth yang sama. Simpan ID-nya, bagikan folder induk hanya kepada admin yang perlu mengunggah, lalu verifikasi akses dengan akun admin terpisah. Siapkan folder dan konfigurasi OAuth terpisah untuk staging. Untuk jalur ini aplikasi memakai OAuth tanpa API key.
- [ ] Siapkan variabel server `GOOGLE_DRIVE_CLIENT_ID`, `GOOGLE_DRIVE_CLIENT_SECRET`, `GOOGLE_DRIVE_REFRESH_TOKEN`, `GOOGLE_DRIVE_PARENT_FOLDER_ID`, `EVENT_DRIVE_ENABLED`, dan `EVENT_DRIVE_PRIMARY_SUPABASE_REF`. Catat nama variabel dan prosedur penyambungan ulang di runbook. Masukkan nilai rahasia langsung ke pengelola secret deployment.

[OAuth untuk aplikasi server](https://developers.google.com/identity/protocols/oauth2/web-server) · [Cakupan izin Drive API](https://developers.google.com/workspace/drive/api/guides/api-specific-auth)

## 2. Tambahkan penyimpanan privat dan sesuaikan pembuatan acara

- [ ] Tambahkan migrasi aditif di `front/supabase/migrations/`. Buat tabel `event_documentation` dengan `event_id` sebagai primary key dan foreign key ke `events(id) ON DELETE CASCADE`, `drive_folder_id` unik dan dapat kosong, `drive_folder_url`, `status` (`pending`, `ready`, `failed`), `last_error_code`, serta timestamp. Aktifkan RLS dan batasi akses tabel serta fungsi penulisan ke server. Cabut grant `anon`, `authenticated`, dan `PUBLIC` yang tidak diperlukan. Simpan kode kegagalan saja.
- [ ] Di `createEventAction`, buat UUID acara sekali per pengiriman yang diterima. Pakai UUID yang sama pada salinan baru yang dibuat lewat `syncDualOperation`. Saat fitur aktif, pakai operasi database server yang membuat acara dan catatan folder `pending` dalam satu transaksi per database. Pertahankan pembuatan draf album dan kontrak sukses form. Saat fitur mati, pembuatan acara tetap tersedia meski migrasi belum diterapkan.
- [ ] Petakan Supabase yang digunakan deployment sebelum migrasi. `getDevClient()` memakai URL runtime dan namanya tidak menentukan target sebenarnya. Tetapkan hanya satu database utama per deployment untuk mencadangkan dan membuat folder. Jika target sinkronisasi berbeda dan baris acara berhasil tersalin, salin status dan ID folder setelah hasil utama tersimpan. Jika salinan gagal, catat kegagalannya dan sinkronkan ulang dari data utama dengan UUID yang sama. Hindari panggilan ganda ketika konfigurasi menunjuk proyek yang sama. Biarkan ID acara dan album historis sebagaimana adanya.

[Pembuatan acara](../../../front/lib/actions/event-actions.ts#L104) · [Sinkronisasi database](../../../front/lib/supabase/dual-sync.ts#L38) · [Client server](../../../front/lib/supabase/service-role.ts)

## 3. Integrasikan Drive API dan percobaan ulang

- [ ] Tambahkan `front/lib/google-drive/event-folders.ts` sebagai modul khusus server. Pakai `fetch` untuk pertukaran refresh token dan Drive API v3. Batasi waktu panggilan eksternal. Ambil judul dan tanggal dari database, lalu bentuk nama `[YYYY-MM-DD] Nama Event`. Gunakan hanya folder induk dari konfigurasi server dan tetapkan MIME type `application/vnd.google-apps.folder`.
- [ ] Jalankan satu percobaan otomatis setelah acara tersimpan dan setelah callback dual sync selesai. Panggil `files.generateIds`, lalu cadangkan ID secara atomik hanya jika `drive_folder_id` masih kosong. Permintaan bersamaan harus membaca dan memakai ID yang menang. Setelah ID tersimpan, panggil `files.create` dengan ID itu. Jika respons hilang atau API mengembalikan `409`, ambil metadata folder berdasarkan ID dan verifikasi tipe, folder induk, serta status sampah sebelum menandai `ready`. Jangan mencari folder berdasarkan nama. Folder dengan nama sama dapat dimiliki acara yang berbeda.
- [ ] Tambahkan `retryEventDocumentationAction(eventId)` di modul aksi acara. Validasi UUID, sesi, `acara.edit`, dan keberadaan catatan untuk acara sebelum akses service role. Gunakan alur yang sama dan kembalikan status `ready` jika folder sudah tercatat. Lindungi status `ready` agar percobaan lambat tidak menimpanya dengan `failed`. Jika konfigurasi OAuth salah atau izin dicabut, tampilkan pesan singkat untuk admin dan catat jenis kegagalan tanpa token atau isi respons Google.

[Pembuatan folder Drive](https://developers.google.com/workspace/drive/api/guides/folder) · [ID Drive yang dicadangkan dan percobaan ulang](https://developers.google.com/workspace/drive/api/guides/create-file#use_a_pre-generated_id_to_upload_files)

## 4. Tambahkan shortcut dan status di daftar acara

- [ ] Di `front/app/(admin)/admin/acara/page.tsx`, ambil metadata dokumentasi secara batch di server setelah cek `acara.view`. Kirim status dan URL yang diperlukan ke klien. Pakai sumber yang sama saat daftar diperbarui, termasuk setelah aksi retry. Untuk acara lama, validasi `https://drive.google.com/drive/folders/...` dari album yang terhubung lewat `event_id` sebelum menampilkan shortcut.
- [ ] Di `AcaraListClient.tsx`, tambahkan **Buka Folder Drive** pada baris desktop dan kartu mobile. Gunakan tab baru dengan `rel="noopener noreferrer"`. Tampilkan **Menyiapkan folder** saat `pending`. Tampilkan **Coba lagi** untuk admin berizin jika status `failed` atau `pending` melewati batas waktu percobaan server. Dengan begitu, proses yang terhenti sebelum mencatat hasil dapat dipulihkan dari daftar. Pertahankan aksi Galeri untuk sampul dan publikasi.
- [ ] Di `create/AcaraCreateForm.tsx`, bedakan **Acara berhasil dibuat** dari status folder yang masih diproses atau gagal. Arahkan admin kembali ke daftar acara seperti alur saat ini. Periksa desktop dan viewport 360 px.

[Server page daftar acara](../../../front/app/(admin)/admin/acara/page.tsx) · [Daftar dan kartu acara](../../../front/app/(admin)/admin/acara/AcaraListClient.tsx) · [Form pembuatan acara](../../../front/app/(admin)/admin/acara/create/AcaraCreateForm.tsx)

## 5. Verifikasi, rilis, dan pemulihan

- [ ] **Tes lokal.** Dari `front/`, jalankan `npm run lint`, `npm run test`, dan `npm run build`. Tambahkan tes terfokus untuk retry setelah timeout dan `409`, dua permintaan yang memakai ID yang sama, status `ready` yang bertahan, dan pengguna tanpa izin. Gunakan respons Drive tiruan.
- [ ] **Uji staging.** Buat acara draf dan terbit, termasuk dua acara dengan judul serta tanggal sama. Periksa nama, folder induk, shortcut setelah muat ulang, dan unggah satu file dengan akun admin. Uji kredensial tidak aktif, respons hilang setelah folder tercipta, kegagalan simpan URL, percobaan bersamaan, serta sinkronisasi ulang apabila salinan gagal. Uji akun tanpa `acara.view`, admin tanpa `acara.edit`, serta akses langsung ke tabel oleh `anon` dan `authenticated`.
- [ ] **Uji regresi.** Pastikan acara masih dapat dibuat saat fitur mati, pintasan acara lama tetap menggunakan folder yang benar, dan publikasi album tetap independen. Arsip di Drive harus tetap ada setelah acara uji dihapus. Perbarui `docs/engineering/ARCHITECTURE.md` dan `docs/testing/TESTING-GUIDE.md` sesuai perubahan.
- [ ] **Rilis.** Setelah persetujuan implementasi, kerjakan kode dan staging. Terapkan migrasi production hanya setelah target dikonfirmasi dan ada izin production eksplisit. Deploy dengan fitur mati, masukkan konfigurasi production, lalu aktifkan fitur pada runtime yang ditunjuk setelah daftar verifikasi staging lulus. Cek satu acara production yang disepakati dan akses unggahnya.
- [ ] **Pemulihan.** Jika rilis bermasalah, matikan `EVENT_DRIVE_ENABLED` untuk menghentikan pembuatan dan retry. Pertahankan catatan dan folder yang sudah siap. Setelah konfigurasi pulih, admin bisa melanjutkan dari ID yang tersimpan. Jika token dicabut, ulangi consent akun dan perbarui refresh token melalui pengelola secret.

## Persetujuan founder

Setujui pembuatan folder induk baru di akun Panggung Kreator, penyiapan akses OAuth oleh pengelola akun, serta implementasi dan verifikasi staging. Aktivasi production menyusul setelah staging lulus dan target migrasi serta deployment dikonfirmasi.
