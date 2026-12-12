# Design — Admin CMS (`/admin`)

Gaya **Modern Monochrome Dashboard**: *data first, decoration never*. Berlaku untuk semua halaman `app/(admin)/admin/*`. Situs publik ada di [design-web.md](design-web.md). Sumber lama: `_archive/design/admin-cms.md`, `admin-mobile.md`.

---

## 1. Prinsip

1. Monokrom (hitam, putih, abu). Warna hanya untuk status dan indikator pertumbuhan.
2. Kartu putih di atas latar abu dingin; pembeda lewat border tipis, bukan shadow.
3. Angka statistik adalah elemen paling menonjol.
4. Animasi ≤ 300 ms, tanpa scroll animation / parallax.
5. Tidak ada tombol ganda dengan fungsi sama di satu layar (mis. dua tombol filter).
6. Konfirmasi selalu memakai modal kustom, tidak pernah `window.confirm()`.

---

## 2. Token

Didefinisikan di `app/globals.css` dan dipetakan ke Tailwind sebagai `bg-bg-page`, `text-text-primary`, `border-border-default`, dst.

| Token | Light | Dark | Peran |
|---|---|---|---|
| `--bg-page` | `#F2F4F7` | `#0F1117` | Latar halaman |
| `--bg-card` | `#FFFFFF` | `#1A1D27` | Kartu, panel, header |
| `--bg-well` | `#F5F5F5` | `#22263A` | Input, search, area sekunder |
| `--bg-sidebar` | `#FFFFFF` | `#1C1C1F` | Sidebar |
| `--text-primary` | `#111111` | `#F0F0F0` | Angka, judul, isi utama |
| `--text-secondary` | `#6B7280` | `#8B8FA8` | Label, meta |
| `--text-muted` | `#9CA3AF` | `#55596E` | Placeholder, eyebrow |
| `--border-default` | `#E5E7EB` | `#2A2E42` | Border kartu & tabel |
| `--accent-green` | `#fff19c` | `#A3E85A` | Pertumbuhan positif, status aktif/published |
| `--accent-red` | `#FF6B6B` | `#FF5252` | Pertumbuhan negatif, hapus |

Status badge (pastel):

| Status | Latar | Teks |
|---|---|---|
| Proses / pending | `#FFF4EE` | `#F97316` |
| Selesai / paid | `#EDFFF4` | `#22C55E` |
| Info / in progress | `#EEF0FF` | `#5B67D8` |
| Batal / gagal | `#FFF0F0` | `#EF4444` |

Chart: bar utama `#111111` (dark `#FFFFFF`), pembanding `#D1D5DB` (dark `#3A3F55`), grid `#F3F4F6`.

Tipografi: Inter (`--font-title`) / Plus Jakarta Sans, tanpa serif. Aktifkan `tabular-nums` untuk semua angka.

| Level | Ukuran / berat |
|---|---|
| Display number | 38–56px, 800 |
| Judul halaman | `text-2xl font-bold tracking-tight` |
| Eyebrow modul | `text-[9px] uppercase tracking-[0.25em] font-bold text-text-muted`, format `[ KOMUNITAS ]` |
| Judul section | 16–18px, 600 |
| Header tabel | `text-xs font-semibold` |
| Isi tabel | 13px, 400–600 |
| Label form | `text-[11px] font-semibold text-text-secondary` |

Radius: kartu 16px (mobile `rounded-3xl`), kartu chart 20px, input & tombol form `rounded-xl`, tombol header & search `rounded-full`, badge status 12px, modal `rounded-[24px]` (mobile `rounded-none`).

Elevasi: 0 default; `0 4px 12px rgba(0,0,0,.06)` popover; `0 20px 60px rgba(0,0,0,.10)` modal. Kartu memakai border **atau** shadow, tidak keduanya.

---

## 3. Kerangka

```
┌──────────────────────────────────────────────────────────────┐
│ TOP HEADER h-14: logo · [ ADMIN ] / Modul / Sub   🔔 ☾ avatar▾│
├────────────┬─────────────────────────────────────────────────┤
│ SIDEBAR    │ [ EYEBROW ]                                      │
│ w-56       │ Judul Halaman          [🔍 cari…] [+ Tambah]     │
│ grup:      │ ─────────────────────────────────────────────── │
│ DATA CENTER│ Stat cards (grid 1/3 kolom)                      │
│ AKADEMI    │ Tabel / grid kartu                               │
│ KOMUNITAS  │ Pagination ← Sebelumnya  Hal X dari Y  Berikut → │
│ CMS        │                                                  │
│ ANALYTICS  │                                                  │
│ SYSTEM     │                                                  │
└────────────┴─────────────────────────────────────────────────┘
Mobile (< lg): sidebar jadi drawer, tabel jadi kartu, aksi di floating dock bawah.
```

