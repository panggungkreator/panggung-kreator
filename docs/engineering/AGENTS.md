# AGENTS.md — Panduan untuk AI Coding Agent

Coding standards, konvensi, dan guardrails untuk agent (Claude Code, Codex, Cursor, dll.) yang bekerja di repo ini. Baca bersama `front/AGENTS.md` (aturan Next.js).

---

## 1. Sebelum Menulis Kode

1. **Next.js 16.2 bukan Next.js yang kamu kenal.** Baca panduan terkait di `front/node_modules/next/dist/docs/` dan perhatikan deprecation. Guard routing ada di `front/proxy.ts` (fungsi `proxy`), bukan `middleware.ts`.
2. Cari fitur di [PRD.md](../product/PRD.md) (`F-xx`), screen di [APPFLOW.md](../product/APPFLOW.md), tabel di [ARCHITECTURE.md](ARCHITECTURE.md) (`T-xx`), komponen di [design-web.md](../design/design-web.md) / [design-admin.md](../design/design-admin.md) (`C-xx`).
3. Cek fase & plan di [IMPLEMENTATION-PLAN.md](../plan/IMPLEMENTATION-PLAN.md). Pekerjaan besar butuh plan di `docs/plan/YYYY-MM-DD/` dulu sesuai aturan §2.6 di bawah.
4. Cari pola yang sudah ada sebelum membuat yang baru: server action di `lib/actions/`, primitive di `components/ui/`, form admin di `components/admin/PackageForm.tsx`, list admin di `app/(admin)/admin/acara/AcaraListClient.tsx`.

---

## 2. Konvensi Kode

### 2.1 Struktur

| Jenis | Lokasi | Nama |
|---|---|---|
| Halaman | `app/(group)/<route>/page.tsx` | Server Component; ambil data, cek izin |
| Interaksi halaman | file yang sama folder, `<Nama>Client.tsx` | `"use client"` |
| Mutasi | `lib/actions/<domain>-actions.ts` | `"use server"`, fungsi `<verb><Noun>Action` |
| Endpoint HTTP | `app/api/<path>/route.ts` | Hanya bila perlu dipanggil di luar React (webhook, fetch publik) |
| Komponen bersama | `components/<area>/` | PascalCase |
| Primitive | `components/ui/` | Ikuti nama shadcn |
| Migrasi | `front/supabase/migrations/<YYYYMMDDHHMMSS>_<snake_case>.sql` | Satu perubahan logis per file |

Import pakai alias `@/` (mis. `@/lib/supabase/server`).

### 2.2 Server action

- Kembalikan bentuk `{ success: true, data? }` atau `{ success: false, error: string }`. Pesan error Bahasa Indonesia, ramah pengguna. Detail teknis hanya ke `console.error` dengan tag `[namaAction]`.
- Validasi semua input dari klien (`lib/validator.ts`, `lib/formValidation.ts`). Jangan percaya harga, role, tier, atau ID pemilik dari klien.
- Aksi admin: cek izin di server (`lib/check-permission.ts`), tulis log (`lib/actions/log-actions.ts`), panggil `revalidatePath` untuk halaman terdampak.
- Data master yang harus sama di dev & prod: bungkus dengan `syncDualOperation` (`lib/supabase/dual-sync.ts`).
- Pakai client sesuai kebutuhan: `lib/supabase/server.ts` (RLS sebagai user) secara default; `createServiceRoleClient()` hanya jika memang harus melewati RLS, dan hanya di file server.

### 2.3 Database

- Setiap tabel baru: `ENABLE ROW LEVEL SECURITY` + policy eksplisit per operasi; gunakan `is_admin()` untuk akses admin.
- Kolom waktu `timestamptz`; tambahkan trigger `update_updated_at_column` bila ada `updated_at`.
- Jangan edit migrasi lama yang sudah diterapkan; buat migrasi baru.
- Update tabel T-xx di ARCHITECTURE.md di commit yang sama.

### 2.4 UI

- Ikuti token & komponen di dokumen design. Situs publik `rounded-none`; admin `rounded-xl`/`rounded-3xl`.
- Semua teks UI Bahasa Indonesia.
- Mobile 360px wajib berfungsi. Admin: tabel → kartu (`md:hidden`), aksi → floating dock.
- Loading: `loading.tsx` dengan skeleton; aksi: tombol disable + spinner; hasil: toast `sonner`.
- Konfirmasi hapus/aksi berisiko: `DeleteConfirmDialog` / `ModalConfirmation`, bukan `window.confirm`.
- Gambar: kompres dulu (`lib/file-compress.ts`), lalu upload; hapus file lama (`lib/supabase/storage-cleanup.ts`). Lihat [plan/2026-09-10/image-compression-pipeline.md](../plan/2026-09-10/image-compression-pipeline.md).
- Aksesibilitas: label untuk setiap input, fokus terlihat, ikon-tombol punya `aria-label`.

