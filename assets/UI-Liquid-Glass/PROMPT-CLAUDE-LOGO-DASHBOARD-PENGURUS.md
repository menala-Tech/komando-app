# Claude Code: branding Komando, dashboard peran, dan Jabatan

Kerjakan di D:\MENALA\CODEX\Workspace\komando-app. Baca CLAUDE.md, README.md, dan frontend/AGENTS.md. Pertahankan desain Light yang berjalan di localhost:3042 (frontend/app/light.css, komando-ui.css, emboss.css), termasuk animasi pastel, tulisan emboss sewarna, aksesibilitas, dan tata letak responsif.

## 1. Logo berdasarkan jenis anggota
- Ambil PNG asli dari D:\MENALA\CODEX\Workspace\komando-app\assets\Logo-PWA-Komando\login-3d: komando-r2.png untuk profil.jenis === "Bike", komando-r4.png untuk "Car". Cocokkan dengan salinan di frontend/public/images/komando-login; jika belum ada atau berbeda, salin aset asli. Jangan pakai JPG lama, tangkapan layar, atau latar hitam.
- Pada header PWA Anggota gunakan logo R2 atau R4 di samping wordmark Komando. Pertahankan logo bersama khusus di badan Kartu Digital, berbeda dari logo header. Jangan ubah manifest/ikon instalasi; peran dan jenis akun hanya dibaca dari alur yang sudah ada.
- Tampilkan PNG pakai object-fit: contain, tanpa crop atau bingkai bulat tambahan. Uji dua jenis dan dua ukuran.

## 2. Dashboard Admin dan Ketua
- Reuse tema Light Beranda Anggota (kanvas pastel, header terang, tipografi, tombol dan kartu yang sudah berjalan); jangan copy isi atau data Anggota secara mentah. Terapkan ke frontend/app/admin/page.tsx dan frontend/app/ketua/page.tsx. Jangan menambah statistik dummy, menu kosong yang diklaim berfungsi, atau mengubah alur login/hak akses.
- Khusus Dashboard Ketua, letakkan potret dari D:\MENALA\CODEX\Workspace\komando-app\assets\Logo-PWA-Komando\ketua-umum-komando-dengan-nama.png di kanan bagian pembuka desktop (sekitar 280–350 px) dan di bawah judul pada HP. Gunakan salinan yang sudah ada di frontend/public/images bila sama; object-fit: contain, tanpa kotak, tanpa duplikasi nama/titel, dan papan nama tidak terpotong. Alt: "Feryandi Tarigan, S.H., Ketua Umum Komando". Jangan tampilkan potret ini di Admin.
- Logo bersama di Dashboard Admin, Dashboard Ketua, dan badan Kartu Anggota: gunakan komponen KomandoSharedLogos jika sudah ada. Folder login-3d tidak mempunyai satu file bernama logo-bersama; logo bersama berarti rangkaian tujuh PNG 3D yang sama dengan Login. Jangan menggantinya dengan logo-bersama.jpg, jangan meratakan gambar menggunakan skala yang mendistorsi, dan jangan mengganti isi QR.

## 3. Jabatan dari KOMANDO_MASTER
- Gunakan tab Pengurus: A = ID Anggota, B = Jabatan (dropdown). Cocokkan ID Anggota dari sesi di server, bukan ID arbitrer dari klien. Satu baris per ID, abaikan baris kosong; konflik ID ganda jangan menampilkan jabatan yang tidak jelas.
- Bila integrasi getProfil_.data.jabatan sudah ada, gunakan kembali. Tampilkan hanya di Profil dan ringkas di Beranda/Kartu; bila kosong, jangan tampilkan badge. Jabatan bukan role login; jangan beri hak akses dan jangan ekspor daftar Pengurus. Jangan mengubah data Anggota_Bike/Car, QR, foto atau iuran.
- Uji R2 dan R4, Admin, Ketua, dan anggota dengan/tanpa jabatan pada 1440 dan 390 px. Gunakan fixture lokal; jangan mengisi anggota sungguhan, mengubah deployment Apps Script, push, atau deploy. Laporkan perubahan, hasil uji, serta status aktivasi backend secara terpisah.