- Sidebar: item `text-xs font-semibold`, aktif = teks `#111111` bold + border kiri 3px hitam, tanpa pill. Menu disaring sesuai privilege; susunan bisa diatur di `/admin/sidebar-layout`.
- Top header: breadcrumb, notifikasi transaksi pending, toggle tema, dropdown profil + logout.
- Konten: padding 24–32px, gap kartu 16–24px, wrapper `space-y-6 pb-28 md:pb-12` (ruang untuk dock).

---

## 4. Komponen

| ID | Komponen | File / pola | Spesifikasi |
|---|---|---|---|
| C-31 | Shell admin | `app/(admin)/admin/layout.tsx` | §3 |
| C-32 | Page header | pola di semua `*Client.tsx` | Eyebrow + judul + search `h-9 rounded-full pl-9 bg-bg-well/70` + tombol `h-9 px-4 rounded-full bg-zinc-900 text-white text-xs font-bold`; separator `border-b pb-4` |
| C-33 | Stat card | `components/admin/dashboard/StatCards/StatCard.tsx`, `StatCardsGroup.tsx` | `rounded-3xl p-4 sm:p-5 border bg-bg-card`; label 13px abu, angka display, ikon kotak 8px radius |
| C-34 | Growth badge | `GrowthBadge` di dashboard | Pill; positif `--accent-green` teks `#2D5A00`, negatif `#FFE4E4` teks `#CC0000` |
| C-35 | Tabel data | `components/ui/table.tsx` | Container `rounded-2xl border`; `th` `py-4 px-6 bg-zinc-50/50 border-b border-r`; `td` `py-4 px-6 border-r last:border-r-0`; hover `bg-zinc-50/50`. Tampil `md:` ke atas |
| C-36 | Kartu mobile | pola `md:hidden` di list | `rounded-3xl border bg-bg-card shadow-xs active:scale-[0.99]` |
| C-37 | Floating action dock | `AcaraListClient.tsx` (referensi) | `fixed bottom-6 inset-x-0`, kapsul `bg-zinc-900/95 backdrop-blur-xl rounded-full`; kiri ikon `w-9 h-9` (sort, filter, QR), kanan tombol putih `+ Tambah` |
| C-38 | Pagination | `components/admin/AdminPagination.tsx` | `← Sebelumnya · Hal X dari Y · Selanjutnya →` + "Menampilkan A–B dari C". Limit dari `system_settings.pagination_limit` |
| C-39 | Filter chips | popover di atas dock | Pill 1-tap `px-2.5 py-1 rounded-full text-[11px]`, bukan `<Select>` bertingkat; dot aktif `#fff19c` |
| C-40 | Form CRUD | `components/admin/PackageForm.tsx` (referensi) | Wrapper `sm:rounded-3xl sm:p-8 sm:border` (mobile transparan); grid `grid-cols-1 sm:grid-cols-2 gap-4`; field `h-10 rounded-xl px-3.5 text-xs bg-bg-well/50 border`; wajib ditandai `*` merah; footer `border-t pt-4`, Batal `sm:w-32`, Simpan `sm:w-44` |
| C-41 | Status badge | `components/ui/badge.tsx` + warna §2 | `rounded-xl px-2.5 py-1 text-[11px] font-medium` |
| C-42 | Modal admin | `components/ui/Modal.tsx` (+ `ModalSection`), `DeleteConfirmDialog.tsx`, `Modal-Confirmation.tsx` | Header ikon 40px + judul + subjudul; `ModalSection` eyebrow 10px; mobile `rounded-none border-0` |
| C-43 | Chart dashboard | `components/admin/dashboard/Charts/*`, `Insights/*` | Recharts; bar hitam + abu, label sumbu 10px, tanpa label Y luar |
| C-44 | Baris konfirmasi bayar | `app/(admin)/admin/confirmation/ConfirmationClient.tsx` | Nama, paket, nominal + kode unik disorot, waktu, tombol Konfirmasi (primary) & Tolak |
| C-45 | Payout afiliasi | `affiliate-payout/AffiliatePayoutClient.tsx` | Saldo, rekening, unggah bukti (`payout-proofs`) |
| C-46 | Detail acara | `acara/[id]/AcaraDetailClient.tsx`, `PerformerList.tsx` | QR absensi, daftar hadir, toggle performer, input manual |
| C-47 | Galeri event | `components/admin/EventGalleryModal.tsx`, `galeri/*` | Grid foto + upload terkompresi |
| C-48 | Media library | `media/MediaLibraryClient.tsx` | Grid aset, filter tipe, salin URL |
| C-49 | Settings | `settings/SettingsClient.tsx`, `SettingsSidebar.tsx`, `panels/*`, `UnsavedChangesBar.tsx` | Sidebar panel kiri; bar "perubahan belum disimpan" lengket di bawah |
| C-50 | Matriks role | `roles/page.tsx`, `admins/*` | Baris = halaman (`privilege_items`), kolom = aksi; checkbox per sel |
| C-51 | Log & aktivitas | `logs/LogsClient.tsx`, `aktivitas/AktivitasClient.tsx` | Daftar kronologis: admin, aksi, modul, waktu; detail diff `old_data`/`new_data` |
| C-52 | Inbox feedback | `feedback/FeedbackClient.tsx` | Kartu kritik/saran/ide, label anonim, hapus |

