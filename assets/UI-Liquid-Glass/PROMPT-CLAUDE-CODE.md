# Instruksi Claude Code: Liquid Glass untuk UI Komando

Proyek: D:/MENALA/CODEX/Workspace/komando-app.
Buka CLAUDE.md dan README.md, lalu buka preview.html di folder ini untuk melihat contoh. liquid-glass.css merupakan starter CSS, bukan stylesheet aktif. Pakai CSS dan komponen UI sungguhan, jangan jadikan screenshot sebagai background tombol. Tampilan acuan: kapsul kaca gelap berkilap, refleksi perak di bagian atas, glow dari bawah, depth tipis, dan label terang. Gunakan glow hanya pada kontrol, jangan mengubah semua latar halaman.

## Cakupan dan urutan
1. Petakan tombol, tautan, field, filter, menu/tab dan status yang memang ada. Mulai dari frontend/app/anggota/layout.tsx serta /anggota, /anggota/iuran, /anggota/bayar, /anggota/kartu, /anggota/riwayat dan /anggota/profil. Pertahankan semua hak akses, label, rute, urutan tab dan penanda tab aktif. Untuk /admin dan /ketua, terapkan ke kontrol yang sudah ada setelah komponen Anggota lolos QA; jangan membuat halaman atau fungsi baru. Jangan ubah /login atau /minta-akses pada tahap ini.
2. Buat gaya atau komponen presentasi reusable yang scoped ke layar terkait. Gunakan kaca gelap biru-ungu untuk utama/navigasi aktif; pink-jingga untuk aksen CTA non-destruktif; cyan untuk ikon, perak untuk input, hijau untuk select atau konfirmasi aman, merah untuk aksi destruktif yang memang sudah ada. Gunakan switch hanya bila fungsi sekarang benar-benar dua keadaan. Pada aksi padat dan tabbar, perkecil glow dan pertahankan area sentuh minimal 44 px.
3. Pertahankan elemen semantik: Link/a untuk navigasi, button untuk aksi, input/select asli untuk field. Pertahankan href, type, name, submit, onClick, penanganan error, disabled/loading, dan konfirmasi yang sudah ada. Jangan mengandalkan warna saja untuk tab aktif: gunakan indikator visual dan aria-current="page" untuk navigasi. Tombol ikon harus punya nama aksesibel, keyboard/focus ring terlihat, dan gerak ditekan saat prefers-reduced-motion. Jangan menjadikan aria-disabled sebagai satu-satunya pengaman untuk aksi yang memang diblokir.
4. Jangan mengubah autentikasi, API/GAS, spreadsheet, pembayaran, sesi, hak akses, transaksi, data, manifest, atau service worker. Jangan pakai/install dependensi baru. Jangan push atau deploy. Jangan kirim formulir, melakukan pembayaran, menyetujui data, atau mengubah status saat QA.

## Bukti sebelum serah terima
- Buka preview.html melalui browser untuk melihat starter semua variasi.
- Jalankan typecheck dan preview lokal di 390 px serta 1440 px. Cek keterbacaan, fokus keyboard, tab aktif, disabled/loading, tombol panjang, dan tidak ada scroll horizontal. Gunakan fixture lokal yang aman bila membutuhkan autentikasi; jika belum bisa masuk, jangan bypass dan tandai layar tersebut belum teruji.
- Tunjukkan screenshot tanpa data pribadi, daftar file diubah, rute mana yang benar-benar diuji, serta yang belum diuji. Catat hasil lokal di README.md dan CLAUDE.md, jangan menulis status produksi tanpa bukti.
