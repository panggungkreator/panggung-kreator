# Dokumentasi Panggung Kreator

Indeks dokumentasi produk & engineering Panggung Kreator (Web Komunitas, Web Akademi, Admin CMS) dalam satu codebase Next.js di `front/`.

```
docs/
├── README.md          indeks (file ini)
├── product/           PRD, app flow, blueprint produk
├── engineering/       technical requirements, arsitektur, panduan AI agent
├── design/            design system situs publik & admin
├── testing/           panduan pengujian
├── plan/              plan umum + plan per fase & tambahan
└── _archive/          dokumen lama, tidak dirawat
```

| Folder | Dokumen | Isi |
|--------|---------|-----|
| `product/` | [PRD.md](product/PRD.md) | Tujuan, persona, user flow, functional requirements (`F-xx`), copy, matriks keterlacakan |
| | [APPFLOW.md](product/APPFLOW.md) | User journey, daftar screen, alur navigasi |
| | [BLUEPRINT-PANGKRE.md](product/BLUEPRINT-PANGKRE.md) | Draf produk latihan public speaking, enam Stage, rekaman dan penilaian mentor |
| `engineering/` | [TECHNICAL-REQUIREMENTS.md](engineering/TECHNICAL-REQUIREMENTS.md) | Tech stack, fitur inti, spesifikasi fungsional & non-fungsional |
| | [ARCHITECTURE.md](engineering/ARCHITECTURE.md) | Struktur folder, skema data (`T-xx`), RLS per role, data flow, CMS `/admin` |
| | [AGENTS.md](engineering/AGENTS.md) | Coding standards, konvensi, guardrails untuk AI coding agent |
| `design/` | [design-web.md](design/design-web.md) | Situs publik: token, komponen `C-01` – `C-30`, urutan section, motion, halaman talent, My Profile, checkout |
| | [design-admin.md](design/design-admin.md) | CMS `/admin`: token `--bg-*` / `--text-*` / `--accent-*`, kerangka, komponen `C-31` – `C-52`, sampel CRUD, pesanan |
| | [Beranda komunitas](design/beranda-komunitas.md) | Arah visual, alur, naskah, animasi dan layout desktop/mobile untuk beranda |
| `testing/` | [TESTING-GUIDE.md](testing/TESTING-GUIDE.md) | Strategi uji, checklist per fitur, identifikasi & pelaporan bug |
| `plan/` | [IMPLEMENTATION-PLAN.md](plan/IMPLEMENTATION-PLAN.md) | Plan umum: tujuan, aturan global, risiko utama, daftar fase dan statusnya |
| | [`01` · Roadmap ekosistem komunitas](plan/2026-12-23/2026-12-23-01-ekosistem-komunitas.md) | Audit, prioritas, dependensi dan status pengujian per paket (induk `2026-12-23`) |
| | [`02` · Workshop & Online Class](plan/2026-12-23/2026-12-23-02-workshop-online-class.md) · [Simulasi workflow](plan/2026-12-23/2026-12-23-02-workflow-workshop-online-class.html) | Implementasi Fase 1 (AC-01–04): checkout tamu, aktivasi, kuota dan pengujian |
| | [`03` · Acara, pembayaran dan beranda](plan/2026-12-23/2026-12-23-03-acara-pembayaran-beranda.md) | Spesifikasi Fase 1–3: tiket, bundel membership, Mayar ke WhatsApp dan redesign adaptif |
| | [`04` · Talent, latihan dan domain](plan/2026-12-23/2026-12-23-04-talent-latihan-domain.md) · [Simulasi workflow](plan/2026-12-23/2026-12-23-04-workflow-talent.html) | Spesifikasi Fase 4–5 & Paralel: agensi komersial, teleprompter, migrasi `.com` dan metrik pitch deck |
| | [25 Desember · 01 · Redesign beranda komunitas](plan/2026-12-25/2026-12-25-01-redesign-beranda-komunitas.md) | Rincian UX-01 dan UX-02, tujuh paket implementasi dan pengujian beranda |
| | [27 Desember · 01 · Performer dan detail Performer](plan/2026-12-27/2026-12-27-01-redesign-performer-dan-detail.md) | PF-01–05 · Direktori, filter kota dan bidang, profil publik, pengalaman, portofolio dan privasi |
| | [27 Desember · 02 · Kerja Sama](plan/2026-12-27/2026-12-27-02-redesign-kerja-sama.md) | KS-01–05 · Jalur kolaborasi, dokumentasi asli, mitra CMS, kontak dan Media Kit |
| | [27 Desember · 03 · Registration membership](plan/2026-12-27/2026-12-27-03-redesign-registration.md) | RG-01–07 · Checkout empat tahap, voucher, referral, harga server, QRIS dan pemulihan pesanan |
| | [plan/](plan/) | Plan detail per tanggal (`YYYY-MM-DD/YYYY-MM-DD-<urutan>-<nama-plan>.md`) |
| | [Nama dan arsitektur aplikasi latihan](plan/2026-12-22/nama-dan-arsitektur-pangkre.md) | Opsi brand, login member lama, pemisahan data, rekaman privat dan pertanyaan diskusi |
| | [Analisis audio dan video](plan/2026-12-22/analisis-audio-video-pangkre.md) | Indikator langsung, privasi dan biaya pilot |
| | [Backend analisis latihan](plan/2026-12-22/backend-analisis-pangkre.md) | Pipeline lokal, antrean, kuota AI dan target uji |
| | [Alur penggunaan latihan](plan/2026-12-22/alur-pengguna-pangkre.md) | Perjalanan peserta, mentor dan admin hingga penilaian |
| | [Arsitektur sistem latihan](plan/2026-12-22/arsitektur-sistem-pangkre.md) | Stack web, worker Python, kontrak API, data dan penempatan VPS |

## Konvensi

- Root `docs/` hanya berisi `README.md`. Dokumen baru masuk ke folder yang sesuai.
- Nama dokumen inti: `UPPER-KEBAB.md`. File di `design/` memakai `kebab-case` huruf kecil.
- Dokumen `/plan` baru disimpan di `plan/YYYY-MM-DD/YYYY-MM-DD-<urutan>-<nama-plan>.md` (`<urutan>` dua digit `01`, `02`, ... sesuai urutan implementasi dan dependensi; lihat [AGENTS.md §2.6](engineering/AGENTS.md#26-pembuatan-plan-plan)).
- ID lintas dokumen: `F-xx` (fitur, di PRD), `T-xx` (tabel, di ARCHITECTURE), `C-xx` (komponen, di design). Jangan menomori ulang ID yang sudah dipakai; tambahkan di ujung.
- Sumber kebenaran skema DB adalah `front/supabase/migrations/`. Dokumen hanya meringkas.
- Dokumen yang sudah dilebur ke struktur ini ada di [`_archive/`](_archive/) dan tidak dirawat lagi. Pakai hanya sebagai referensi historis (copy lengkap landing page, spesifikasi portofolio, catatan task).
