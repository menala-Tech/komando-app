# KOMANDO App

PWA + GAS backend untuk **Komunitas Andalan Driver Online (Komando) Batam**.

> Tidak Harus Sedarah Untuk Bersaudara — Salam Satu Aspal

## Status pekerjaan · 29 November 2026 WIB

Foto pada **Kartu Anggota** sudah diperbaiki di Production Vercel pada deployment
`dpl_BP6v7pQyEYC5ijL9Wm4kTAdo6mh9`. Rilis ini dibangun dari sumber produksi
`d0f29b0` dengan satu perubahan di halaman Kartu, tanpa menggabungkan PR #2.

Deployment `dpl_DLGENBV2s8zuSRzTgRCPm8jDWC12` dan GAS **@30** sudah live.
Foto KTP opsional, tombol mata, password sesuai input, logo R2/R4/Satgas,
lima tab Admin, dan pengajuan serta persetujuan Pengurus sudah dirilis.
Izin dan lokasi KOMANDO_MASTER tetap sesuai arahan Owner. Form Daftar menjelaskan
bahwa password disimpan sebagai teks di Sheet yang dapat dibaca lewat tautan.
Perbaikan foto Kartu ikut dipertahankan.

| Bagian | Status terakhir yang telah diperiksa |
| --- | --- |
| **KOMANDO_MASTER live** | Tab `Pengurus` sudah memiliki **Link PWA** di kolom E dan opsi **Kasatgas, Wakasatgas, Satgas** pada dropdown Jabatan. Tautan membuka formulir Login yang ada. ID `K-2611-0002` tercatat sebagai Sekretaris di `Pengurus`, tetapi tidak ditemukan di kolom ID kedua tab Anggota saat diperiksa. Jabatan di Sheet tidak memberikan hak Admin atau Ketua. |
| **Apps Script live** | Menu **KOMANDO HUB** tersedia di script yang terikat ke KOMANDO_MASTER. Web App produksi **@30** (`MYBUILD-29NOV-V8-DAFTAR-PENGURUS`) lulus health check lewat PWA. Pendaftaran memakai password sesuai input. Pembuatan atau penggantian password Pengurus tetap memerlukan akses Drive Terbatas. Bookmarklet memakai draf yang disiapkan manual. |
| **Akun uji dan Login** | Admin uji tersedia di [staging lokal](http://127.0.0.1:3043/login), dengan ID `K-9912-0001` dan data fiktif. Jalankan ulang dengan `node scripts/staging-admin.cjs`. Login admin dan persetujuan bukti R2 telah diuji di browser. Login anggota lulus simulasi terpisah, tetapi staging ini hanya menyediakan akun admin. |
| **Iuran** | Screenshot live memperlihatkan `Iuran_Bike` berisi dua baris dan `Iuran_Car` kosong pada bagian yang terlihat. Baris iuran tidak membuat akun login. Temuan bukti November berstatus diverifikasi sementara centang November masih kosong belum direkonsiliasi. `TotalLunas` perlu disepakati sebagai jumlah bulan atau nominal. |
| **GitHub dan Vercel** | [PR #2](https://github.com/menala-Tech/komando-app/pull/2) masih draft pada commit `aa2ace5` pada pemeriksaan terakhir. Rilis langsung Vercel ini dibangun dari `d0f29b0` ditambah file frontend yang dirilis. Paket rilis belum ada di `main`. |

Pekerjaan berikutnya adalah mengecek toolbar di sesi editor, menguji kedua akun di staging, dan memeriksa eksekusi otomatis `Dashboard_Cache`. Catatan teknis ada di [CLAUDE.md](CLAUDE.md#status-lanjutan-codex--29-november-2026-wib).

## Quick Start

### Preview Mockup (lihat desain visual)
```bash
cd mockup
npx http-server -p 5174 -c-1
# buka http://localhost:5174
```
Atau dari Claude Code / Antigravity: pakai launch config `komando-mockup`.

### Preview Frontend (login aktual)
```bash
cd frontend
npm install
npm run dev -- --port 3042
```
Buka http://localhost:3042/login. Jika server lokal sudah berjalan, jangan jalankan server kedua.

### Backend GAS (referensi rilis)
```bash
cd backend
clasp push          # upload ke project GAS
clasp open-web      # buka URL Web App
```

## Pembaruan Login Lokal (28 November 2026 WIB)

Preview: [http://localhost:3042/login](http://localhost:3042/login). Tampilan di desktop berisi tujuh logo 3D, judul KOMANDO BATAM metalik, motto neon tanpa panel hitam, formulir kaca mengambang, dan foto Ketua dengan cahaya animasi di belakangnya. Pada HP, logo tampil 4+3 dan foto besar diganti badge kecil.

- Kode: [`frontend/app/login/page.tsx`](frontend/app/login/page.tsx) dan [`frontend/app/login/login-layout.css`](frontend/app/login/login-layout.css).
- Aset: [`frontend/public/images/komando-login/`](frontend/public/images/komando-login/) (tujuh PNG transparan) dan `frontend/public/images/ketua-umum-komando-dengan-nama.png`.
- Teruji di preview desktop 1440 px dan HP 390 px tanpa scroll horizontal. Pengecekan TypeScript lulus. Mode pengurangan animasi mematikan gerak cahaya. Tampilan desktop pendek belum diuji khusus.
- Perubahan hanya tampil di preview lokal. Autentikasi dan backend tidak diubah; login dengan kredensial dan deployment produksi belum diuji atau dijalankan. Rincian dan batas pekerjaan ada di [`CLAUDE.md`](CLAUDE.md#6-handoff-tampilan-login-28-november-2026-wib).

## Dokumentasi

- `CLAUDE.md` — instruksi untuk agen AI yang bekerja di repo ini
- `docs/ARSITEKTUR.md` — struktur spreadsheet, GAS actions, PWA routes
- `docs/RESOURCES.md` — ID Drive, Spreadsheet, URL deployment
- `docs/DEPLOY.md` — step-by-step deploy frontend + backend
- `docs/FLOWS.md` — alur pendaftaran, bayar, broadcast, verifikasi

## Checklist awal proyek (catatan historis)

- [x] Mockup visual (v2)
- [x] Workspace folder struktur
- [ ] Drive folder tree
- [x] Spreadsheet KOMANDO_MASTER (18 tab, termasuk Readme dokumentasi)
- [ ] GAS backend boilerplate
- [x] Frontend Next.js tersedia secara lokal
- [ ] Deploy Vercel + GAS


## Handoff UI Komando · 28 November 2026 WIB

- Implementasi lokal, bukan mockup: [Beranda](http://localhost:3042/anggota), [Kartu Digital](http://localhost:3042/anggota/kartu), Iuran, Bayar, Riwayat, Profil, popup pengingat, Admin, Ketua dan Minta Akses. Desain Login yang sudah disetujui dipertahankan.
- Sistem visual di `frontend/app/komando-ui.css` (diimpor root, aturan bertema dibatasi pada `.kc-shell`). Branding memakai emblem R2/R4, wordmark metalik dan dua peran huruf. Kanvas neon di halaman Anggota menggantikan latar krem, dan Beranda tidak lagi berada dalam panel besar. Tombol jeda disimpan lokal untuk halaman Anggota.
- Kartu Digital R2/R4: identitas, status, dan QR ditempatkan dalam satu kartu horizontal. Nilai QR tetap ID anggota, ukuran dasar 112 px dan margin empat modul. Sumber foto kartu tetap selfie kartu, terpisah dari foto profil. Jangan menyamakan keduanya tanpa permintaan.
- Uji browser lokal pada 1440 dan 390 px menggunakan profil fiktif dan respons API tiruan: keenam rute Anggota plus Admin, Ketua, Minta Akses dan Login termuat tanpa overflow halaman; variasi R4 dicek pada HP; dialog ditutup dengan Escape dan animasi bisa dijeda. TypeScript lulus. Uji tidak mencakup pemindaian QR dengan kamera, unggah ke Drive asli, transaksi, atau autentikasi produksi. Tidak ada deploy.


### Revisi Light dan emboss
Tema Light aktif dari `frontend/app/light.css`, diimpor setelah `emboss.css`. Bayangan emboss mengambil warna asli teks, termasuk status iuran dan keanggotaan. Animasi latar tetap ada. Kartu identitas mempertahankan warna R2/R4.
Foto stok hanya contoh di mode development untuk profil bertanda (TEST) atau halaman Anggota dengan ?foto=contoh. Demo tidak mengubah unggahan/foto tersimpan, kartu, atau data profil. Sumber foto: Tunde Visuals via Pexels, https://www.pexels.com/photo/a-man-in-blue-denim-button-up-jacket-9860362/ (https://www.pexels.com/license/).
