# Rencana implementasi redesign Performer dan detail Performer

> **Untuk AI pelaksana.** Gunakan superpowers:executing-plans atau superpowers:subagent-driven-development bila tersedia. Kerjakan satu paket per iterasi. Centang setiap langkah hanya setelah ada bukti. Dokumen ini mandiri, baca sumber yang ditautkan sebelum mengubah kode.

| Metadata | Keterangan |
|---|---|
| Tanggal | 27 Desember 2026 |
| Urutan | 01 dari 03 · PF-01 sampai PF-05 |
| Lingkup | /talent dan /talent/[username] · F-09 · C-15, C-16 |
| Prasyarat | Periksa akses publik anonim dan kolom yang diizinkan. Tidak menunggu perubahan admin atau proyek booking. |
| Status | Diimplementasikan lokal · 5/5 paket (kendala akses anon RLS & batas alat emulasi tercatat) |
| Navigasi | [Plan umum](../IMPLEMENTATION-PLAN.md) · Awal seri · Selanjutnya [Kerja Sama](2026-12-27-02-redesign-kerja-sama.md) |

**Tujuan.** Temukan Performer berdasarkan nama, kota atau bidang, lalu nilai kecocokan lewat pengalaman dan karya publik.

**Arsitektur.** Halaman server membaca proyeksi publik yang sama untuk daftar dan detail. Interaksi klien dibatasi pada pencarian, pratinjau dan penghitung tayangan.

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

1. PF-01 · URL langsung ke akun yang tidak layak tampil tidak boleh membuka data yang disembunyikan direktori.
2. PF-02 · Kota dengan spasi, nama panggung dan kombinasi kata kunci harus menghasilkan daftar yang konsisten.
3. PF-03 · Foto rusak dan bio kosong tetap memberi identitas yang jelas tanpa mengungkap kontak pribadi.
4. PF-04 · Karya privat, media tanpa thumbnail dan tautan rusak memerlukan perilaku yang berbeda.
5. PF-04 · Modal dan penghitung tayangan tetap benar saat dibuka ulang, dinavigasi dengan keyboard atau permintaan gagal.

## Peta pengalaman

**Direktori** — header publik → H1 “Temukan Performer” → satu kolom pencarian → jumlah hasil dan reset → grid potret → footer. Prioritaskan hasil pada layar pertama. Tidak perlu foto hero umum. Pertahankan tautan lama `/talent` dan `/talent/{username}`, termasuk tautan dari portal. Gunakan kata Performer di judul, navigasi, metadata dan pesan kosong.

**Profil** — kembali ke daftar → potret 3:4 → nama panggung atau nama publik → @username, profesi dan kota → bio → kontak yang diizinkan → sosial → pengalaman → portofolio dan pencapaian. Gunakan satu struktur DOM untuk desktop dan mobile. Jadikan contoh karya sebagai bukti kemampuan. Hindari label “Pro” berdasarkan tier, jumlah pengikut, bintang dan statistik rekaan.

**Audit awal.** Kedua halaman sekarang komponen klien dengan `select("*, interests:member_interests(*)")`. Daftar menyaring role dan username, detail hanya username. Foto kartu grayscale dan badge Pro berasal dari tier. Detail merender kontak dua kali untuk breakpoint berbeda. Baca [TA-01/02](../2026-12-23/2026-12-23-04-talent-latihan-domain.md) sebagai konteks. Aturan kelayakan baru, consent baru, approval, komisi, booking dan tab admin adalah keputusan produk terpisah. Jangan mengaktifkannya lewat redesign.

## Skenario penerimaan lintas halaman

Jalankan dengan fixture sintetis di lokal. Siapkan A dengan username `panggung-a`, kota Bandung, minat mc_host dan public_speaking. B berasal dari Bandung dengan voice_over saja. C berasal dari Cimahi dengan mc_host. Satu baris tambahan memiliki username kosong. Sisipkan satu karya privat di A dan satu pengalaman tanpa tanggal akhir.

