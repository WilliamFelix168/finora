# Catatan sesi

## Status terakhir

- **Tujuan:** Menyiapkan aturan agar agent mencatat pekerjaan dan bisa melanjutkannya lintas sesi.
- **Keputusan:** Simpan satu catatan di root repositori. Saat sesi baru, pengguna memilih mulai tugas baru atau melanjutkan catatan ini.
- **File:** `AGENTS.md` berisi aturan sesi; `files.md` berisi status, riwayat, dan prompt lanjutan.
- **Verifikasi:** Git tidak mengabaikan `AGENTS.md` dan `files.md`. Alur sesi baru belum diuji.
- **Pekerjaan tersisa:** Tidak ada tugas yang perlu dilanjutkan dari sesi ini.

## Riwayat sesi

Belum ada sesi sebelumnya yang dicatat.

## Prompt sesi berikutnya

> Baca `AGENTS.md` dan status terakhir di `files.md`. Tidak ada pekerjaan tertunda. Jika pengguna memilih lanjut, sampaikan status ini dan minta tujuan berikutnya. Jika pengguna memilih mulai baru, kerjakan tujuan baru tanpa menghapus riwayat. Perbarui `files.md` setelah pekerjaan penting dan sebelum menutup sesi.
