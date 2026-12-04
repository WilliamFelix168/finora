# Alur sesi AI

Gunakan `files.md` di root repositori sebagai catatan kerja dan handoff antar sesi.

## Saat mulai sesi baru

- Jika `files.md` belum ada, buat file tersebut dan catat tujuan sesi sebagai pekerjaan baru.
- Jika `files.md` sudah ada, baca sebelum mulai bekerja. Jika pengguna belum memilih, tanyakan: **“Mau mulai tugas baru atau lanjut dari `files.md`?”** Tunggu jawabannya sebelum menjalankan pekerjaan.
- Jika pengguna memilih lanjut, ikuti bagian **Prompt sesi berikutnya** dan periksa status terakhir. Permintaan terbaru pengguna tetap berlaku jika berbeda dari catatan.
- Jika pengguna memilih mulai baru, gunakan tujuan baru. Simpan ringkasan pekerjaan sebelumnya di **Riwayat sesi**; jangan lanjutkan pekerjaan lama tanpa permintaan.

## Selama dan sebelum menutup sesi

- Perbarui `files.md` setelah pekerjaan penting dan sebelum mengakhiri sesi, termasuk sesi yang hanya berisi diskusi atau investigasi.
- Catat tujuan, keputusan, file yang berubah, hasil verifikasi yang benar-benar dijalankan, serta pekerjaan tersisa atau kendala.
- Tulis ulang **Prompt sesi berikutnya** agar agent lain bisa langsung lanjut: sebutkan titik mulai, langkah pertama, dan batasan yang perlu dipertahankan. Jika tidak ada pekerjaan tersisa, nyatakan itu dan minta tujuan baru.
- `files.md` boleh masuk Git. Jangan masukkan kredensial, token, atau data pribadi.