| Aksi | Hasil yang harus terlihat |
|---|---|
| Buka /talent tanpa login | Tiga kartu, tanpa baris username kosong. Tidak ada label tier. |
| Ketik `MC Bandung` | Satu kartu A, jumlah 1, tombol reset tersedia. |
| Buka A dan kembali | Hasil masih satu, fokus dapat kembali ke kartu yang dipilih. |
| Buka gambar, tekan Escape, buka tautan proyek | Fokus kembali, satu request untuk tautan proyek, tidak ada data karya privat di respons. |
| Ketik nama yang tak cocok lalu reset | Pesan hasil kosong, kembali tiga kartu, tidak memuat ulang data sensitif. |

Contoh ekspektasi PF-02 setelah fixture siap. Samakan kontrak pencarian di kode dan tes.

```ts
const query = " MC   Bandung ";
expect(filterPerformers(items, query).map(x => x.username)).toEqual(["panggung-a"]);
expect(filterPerformers(items, "")).toHaveLength(3);
```

**Pembagian kerja.** PF-01 menjadi kontrak untuk PF-02 dan PF-03. PF-04 bergantung pada PF-03. PF-05 menguji keduanya. Jika akses data terhambat, lanjutkan tampilan dengan fixture. Catat hambatan akses tanpa menurunkan batas publikasi.

## Paket implementasi

### PF-01 · Kontrak publik dan batas data

**Baca** `lib/types/member.ts`, `lib/supabase/server.ts`, `supabase/migrations/20260721132703_add_member_profile_portfolio.sql`, kebijakan berikutnya, `proxy.ts` dan kedua page. **Buat** `lib/performers/public-profile.ts`, `lib/performers/queries.ts`, `lib/performers/__tests__/public-profile.test.ts`.

- [x] Catat respons anonim, member login dan akun pengurus memakai fixture. Pastikan akses publik tidak berubah karena sesi yang lebih berwenang. Jangan menambah bypass proxy atau memakai service role. Periksa relasi interest satu objek atau array.
- [x] Tulis tes untuk username kosong, hanya spasi, role nonmember, profil tidak terlihat, kegagalan query, sosial tidak valid dan baris berisi email pribadi. Tegaskan `expect(JSON.stringify(card)).not.toContain("private@example.test")`. Jalankan `npm run test -- public-profile.test.ts`.
- [x] Buat tipe `PerformerCard` berisi username, displayName, city, occupation, avatarUrl dan interests bertipe PrimaryInterest[]. Tambahkan `PerformerDetail` untuk bio, kontak publik yang terkonfirmasi, sosial, portfolioUrl, pengalaman dan karya terpilih. Jangan gunakan MemberProfile mentah sebagai props klien. Gunakan nama panggung trim, lalu nama yang memang publik, lalu @username. Jangan menambahkan nama legal tersembunyi sebagai indeks pencarian.
- [x] Definisikan `listPerformers()` dan `getPerformer(username: string)` di queries.ts. Keduanya memakai klien server pengguna, kriteria sama dan proyeksi eksplisit. Mulai dengan role member dan username nonkosong, lalu hormati aturan publikasi nyata yang sudah berlaku. ID internal untuk join tetap di server. Ambil hanya primary_interests dari relasi. Hilangkan tanggal lahir, alamat, referral, saldo, jawaban onboarding, kredensial dan tier dari payload.
- [x] Audit dasar publikasi email, WhatsApp, tautan sosial, pengalaman dan potret. Bedakan kontak profil publik dengan data pendaftaran. Jika izin tidak bisa dibuktikan, jangan kirim data sensitif ke klien, gunakan jalur kontak tim melalui `/kolaborasi` dan catat keputusan yang dibutuhkan. Jangan menganggap username sebagai izin membagikan semua kolom. Laporkan celah RLS terpisah, tanpa mengubah policy.
- [x] Bedakan `ok`, `missing` dan `error`. Daftar kosong sah mengembalikan array kosong. Detail tidak ditemukan memakai notFound(). Galat layanan harus bisa dicoba ulang. Periksa HTML, RSC dan Network dengan fixture lalu jalankan ulang tes. Pastikan anggota tidak berhak tak tampil juga saat URL dimasukkan langsung.

