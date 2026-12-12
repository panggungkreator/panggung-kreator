# README — Dokumentasi Panggung Kreator v2
# Panduan Navigasi Direktori `docs/product/`

**Versi:** 2.0  
**Dibuat:** Juli 2026  
**Tim:** Bagas (Koordinator), Aldi (Founder)

---

## Tentang Direktori Ini

Direktori `product/` berisi dokumentasi terbaru Panggung Kreator platform v2 — hasil audit, update, dan integrasi catatan diskusi tim. Dokumen-dokumen ini bersifat **modular** (terpisah per topik) dan **hidup** (diperbarui berkala).

---

## Daftar File

| File | Topik | Deskripsi Singkat |
|---|---|---|
| **prd.md** | Product Requirement | Dokumen produk lengkap: goals, arsitektur, fitur, user journey, roadmap, KPI |
| **business.md** | Model Bisnis & Monetisasi | Revenue streams, funnel konversi, skema harga, proyeksi pendapatan |
| **technical.md** | Arsitektur Teknis | Tech stack, folder structure, kode kritis, database schema, role system |
| **akademi.md** | Program Akademi | Kurikulum, aset pembelajaran, dashboard member, mentoring system |
| **community.md** | Ekosistem Komunitas | Profil komunitas, program, segmentasi member, strategi konten |
| **README.md** | Panduan Navigasi | File ini — indeks semua dokumen |

---

## Cara Baca Dokumen

### Jika kamu adalah Founder / Product Lead (Aldi)
Mulai dari: **prd.md** → **business.md** → **akademi.md**

### Jika kamu adalah Koordinator / Analyst (Bagas)
Mulai dari: **prd.md** → **technical.md** → **akademi.md** (bagian analisis database)

### Jika kamu adalah Developer
Mulai dari: **technical.md** → **prd.md** (bagian fitur & modul)

### Jika kamu adalah Konten / Program (Aldi)
Mulai dari: **community.md** → **akademi.md**

---

## Update Terakhir (Juli 2026)

### Perubahan Utama dari Versi Sebelumnya

1. **Peran & Tanggung Jawab** — Ditambahkan secara eksplisit: Bagas sebagai Koor analisis data, Aldi sebagai pengemasan program
2. **Aset Pembelajaran** — Diinventarisasi lengkap: Pedoman, Modul, eBook, Tulisan Praktikal, Bahan Mentoring
3. **Skema Harga Launching** — Diperjelas per segmen: Priority (diskon Rp100.000), Membership (Rp49.000), Private (gratis), Umum (Rp149.000)
4. **Target Launching Akademi** — Diperjelas: kursus online + integrasi database Priority, Membership, Private
5. **Sistem Monetisasi** — Diperluas: Afiliasi (60:40), Bootcamp, Inhouse Training, Live Host Streaming, Agensi, Workshop
6. **Ekosistem Web** — Diperbarui fungsi tiap domain: Komunitas untuk pitching & talent management, Akademi untuk full mentoring & kursus online

---

## Open Items Kritis

> Semua open item ini perlu keputusan dari Founder sebelum pengerjaan fitur terkait bisa dimulai.

| Prioritas | Topik | Dokumen Terkait |
|---|---|---|
| TINGGI | Online Course: benefit membership atau dijual terpisah? | akademi.md, prd.md |
| TINGGI | Integrasi database Priority & Private ke sistem — kapan target? | prd.md, technical.md |
| SEDANG | Private Mentoring: sub-paket akademi atau produk sendiri? | akademi.md, business.md |
| SEDANG | WA Group Automation: manual admin atau otomatis? | community.md, prd.md |
| RENDAH | Analytics Tools: Supabase cukup atau perlu Mixpanel/Posthog? | technical.md |

---

## Dokumen Pendukung (di luar product/)

| File | Lokasi | Isi |
|---|---|---|
| `system-architecture.md` | `docs/engineering/` | Konsep arsitektur 3-domain (versi lengkap dengan kode) |
| `implementation-plan-3-domain.md` | `docs/engineering/` | Implementation plan teknis detail (June 2026) |
| `dev-prod-sync-plan.md` | `docs/engineering/database/` | Panduan migrasi database dev → prod |
| `content-plan.md` | `docs/features/web-komunitas/` | Content plan web komunitas per halaman |

---

## Konvensi Penulisan

- **Status:** ✅ Selesai | 🔄 In Progress | ⬜ Belum Dimulai | 🔜 Future
- **Urgency:** TINGGI (blocker) | SEDANG (penting tapi tidak blocker) | RENDAH (nice to have)
- Setiap dokumen menggunakan format tabel untuk kemudahan scan
- Update tanggal di header setiap kali ada perubahan signifikan

---

*Panggung Kreator — 1 Stage, 1 Progress. Mari Bertumbuh Bersama.*
