# Instruksi proyek Panggung Kreator

## Gambar dan unggahan

Terapkan aturan ini setiap kali permintaan membuat, mengganti, atau menambahkan gambar, foto, poster, avatar, thumbnail, maupun fitur unggah gambar di proyek ini. Terapkan bagian yang sesuai dengan tugas dan periksa alur penyimpanannya saat gambar dipakai oleh aplikasi.

1. **Bucket Supabase.** Cek bucket yang dipakai fitur. Jika butuh bucket baru, sertakan pembuatan bucket beserta kebijakan akses, tipe file, dan batas ukuran dalam migrasi. Siapkan bucket sebelum form mengarah ke sana.
2. **Penggantian dan penghapusan.** Unggah gambar pengganti dan simpan referensi barunya sebelum menghapus file lama. Saat gambar dilepas atau datanya dihapus, bersihkan file setelah perubahan berhasil. Gunakan helper di `front/lib/supabase/storage-cleanup.ts` untuk file milik fitur yang sudah tidak dirujuk. Jika simpan gagal, jaga file lama dan bersihkan unggahan baru yang tidak terpakai.
3. **Kompresi.** Optimalkan ukuran file sebelum unggah dengan memanfaatkan utilitas gambar yang sudah ada. Utamakan WebP bila sesuai, jaga ketajaman dan detail pada ukuran tampil, dan pertahankan file asli jika hasil kompresi lebih besar atau terlihat lebih buruk.
4. **Crop.** Jika permintaan menyebut rasio seperti `crop 4:5`, sediakan crop dengan rasio lebar terhadap tinggi tersebut. Gunakan `AdminImageUpload` dengan `cropAspect` bila cocok dengan form. Jika diminta ukuran piksel seperti `1080 × 1350 px`, pastikan hasil ekspor mengikuti ukuran itu.
5. **Tunda unggah sampai data disimpan.** Saat pengguna memilih, mengganti, atau melakukan crop gambar di form, simpan file sementara di browser dan tampilkan pratinjau lokal. Gunakan memori form dan URL `blob:` jika draf tidak perlu bertahan setelah halaman ditutup. Unggah hanya gambar yang masih dipakai saat pengguna menekan Simpan dan validasi form berhasil. Membatalkan form atau melepas gambar sebelum simpan cukup membuang file lokal.