---

## 5. Sampel CRUD (pola wajib)

Contoh: modul **Venue**.

```
app/(admin)/admin/venue/
├── page.tsx              server: cek izin view, ambil data + pagination_limit
├── VenueClient.tsx       list: C-32 header, C-35 tabel (desktop), C-36 kartu (mobile), C-37 dock, C-38 pagination
├── addVenue/page.tsx     form tambah/edit: C-40
└── loading.tsx           skeleton animate-pulse
lib/actions/venue-actions.ts   create/update/delete + log + dual-sync + revalidatePath
```

Alur:

1. **List** — search di header (desktop) / dock (mobile). Kosong: ilustrasi kecil + "Belum ada venue" + tombol Tambah.
2. **Tambah/Edit** — form C-40; validasi inline di bawah field; tombol Simpan menampilkan spinner dan nonaktif saat proses; sukses → toast + kembali ke list.
3. **Hapus** — `DeleteConfirmDialog` menyebut nama item; hapus juga file Storage terkait (`storage-cleanup.ts`).
4. **Izin** — tombol Tambah/Edit/Hapus disembunyikan jika aksi tidak diizinkan; server action tetap memeriksa ulang.
5. **Audit** — setiap mutasi menulis `admin_activity_logs`.

---

## 6. Pesanan (Transaksi & Konfirmasi)

| Layar | Isi | Aksi |
|---|---|---|
| `/confirmation` | Antrian `transactions.status = pending`: member, paket, nominal final (kode unik ditonjolkan), voucher/referral, waktu daftar | Konfirmasi → `confirmPaymentWithRewardAction`; tolak/hapus |
| `/transactions` | Semua transaksi, filter status (pill), pencarian order ID / nama | Lihat detail (read-only) |
| `/payment` | Rekap pembayaran per member | Ubah status (izin `edit`) |
| `/referral` | Kode referral, pemakaian, revenue | Aktif/nonaktif, ubah kuota |
| `/affiliate-payout` | Saldo komisi per afiliator, riwayat | Catat payout + bukti |

Aturan: tombol Konfirmasi hanya aktif sekali (disable setelah klik sampai respons); nominal selalu dalam format `Rp49.123`; status pakai warna badge §2.

---

## 7. Interaksi & Animasi

| Jenis | Durasi | Easing |
|---|---|---|
| Hover warna | 100 ms | ease |
| Fade in kartu | 150 ms | ease-out |
| Dropdown | 150 ms | ease-out |
| Klik tombol | `scale(0.98)` 80 ms | ease-in |
| Chart pertama | 600 ms | ease-out |
| Toast | 200 ms | `cubic-bezier(0.34, 1.56, 0.64, 1)` |
| Skeleton | 1200 ms loop | ease-in-out |

Fokus input: border `text-primary`, tanpa outline default yang hilang — fokus harus tetap terlihat.
