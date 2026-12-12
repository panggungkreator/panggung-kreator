# Dokumentasi Panggung Kreator

Indeks dokumentasi produk & engineering Panggung Kreator (Web Komunitas, Web Akademi, Admin CMS) dalam satu codebase Next.js di `front/`.

```
docs/
├── README.md          indeks (file ini)
├── product/           PRD, app flow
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
| `engineering/` | [TECHNICAL-REQUIREMENTS.md](engineering/TECHNICAL-REQUIREMENTS.md) | Tech stack, fitur inti, spesifikasi fungsional & non-fungsional |
| | [ARCHITECTURE.md](engineering/ARCHITECTURE.md) | Struktur folder, skema data (`T-xx`), RLS per role, data flow, CMS `/admin` |
| | [AGENTS.md](engineering/AGENTS.md) | Coding standards, konvensi, guardrails untuk AI coding agent |
| `design/` | [design-web.md](design/design-web.md) | Situs publik: token, komponen `C-01` – `C-30`, urutan section, motion, halaman talent, My Profile, checkout |
| | [design-admin.md](design/design-admin.md) | CMS `/admin`: token `--bg-*` / `--text-*` / `--accent-*`, kerangka, komponen `C-31` – `C-52`, sampel CRUD, pesanan |
| `testing/` | [TESTING-GUIDE.md](testing/TESTING-GUIDE.md) | Strategi uji, checklist per fitur, identifikasi & pelaporan bug |
| `plan/` | [IMPLEMENTATION-PLAN.md](plan/IMPLEMENTATION-PLAN.md) | Plan umum: tujuan, aturan global, risiko utama, daftar fase dan statusnya |
| | [plan/](plan/) | Plan detail per fase (`YYYY-MM-DD-fase-<n>-<nama>.md`) dan plan tambahan (`YYYY-MM-DD-<nama>.md`) |

## Konvensi

- Root `docs/` hanya berisi `README.md`. Dokumen baru masuk ke folder yang sesuai.
- Nama dokumen inti: `UPPER-KEBAB.md`. File di `design/` dan plan bertanggal: `kebab-case` huruf kecil.
- ID lintas dokumen: `F-xx` (fitur, di PRD), `T-xx` (tabel, di ARCHITECTURE), `C-xx` (komponen, di design). Jangan menomori ulang ID yang sudah dipakai; tambahkan di ujung.
- Sumber kebenaran skema DB adalah `front/supabase/migrations/`. Dokumen hanya meringkas.
- Dokumen yang sudah dilebur ke struktur ini ada di [`_archive/`](_archive/) dan tidak dirawat lagi. Pakai hanya sebagai referensi historis (copy lengkap landing page, spesifikasi portofolio, catatan task).
