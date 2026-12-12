# Testing Guide — Panggung Kreator

Strategi uji, checklist per fitur, dan cara melaporkan bug. ID fitur `F-xx` dari [PRD.md](../product/PRD.md), screen `S-xx`/`A-xx` dari [APPFLOW.md](../product/APPFLOW.md).

---

## 1. Strategi

| Lapisan | Saat ini | Target |
|---|---|---|
| Static check | `npm run lint`, `npm run build` (type check) di `front/` | Wajib lulus sebelum merge |
| Unit / integrasi | Belum ada | Test server action uang & auth: hitung harga, voucher, referral, settlement idempoten, guard proxy |
| E2E | Belum ada | Alur kritis J-1, J-2, J-3 (Playwright) |
| Manual | Checklist §3 | Setiap rilis & setiap fitur baru |
| Database | Review migrasi | `supabase db diff` dev vs prod sebelum deploy |

Prioritas uji (risiko tertinggi dulu): pembayaran & komisi → auth & guard → RLS → absensi → CMS → tampilan.

### 1.1 Lingkungan

| Env | Pakai untuk | Catatan |
|---|---|---|
| Lokal (`npm run dev`, `localhost:3000`) | Semua uji fungsional | Subdomain tidak aktif; admin di `/admin`, akademi di `/akademi`. Jangan isi key prod di `.env` lokal (R-5) |
| LAN (IP:3000 dari HP) | Uji mobile nyata | Proxy mengenali IP sebagai localhost |
| Preview Vercel | Uji routing subdomain & cookie | Pakai DB dev |
| Produksi | Smoke test setelah deploy | Akun uji khusus, hapus data uji sesudahnya |

### 1.2 Akun uji

Siapkan satu akun per peran: anon, member `free` tanpa minat, member `free` dengan minat, member `membership` (paid), afiliator dengan kode, admin terbatas (privilege sebagian), super admin. Simpan kredensial di password manager tim, bukan di repo.

---

## 2. Test Otomatis yang Perlu Dibuat Dulu

| # | Target | Kasus minimal |
|---|---|---|
| 1 | Harga registrasi (`registerMemberAction`) | Harga dari paket; voucher persen & nominal; voucher kedaluwarsa/habis; harga klien diabaikan; kode unik hanya jika > 0 |
| 2 | Konfirmasi bayar | Dua panggilan bersamaan → satu reward & satu ledger (gagal sekarang, R-3) |
| 3 | Referral | Kode aktif, nonaktif, `max_usage` tercapai, fallback `my_referral_code`, tidak bisa refer diri sendiri |
| 4 | Guard `proxy.ts` | Semua cabang di APPFLOW §3.1 |
| 5 | RLS | Member A tidak bisa baca/ubah data member B; anon tidak bisa baca `transactions`; non-admin tidak bisa tulis `privilege_*` (gagal sekarang, R-4) |

---

## 3. Checklist per Fitur

Centang di PR atau catatan rilis. Uji di desktop **dan** lebar 360px.

### Auth (F-01 – F-04)

- [ ] Login email + password benar → redirect sesuai role/tier.
- [ ] Login username + password → berhasil.
- [ ] Password salah → pesan jelas, tanpa bocor apakah email terdaftar.
- [ ] Google OAuth → kembali ke halaman benar lewat `/auth/callback`.
- [ ] Member ber-role admin → muncul pilihan Admin / Member.
- [ ] Buka `/login` saat sudah login → diarahkan, tidak tampil form.
- [ ] Lupa password → email terkirim; link membuka `/reset-password`; selama recovery `/myprofile` dan `/admin` ditolak.
- [ ] Cookie rusak (hapus sebagian `sb-*`) → tidak loop redirect, kembali ke `/login`.
- [ ] Di preview/prod: login di root domain berlaku di `admin.` (cookie lintas subdomain).

### Web Komunitas (F-05 – F-10)

- [ ] Semua section landing tampil urut; tidak ada overflow horizontal di 360px.
- [ ] Data paket di Membership sama dengan `/admin/packages`.
- [ ] Galeri: filter kategori, album tanpa foto, album unpublished tidak tampil.
- [ ] `/media-kit` → `/kolaborasi`.
- [ ] Talent: pencarian, filter kota, profil tanpa foto/portofolio, username tidak ada → state kosong yang benar.
- [ ] Buka profil talent menambah `view_count` satu kali per kunjungan.
- [ ] Animasi tidak menutupi konten jika JS lambat.

### My Profile (F-11 – F-14)