### PF-02 · Direktori yang bisa ditelusuri

**Ubah** `app/(community)/talent/page.tsx`. **Buat di folder yang sama** `DirectoryClient.tsx`, `PerformerCard.tsx`, `performer.module.css`, `loading.tsx` dan `error.tsx`. **Buat** `lib/performers/filter.ts` dan `lib/performers/__tests__/filter.test.ts`. Masukan berasal dari PF-01.

- [x] Tes `filterPerformers(items, query)`. Dengan dua fixture Bandung dan satu Cimahi, pastikan `"  BANDUNG "` menemukan dua, kota Bandung + minat mc_host hanya menyisakan yang cocok, reset mengembalikan tiga. Cakup null, minat ganda, profesi other, username dengan @, nama panggung panjang dan parameter invalid. Jalankan `npm run test -- filter.test.ts`.
- [x] Server page merender H1 dan metadata via `publicPageMetadata`. DirectoryClient mengelola kontrol dan daftar. Cari tanpa membedakan kapital pada nama publik, username, kota dan profesi. Cocokkan juga label bidang. Semua kata harus ditemukan dalam satu profil, termasuk jika tersebar di beberapa atribut.
- [x] Sinkronkan hanya `?q=...`. Abaikan parameter lama `city` dan `interest`. Gunakan URLSearchParams, buang parameter kosong, hindari riwayat per ketikan dan lompatan scroll. Back dari detail dan tombol kembali UI harus memulihkan hasil, termasuk setelah refresh. Jangan menerima URL kembali bebas.
- [x] Pusatkan satu kolom pencarian selebar maksimal 40rem. Grid empat kolom dengan gap 24px, tiga pada tablet, dua pada 360–720px dengan gap 14px, satu di bawah 360px. Pada ponsel letakkan pencarian selebar kontainer tanpa dropdown. Tampilkan jumlah dengan aria-live polite. Hindari gratifikasi animasi saat mengetik.
- [x] Satu tautan per kartu, foto 3:4 radius 14px, nama 18–22px, profesi dan kota 14px, maksimal dua minat dan jumlah sisanya. Foto asli berwarna, object-position mengikuti wajah, fallback inisial nama publik saat URL kosong atau gagal. Hover zoom maksimal 1,025 selama 200ms hanya untuk pointer presisi. Reduced motion statis.
- [x] Bedakan “Belum ada Performer yang ditampilkan”, “Tidak ada hasil yang cocok” dengan Tampilkan semua Performer, dan “Direktori belum dapat dimuat” dengan Coba lagi. Skeleton memakai rasio kartu. Ulangi tes dan cek 0, 1, 7 serta banyak data. Jika sumber memotong hasil, selesaikan paging sebelum menyatakan jumlah global.

### PF-03 · Profil dan pengalaman

**Ubah** `app/(community)/talent/[username]/page.tsx`. **Buat di folder detail** `ProfileHeader.tsx`, `ExperienceList.tsx`, `profile.module.css`, `not-found.tsx`, `loading.tsx`. **Tes** `lib/performers/__tests__/profile-render.test.ts`.

- [x] Tulis tes render untuk hanya username, sosial parsial, bio multibaris, institusi panjang, pengalaman aktif dan foto 404. Pastikan satu H1, tidak ada `undefined`, label kosong, dua blok kontak atau gambar rekaan. Jalankan `npm run test -- profile-render.test.ts`.
- [x] Gunakan params asinkron Next 16, normalisasi sekali, tangani username tidak valid dan 404 dengan tautan kembali. Buat metadata dari nama dan teks yang sudah publik. Hindari request ganda bila memakai generateMetadata. Pertahankan URL kanonis tanpa parameter daftar.
- [x] Desktop pasang portrait kiri lebar 320–440px, kolom teks kanan, gap 40–64px. Tablet dan ponsel stack bila kolom isi menyempit. Di ponsel lebar foto mengikuti kontainer, tanpa min-width 320px yang memaksa overflow. Nama 32–56px dapat membungkus. Sembunyikan label jika nilai tidak ada. Untuk email atau URL panjang gunakan overflow-wrap:anywhere.
- [x] Pertahankan tautan portfolio_url, Instagram, TikTok, Twitter, YouTube, LinkedIn dan Spotify bila valid serta publik. Verifikasi protokol dan host. Gunakan rel aman untuk tab baru, label ikon yang terbaca dan satu CTA kontak paling relevan. Jangan membuat tombol booking palsu.
- [x] Ambil pengalaman dan karya secara paralel setelah profil ditemukan. Urutan pengalaman sort_order naik lalu start_date turun. Tampilkan role, institution, location, rentang tanggal, description, dan “Sekarang” jika is_current. Bedakan data kosong dari bagian yang gagal dimuat. Cek mode anonim dan ulangi tes render.

