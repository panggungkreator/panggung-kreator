@AGENTS.md

# Panduan Proyek & Standar Pengembangan

- **Aturan Pembuatan `/plan`**: Simpan setiap plan baru di `../docs/plan/YYYY-MM-DD/YYYY-MM-DD-<urutan>-<nama-plan>.md` (`<urutan>` dua digit `01`, `02`, ... mengikuti urutan implementasi & dependensi), sertakan metadata tanggal/urutan/prasyarat/status, dan perbarui indeks di `../docs/plan/IMPLEMENTATION-PLAN.md` serta `../docs/README.md`. Detail lengkap lihat `../docs/engineering/AGENTS.md` (§2.6).
- **Image Upload & Compression Pipeline**: Lihat referensi lengkap di `../docs/plan/2026-09-10/image-compression-pipeline.md` untuk implementasi kompresi gambar berbasis HTML5 Canvas (`@/lib/file-compress`) dan upload ke Supabase Storage bucket.