### 2.5 Gaya kode

- TypeScript; hindari `any` baru. Tipe member di `lib/types/member.ts`.
- Komentar hanya untuk *why*, Bahasa Indonesia atau Inggris konsisten per file.
- Jalankan `npm run lint` dan `npm run build` di `front/` sebelum menyatakan selesai.

### 2.6 Pembuatan Plan (`/plan`)

Saat membuat atau memperbarui dokumen plan (termasuk lewat `/plan`), wajib mengikuti aturan berikut:

1. **Folder per tanggal:** simpan di `docs/plan/YYYY-MM-DD/` sesuai tanggal pembuatan (format ISO `YYYY-MM-DD`).
2. **Penamaan dengan tanggal & urutan implementasi:** gunakan format `YYYY-MM-DD-<urutan>-<nama-plan>.md` dengan `<urutan>` dua digit (`01`, `02`, `03`, ...) berdasarkan **urutan eksekusi/implementasi** (bukan urutan acak), dan `<nama-plan>` dalam `kebab-case` huruf kecil. Lampiran pendukung (mis. simulasi HTML workflow) memakai nomor urutan dokumen induknya (`YYYY-MM-DD-<urutan>-workflow-<nama>.html`).
   - Contoh: `docs/plan/2026-12-23/2026-12-23-01-ekosistem-komunitas.md` (roadmap induk) → `2026-12-23-02-workshop-online-class.md` (Fase 1) → `2026-12-23-03-acara-pembayaran-beranda.md` (Fase 1–3) → `2026-12-23-04-talent-latihan-domain.md` (Fase 4–5 & paralel).
3. **Cek urutan & ketergantungan lebih dulu:** sebelum menomori, periksa isi folder tanggal terkait dan [IMPLEMENTATION-PLAN.md](../plan/IMPLEMENTATION-PLAN.md) agar prasyarat antar-plan jelas (indeks/roadmap atau prasyarat teknis selalu di nomor lebih kecil).
4. **Header metadata wajib:** cantumkan ringkasan di awal dokumen berisi **Tanggal**, **Urutan**, **Prasyarat**, **Status**, dan **Navigasi** (tautan ke `../IMPLEMENTATION-PLAN.md` serta plan sebelum/sesudahnya).
5. **Perbarui indeks:** setiap plan baru wajib didaftarkan di [IMPLEMENTATION-PLAN.md](../plan/IMPLEMENTATION-PLAN.md) dan [docs/README.md](../README.md) dalam perubahan yang sama.

---

## 3. Guardrails

### Jangan pernah

- Menaruh secret di kode, dokumen, atau env ber-prefix `NEXT_PUBLIC_`. Service role key hanya untuk server.
- Commit `.env`, dump data member, atau file berisi data pribadi.
- Menjalankan migrasi / tulis data ke **prod** (`wmuzvefmrbgffftkpdnx`) tanpa izin eksplisit user di percakapan itu.
- Melonggarkan atau menghapus policy RLS untuk "membuat fitur jalan".
- Mengubah logika harga, voucher, referral, komisi, atau status pembayaran tanpa test yang membuktikan idempotensi dan anti-tamper.
- Mengubah `proxy.ts` tanpa menguji semua cabang di APPFLOW §3.1.
- Menghapus atau mengubah ID `F-xx`, `T-xx`, `C-xx` yang sudah ada.
- `git push --force`, rewrite history, atau menghapus branch tanpa diminta.

### Wajib tanya dulu

- Menambah dependency baru.
- Perubahan skema yang menghapus/mengganti nama kolom atau tabel.
- Mengubah alur auth, RBAC, atau pembayaran.
- Mengubah copy utama di PRD §6.

### Definisi selesai

1. Kode mengikuti konvensi di atas.
2. `npm run lint` dan `npm run build` lulus.
3. Checklist fitur terkait di [TESTING-GUIDE.md](../testing/TESTING-GUIDE.md) dijalankan; laporkan yang tidak bisa diuji.
4. Dokumen terdampak (PRD, APPFLOW, ARCHITECTURE, design, plan, status fase) diperbarui.
5. Laporan akhir menyebut apa yang tidak dicek dan risiko yang tersisa.

---

## 4. Referensi Cepat

| Butuh | Lihat |
|---|---|
| Redirect & guard | `front/proxy.ts`, [APPFLOW §3](../product/APPFLOW.md#3-alur-navigasi--guard) |
| Supabase client | `front/lib/supabase/{client,server,service-role}.ts` |
| RBAC admin | `front/lib/admin-page-registry.ts`, `front/lib/check-permission.ts` |
| Konstanta admin | `front/lib/constants.ts` |
| Alur registrasi | `front/lib/actions/checkout-actions.ts`, `referral-actions.ts` |
| Token CSS | `front/app/globals.css` |
| Migrasi | `front/supabase/migrations/` |