- [ ] Member baru tanpa minat selalu ke onboarding; setelah submit masuk `/myprofile`.
- [ ] Onboarding tetap tersimpan meski AI gagal (kosongkan `GEMINI_API_KEY` & `GROQ_API_KEY`).
- [ ] Statistik & heatmap cocok dengan data `attendances`.
- [ ] Edit setiap panel → tersimpan, toast sukses, data muncul di profil publik.
- [ ] Upload foto besar (> 5 MB) → terkompresi, foto lama terhapus dari bucket.
- [ ] Ganti username: tersedia/tidak tersedia, batas jumlah perubahan.
- [ ] Tab yang dimatikan di settings tidak tampil.
- [ ] Afiliasi: generate kode sekali, salin tautan, ledger & saldo cocok.

### Registrasi & Pembayaran (F-15 – F-17)

- [ ] Form pendataan & member-priority: validasi wajib, email/WA duplikat ditolak.
- [ ] Checkout: voucher valid/invalid/habis; referral dari `?ref=`; total berubah sesuai.
- [ ] Ubah harga lewat devtools → server tetap memakai harga benar.
- [ ] Submit → transaksi `pending`, member `new_member`, email instruksi diterima.
- [ ] Refresh halaman bayar dalam 3 jam → state kembali.
- [ ] `checkout_enabled` off → CTA tersembunyi / halaman menolak.
- [ ] Admin konfirmasi → status `paid`, tier naik, email kredensial, reward afiliator tepat satu.
- [ ] Klik konfirmasi dua kali cepat → tidak dobel (R-3).

### Absensi (F-21 – F-22)

- [ ] Scan QR saat belum login → login → kembali ke absensi.
- [ ] Scan kedua kali → "sudah tercatat", tidak duplikat.
- [ ] Event unpublished / tidak ada → pesan jelas.
- [ ] Input manual admin & toggle performer tercermin di My Profile.

### Admin CMS (F-23 – F-31)

- [ ] Non-admin membuka `/admin` → ditolak.
- [ ] Admin dengan izin sebagian: menu tersaring; URL langsung ke halaman tanpa izin → `/admin/denied`; tombol aksi tersembunyi; server action menolak bila dipanggil langsung.
- [ ] Setiap modul CRUD: tambah, ubah, hapus (dengan dialog), pagination mengikuti `pagination_limit`, pencarian.
- [ ] Mutasi tercatat di `/admin/logs`.
- [ ] Inline editor: ubah teks landing → tampil di publik; non-admin tidak melihat bar edit.
- [ ] Settings: bar perubahan belum disimpan muncul & hilang benar.
- [ ] Mobile: kartu menggantikan tabel, dock tidak menutupi konten terakhir.
- [ ] Dark mode: semua teks terbaca.

---

## 4. Identifikasi Bug

Sebelum melapor:

1. Ulangi di jendela incognito untuk menyingkirkan cookie/cache lama.
2. Catat role & tier akun, URL lengkap (termasuk subdomain), perangkat, browser.
3. Buka DevTools → Console & Network; simpan error dan respons server action yang gagal.
4. Cek log server (`npm run dev` terminal atau Vercel Runtime Logs) untuk tag seperti `[PROXY]`, `[REGISTER ...]`.
5. Jika data terlihat salah, cek barisnya di Supabase (dev) — bedakan bug UI vs data vs RLS (query yang sama via SQL editor sebagai service role berhasil? → kemungkinan RLS).

### Severity

| Level | Definisi | Contoh | Respons |
|---|---|---|---|
| S1 Kritis | Uang, data pribadi, atau keamanan; atau semua user terblokir | Komisi dobel, data member bocor, login gagal total | Hotfix hari itu |
| S2 Tinggi | Fitur utama rusak tanpa jalan lain | Absensi QR gagal, konfirmasi bayar error | ≤ 2 hari |
| S3 Sedang | Fitur rusak dengan jalan lain | Filter galeri salah, export gagal | Sprint berikutnya |
| S4 Rendah | Kosmetik / copy | Typo, jarak tidak rapi | Backlog |

---

## 5. Pelaporan Bug

Laporkan sebagai issue GitHub dengan format:

```markdown
**Judul:** [S2][F-21] Absensi QR gagal untuk member tanpa username

**Lingkungan:** prod / preview / lokal — URL: https://...
**Akun:** member free, sudah isi minat
**Perangkat:** iPhone 13, Safari 18

**Langkah:**
1. ...
2. ...

**Hasil sekarang:** ...
**Hasil seharusnya:** ...

**Bukti:** screenshot / rekaman, error console, respons network, log server
**Catatan:** sering/kadang, sejak kapan
```

Aturan:

- Satu bug per issue. Sertakan ID fitur `F-xx`.
- Jangan tempel password, token, atau data pribadi member di issue. Samarkan email/WA.
- Bug S1 keamanan: laporkan langsung ke Bagas, jangan di issue publik.
- Setelah diperbaiki, pelapor memverifikasi ulang dengan langkah yang sama sebelum issue ditutup.