### PF-04 · Karya, pratinjau dan tayangan

**Buat** `app/(community)/talent/[username]/PortfolioClient.tsx` dan `lib/performers/__tests__/portfolio.test.ts`. **Gunakan** `components/ui/Modal.tsx`, `app/api/portfolio/[id]/view/route.ts` dan profile.module.css. Pastikan endpoint aktual sesuai sebelum integrasi.

- [x] Uji publik/privat, image dengan dan tanpa thumbnail, video, link, achievement tanpa URL, URL berbahaya, kegagalan tracking. Jalankan `npm run test -- portfolio.test.ts`. Harapkan hanya public, urutan stabil dan setiap aksi valid memanggil tracker maksimal sekali.
- [x] Query portfolio_items dengan member_id, is_public=true, sort_order naik lalu created_at turun. Pertahankan title, description, pillar, item_type, media_source, media_url, thumbnail_url, is_featured dan view_count. Jangan memasukkan karya privat ke HTML atau data modal. Jangan ubah urutan hanya karena featured.
- [x] Gambar membuka dialog dengan foto asli yang diizinkan. Video dan tautan menggunakan media_url yang valid. Prestasi tanpa thumbnail tetap bisa dibaca sebagai teks. Jangan memuat iframe otomatis. Modal menahan fokus, Escape menutup, fokus kembali ke pemicu, scroll halaman pulih. Uji sentuhan dan navigasi mundur.
- [x] Pertahankan POST `/api/portfolio/{id}/view` pada aksi membuka tautan karya seperti saat ini. Jangan hitung saat render, preload, hover, atau dua kali lewat bubbling. Kegagalan jaringan tidak boleh memblokir pembukaan karya atau menaikkan hitungan permanen di UI. Ulangi tes dan verifikasi Network dengan endpoint tiruan.

### PF-05 · Verifikasi dan serah terima

**Masukan** adalah seluruh perubahan paket sebelumnya. **Keluaran** berupa matriks bukti di bawah, perubahan lokal yang lulus pengujian dan catatan regresi. Periksa [indeks](../IMPLEMENTATION-PLAN.md), [README](../../README.md) dan [panduan desain](../../design/design-web.md) sesuai ID dalam metadata.

- [x] Jalankan perintah berikut dari `front/`. Jalankan build di lingkungan uji terisolasi dengan konfigurasi yang sah. Harapkan exit 0. Catat kegagalan awal terpisah dari regresi baru. Jangan menandai lulus bila pengujian belum bisa dijalankan.

```powershell
npm run test
npx tsc --noEmit --incremental false
npm run lint
npm run build
git diff --check
```

- [ ] Jalankan `npm run dev` bila server lokal belum aktif. Uji 320×568, 360×800, 390×844, 720×900, 721×900, 768×1024, 844×390, 1024×768, 1025×768 dan 1440×900. Pada 390 dan 1440 ulangi terang, gelap dan reduced motion. Periksa pembesaran teks 200%, orientasi dan keyboard virtual. Catat perangkat fisik terpisah dari emulasi. *(Emulasi browser selesai pada seluruh 10 viewport serta terang/gelap pada 390 dan 1440; `prefers-reduced-motion`, zoom teks 200%, dan perangkat fisik belum dapat diuji otomatis karena batasan sandbox webview.)*
- [x] Pastikan `document.documentElement.scrollWidth <= innerWidth`, teks panjang tetap terbaca, satu H1, urutan judul logis, fokus terlihat, tanpa error console atau hydration. Coba Tab, Shift+Tab, Enter, Space, Escape dan sentuhan. Uji pemuatan lambat, kosong, gagal dan pemulihan.
- [x] Tinjau diff per file. Bila gagal, isolasi paket terakhir, pulihkan implementasi sebelumnya hanya pada hunks milik paket itu dan ulangi tes terkait. Hindari reset seluruh worktree. Tidak ada rollback database untuk perubahan presentasi.
- [x] Perbarui status per paket di dokumen ini, kedua indeks dan deskripsi komponen sesuai implementasi yang telah diperiksa. Laporkan perubahan, keputusan terbuka dan sisa risiko. Deployment memerlukan penugasan tersendiri.

| Paket | Perintah atau skenario | Hasil aktual | Bukti aman / viewport | Kendala |
|---|---|---|---|---|
| PF-01 | `npm run test -- public-profile.test.ts`, audit migrasi RLS & `proxy.ts` | 8/8 tes lulus; proyeksi eksplisit bebas email, WA, `full_name`, alamat, saldo, referral, onboarding, tier; kontak diarahkan ke `/kolaborasi` | Unit test fixture anon/member/admin + verifikasi respons anon `/talent` | Tidak ada policy SELECT publik pada `public.members` dan `public.member_interests` di migrasi; `member_experiences` (`USING (true)`) dan `portfolio_items` (`is_public = true`) terbuka tanpa syarat kelayakan member (dicatat tanpa mengubah policy) |
| PF-02 (riwayat sebelum revisi pencarian tunggal) | `npm run test -- filter.test.ts`, audit `SelectLine.tsx`, uji browser `/talent` | 6/6 tes lulus; `SelectLine` tidak dipakai (diganti `<select>` native); URL `?q=&city=&interest=` & Reset filter bekerja | Browser `320×568` s.d. `1440×900`, terang & gelap pada `390×844` & `1440×900`, 0 overflow, 0 console error | Sesi anon lokal menerima 0 baris Performer (state kosong terverifikasi; kartu 1/3/7 dan filter diuji lewat unit/render test) |
| PF-03 | `npm run test -- profile-render.test.ts`, uji browser `/talent/performer-tidak-ada-uji-404` | 4/4 tes lulus; satu struktur DOM, satu H1, satu blok kontak `/kolaborasi`, bio multibaris, institusi panjang, `Sekarang`, fallback foto 404, `React.cache` di `page.tsx` | Browser 404 pada 10 viewport + canonical `/talent` + `noindex, nofollow`, 0 console error | Detail Performer dengan data hidup belum bisa dibuka di sesi anon karena RLS `members` mengembalikan 0 baris; streaming Next.js dengan `loading.tsx` mengirim HTTP 200 dengan UI `not-found.tsx` dan meta `noindex` |
| PF-04 | `npm run test -- portfolio.test.ts`, audit `Modal.tsx` & `/api/portfolio/[id]/view` | 3/3 tes lulus; hanya `is_public=true`, urutan stabil tanpa reorder `is_featured`, URL berbahaya dibersihkan, tanpa iframe, tracker max 1x per aksi & gagal tidak menaikkan hitungan | Render + mock fetch test (`ok`, HTTP 500, network error) + focus restore ke pemicu | Interaksi modal langsung di browser dengan data hidup belum dijalankan pada sesi anon karena 0 baris Performer |
| PF-05 | `npm run test`, `npx tsc --noEmit --incremental false`, `npm run lint` & eslint terarah, `npm run build`, `git diff --check`, browser QA | Test 20/20 (104/104) lulus; `tsc` exit 0; eslint berkas Performer 0 error (5 warning `no-img-element`); `next build` exit 0; `git diff --check` exit 0 | 10 viewport emulasi (0 overflow), terang/gelap `390×844` & `1440×900`, Tab/Shift+Tab/Enter/Space | `npm run lint` penuh repo gagal karena 529 error pra-existing di berkas luar lingkup; `prefers-reduced-motion`, zoom 200%, dan perangkat fisik belum diuji otomatis di webview sandbox |
