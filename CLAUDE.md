# CLAUDE.md — KOMANDO App (Workspace)

File ini dibaca otomatis agen AI yang membuka sesi di dalam
`D:\MENALA\CODEX\Workspace\komando-app\` atau sub-foldernya.
Aturan workspace ini melengkapi `D:\MENALA\CODEX\Workspace\CLAUDE.md`
(root ekosistem Menala).

---

## Status Codex · 1 Desember 2026 WIB (audit + sinkronisasi arsitektur)

- Audit baca-saja repo `komando-app` tuntas; laporan di
  [`docs/AUDIT-01-DES-2026.md`](docs/AUDIT-01-DES-2026.md) dan ARSITEKTUR.md ditulis ulang agar
  cocok dengan 19 tab + 35 action GAS aktual.
- `SHEET_SCHEMAS.Pengurus` dinaikkan ke 4 kolom (`ID Anggota, Jabatan,
  Password, Link PWA`); `SHEET_SCHEMAS.Antrean_Pengurus` ditambahkan.
  Owner sudah menambah 2 kolom baru tsb di tab Pengurus produksi +
  isi 3 baris data (K-2611-0001..0003).
- Keputusan backup: semua arsip tetap di dalam spreadsheet KOMANDO_MASTER
  (opsi B). Referensi `Komando/Backup_Iuran/` dihapus dari arsitektur;
  `backupAndPurgeBulanan` tidak lagi diharapkan menulis file ke Drive.
- 10 file legacy `backend/*.js` dihapus (clasp sudah `scriptExtensions: [".gs"]`).
- GAS live di deployment ID yang sama `AKfycbwehYdBY7i-…ycCFwfKuA` **@33**
  dengan build signature `MYBUILD-30NOV-V10-IURAN-NOMINAL`. Health check
  via Vercel proxy (`/api/gas` → GAS) mengembalikan signature baru.
- DEPLOY.md diperbarui: `setupAllSheets` hanya validasi + format
  header 19 tab wajib (tab disiapkan manual sebelum `setupAll`).

## Status lanjutan Codex · 29 November 2026 WIB

Bagian ini memperbarui status Git, GAS, dan akun uji yang dicatat pada handoff 28 November di bawah.

- **Rilis lengkap Vercel dan GAS:** domain produksi menunjuk `dpl_DLGENBV2s8zuSRzTgRCPm8jDWC12` (READY), dan GAS berada di `@30`. Build Vercel lulus. Pemeriksaan HTTP pada `/daftar`, `/admin`, `/ketua`, `/anggota/pengurus`, dan `/anggota/kartu` mengembalikan 200. Pemeriksaan proxy produksi mengembalikan `MYBUILD-29NOV-V8-DAFTAR-PENGURUS`. Pendaftaran dan persetujuan dengan penulisan data nyata belum diuji.
- **Izin Sheet:** akses publik KOMANDO_MASTER diwarisi dari folder induk. Sesuai arahan terbaru Owner, rilis dilanjutkan dengan izin dan lokasi Sheet saat ini. Form Daftar menjelaskan bahwa password disimpan sebagai teks di spreadsheet yang dapat dibaca lewat tautan. Pengaman lama untuk generator dan ganti password Pengurus tetap berlaku.

- **Rilis foto Kartu Anggota:** Vercel Production diarahkan ke `dpl_BP6v7pQyEYC5ijL9Wm4kTAdo6mh9`. Paket dibuat dari `d0f29b0` dengan perubahan tunggal pada `frontend/app/anggota/kartu/page.tsx`. Kartu memakai foto profil privat dari konteks anggota seperti halaman Profil. Build Vercel, pengecekan proxy GAS dan verifikasi alias produksi lulus. Perubahan ini belum dicatat di branch `main`, sehingga deployment berikutnya perlu membawa perbaikan ini agar tidak kembali ke perilaku lama.
- **Paket pendaftaran dan Pengurus yang dirilis:** Foto KTP opsional, selfie dan NIK tetap wajib, tombol mata tersedia untuk password dan konfirmasi, dan GAS menulis password persis sesuai input. Pengajuan anggota aktif masuk ke `Antrean_Pengurus`. Admin atau Ketua dapat meninjau tanpa mengubah role login. Tautan `/login?tujuan=pengurus` membuka ruang Pengurus bagi anggota. Jabatan Kasatgas, Wakasatgas, Satgas memakai logo Satgas. Admin memiliki tab Antrean, Verifikasi, Riwayat Bukti, Iuran, dan Pengurus. Simulasi backend dan browser lokal lulus.

- **Sheet live, sudah diverifikasi lewat pembacaan ulang:** `Pengurus!E1:E3` memuat header `Link PWA` dan dua tautan Login. Dropdown `Jabatan` mencakup Kasatgas, Wakasatgas, dan Satgas. `K-2611-0002` hanya ditemukan di `Pengurus`, bukan di kolom ID `Anggota_Bike` atau `Anggota_Car`. Tabel iuran dan tab Pengurus tidak membuat akun. Login memeriksa akun anggota aktif dan role server dari Config.
- **Riwayat GAS @29:** paket sebelumnya mengubah penyimpanan password Pengurus. Rilis @30 memakai deployment dan URL yang sama.
- **Penyimpanan password @29:** sesuai keputusan Owner, password baru disimpan sebagai teks di tab Anggota yang sesuai dan, untuk ID Pengurus, disalin ke kolom Password tab Pengurus. Format yang dibuat @28 tetap dikenali saat login. Generator memerlukan pemilik dan anggota aktif. Pembuatan atau penggantian password pengurus memerlukan akses Drive Terbatas. Simulasi sinkronisasi dan penolakan akses publik lulus. Reset password tidak dijalankan di produksi.
- **Bookmarklet:** [kode lokal](komando-hub-bookmarklet.txt) menerima draf yang sudah disiapkan. Simulasi memeriksa pembukaan draf chat individu dan penolakan input kosong. Draf otomatis dari Config dan daftar tunggakan serta uji pada WhatsApp Web aktual masih tertunda.
- **Uji yang benar-benar dijalankan:** `node scripts/test-sheet-schema.cjs` lulus, termasuk login fungsi GAS dengan fixture anggota dan admin, password salah, skema `No`, parser teks/Date, dan perutean iuran Bike/Car. `node --check` untuk `KomandoHub.gs` dan `git diff --check` lulus. Form Login lokal diperiksa di 1440 dan 390 px, dengan navigasi `/anggota` setelah respons API tiruan. Belum ada akun uji terpisah yang dibuat di Sheet produksi atau staging. Jangan jalankan `seedTestAnggota()` lama pada produksi karena menyasar ID yang sudah dipakai dan dapat mengubah password serta peran akun tersebut.
- **Git dan Vercel:** [PR #2](https://github.com/menala-Tech/komando-app/pull/2) masih draft pada `aa2ace5` pada pemeriksaan terakhir. Rilis langsung Vercel dibuat dari `d0f29b0` dengan file frontend yang diizinkan, bukan dari isi PR. File rilis belum masuk `main`. Pertahankan layout Login dan Ketua berdasarkan screenshot Owner.
- **Penjelasan sebelum rilis:** setiap kali akan push repo atau mengunggah maupun merilis GAS, jelaskan dalam bahasa sederhana apa yang dikirim, apakah hanya memperbarui PR/Preview atau juga versi live, dan dampaknya bagi pengguna serta Sheet. Untuk rilis produksi, sebutkan target dan minta persetujuan Owner sesuai aturan proyek.
- **Tindak lanjut:** uji menu, reset password, dan dua akun terpisah di staging. Buktikan trigger `Dashboard_Cache` dari riwayat eksekusi dan hasil Sheet. Konfirmasi arti `TotalLunas` serta cocokkan bukti November dengan pembayaran sebelum menyentuh centang produksi. Push GAS dan deployment produksi memerlukan persetujuan eksplisit Pak Bobby.

## 0. IDENTITAS

- **Nama komunitas:** Komunitas Andalan Driver Online (Komando) Batam
- **Motto:** "Tidak Harus Sedarah Untuk Bersaudara — Salam Satu Aspal"
- **Ketua Umum:** Feryandi Tarigan, S.H
- **Skala:** ~2.292 anggota (R2 Bike + R4 Car)
- **Iuran:** flat bulanan (nominal di tab `Config` spreadsheet, dapat diubah)

---

## 1. STRUKTUR FOLDER WORKSPACE

```
komando-app/
├── mockup/          — mockup visual PWA (HTML statis, untuk review desain)
├── frontend/        — PWA Next.js (anggota + admin + ketua, 3 role 1 codebase)
├── backend/         — Google Apps Script (clasp project, deploy ke Web App)
├── assets/          — logo, foto ketua (hasil background removal), ikon
├── docs/            — arsitektur, deploy, panduan admin
├── scripts/         — helper node scripts (seed config, build, dll)
└── .claude/         — launch.json untuk preview server
```

---

## 2. RESOURCE PRODUKSI (ID RESMI)

### 2.1 Drive
- **Parent folder:** `1FniSuPTI1DbnrUpt5LaaUfeOlclUpuZT`
- **Subfolder Komando:** (dibuat oleh skrip setup — isi `docs/RESOURCES.md`)

### 2.2 Spreadsheet Master
- **`KOMANDO_MASTER`** — ID dicatat di `docs/RESOURCES.md` setelah dibuat
- **18 tab** termasuk `Readme` (lihat `docs/ARSITEKTUR.md` bagian Sheet)

### 2.3 GAS Backend
- **Project:** `KOMANDO_GAS_BACKEND` (standalone, clasp-managed)
- **Deployment URL:** disimpan di tab `Config.gasWebAppUrl`

### 2.4 Repo & Hosting
- **GitHub:** `menala-Tech/komando-app` (private)
- **Vercel:** project `komando-app` di tim `rifim01-6153s-projects`
- **Domain:** `komando-batam.vercel.app` (alias Vercel; `komando-app.vercel.app` tidak tersedia di global namespace)

---

## 3. PRINSIP KERJA (sama dengan root CLAUDE.md)

- **Jujur:** cek file sebelum klaim, akhiri jawaban dengan yang BELUM DIUJI
- **Keselamatan uang:** flow pembayaran = verifikasi manual admin (bukan auto)
- **Ponytail:** patch terkecil, tidak ada abstraksi "untuk nanti"
- **Config live:** nominal iuran, nomor WA, template, link grup — semua di
  tab `Config` sheet, bukan hardcoded di PWA

---

## 4. ALUR KERJA

1. **Design review:** edit `mockup/index.html` → preview via launch "komando-mockup"
2. **Frontend:** implement di `frontend/` mengikuti mockup
3. **Backend:** tulis di `backend/*.gs` → `clasp push` → test di editor GAS
4. **Deploy:** Vercel auto-deploy dari push ke `main` + manual deploy GAS
5. **Config:** edit sel di tab `Config` spreadsheet (live, tanpa redeploy)

---

## 5. SPESIFIKASI ADA DI MANA

- **Arsitektur lengkap:** `docs/ARSITEKTUR.md`
- **Flow user:** `docs/FLOWS.md`
- **Deploy step-by-step:** `docs/DEPLOY.md`
- **Bookmarklet admin:** `docs/BOOKMARKLET.md`
- **Daftar resource (ID Drive, Spreadsheet, URL):** `docs/RESOURCES.md`

Dokumen di atas dibuat progresif sesuai kemajuan implementasi. Kalau belum ada,
tanya owner atau cek riwayat sesi.

---

## PASSWORD ANGGOTA — PLAINTEXT TERSINKRON (28 NOV 2026)

Keputusan owner: skema kredensial mencontoh PIN di PWA Menala Isi-Saldo.
- Kolom `PasswordHash` di tab `Anggota_Bike/Car` diganti menjadi `Password`
  plaintext di kolom J (index 9). Satu file migration helper
  `migrasiPasswordKePlaintext_()` rename header + reset isi yang terlihat
  seperti hash (base64 ≥40 char) ke `K12345`.
- Password awal setiap calon yang menyelesaikan form daftar = `K12345`.
  Form `/daftar?token=…` tidak lagi minta password. Anggota wajib ganti
  via menu Profil setelah login pertama.
- Perubahan password dari PWA (`gantiPassword`) menulis plaintext langsung
  ke kolom J sehingga sheet = source of truth; admin bisa lihat/reset dari
  tab.
- **DEPENDENCY WAJIB**: spreadsheet `KOMANDO_MASTER` HARUS Restricted
  (hanya owner + writer eksplisit). Kalau sharing `anyoneWithLink: reader`
  masih aktif, siapa saja yang punya link spreadsheet bisa lihat password
  semua anggota. Jalankan action `kunciSpreadsheet` setelah deploy GAS.
- Fungsi `hashPassword_` dan `setupSalt` disisakan sebagai no-op/compat,
  tidak lagi dipanggil di jalur login/daftar/gantiPassword.

Aktivasi: setelah `clasp push + deploy`, admin/ketua panggil action
`kunciSpreadsheet` lalu `migrasiPasswordKePlaintext` sekali. Smoke test
login K-2611-0001 dengan password baru `K12345` sebelum umumkan ke anggota.

## 6. HANDOFF TAMPILAN LOGIN (28 NOVEMBER 2026 WIB)

**Status: sudah diterapkan di preview lokal, belum dipublikasikan.** Buka [login lokal](http://localhost:3042/login). Ini perubahan presentasi saja. Jangan anggap sudah di-commit atau di-deploy, dan jangan deploy tanpa arahan owner.

- Sumber tampilan terkini: [`frontend/app/login/page.tsx`](frontend/app/login/page.tsx) dan [`frontend/app/login/login-layout.css`](frontend/app/login/login-layout.css). Halaman mengimpor stylesheet tersebut langsung. Jangan mengembalikan layout lama dari `globals.css` atau `mockup/`. Pernah terjadi JSX baru termuat tanpa kelas CSS yang cocok sehingga konten menumpuk di kiri; cek kelas yang benar dan stylesheet yang benar-benar termuat di browser saat regresi.
- Urutan desktop: tujuh logo 3D transparan, judul KOMANDO metalik miring dan BATAM biru, motto, lalu formulir. Logo desktop satu baris dan HP dua baris 4+3. Urutannya: Media Center Komando, Komando R2 (motor), Komando R4 (mobil), IR Lawyers, Srikandi Komando, Komando Peduli, Satgas Komando. Sumber logo: `assets/Logo-PWA-Komando/login-3d/`; file yang dilayani browser: `frontend/public/images/komando-login/`.
- Motto adalah teks HTML: `Tidak Harus Sedarah Untuk Bersaudara` dan `SALAM SATU ASPAL`, dengan aksen garis neon. Jangan pasang kembali gambar `motto-banner.webp` untuk login. File lama tidak dihapus.
- Formulir tetap di tengah, tanpa kotak pembungkus. Field ID/Password bergaya kaca biru mengambang, tombol MASUK merah muda/jingga, dengan latar biru–ungu neon. Fokus keyboard tetap terlihat.
- Desktop (mulai 1080 px): foto Ketua di kanan, dekat formulir tanpa tumpang tindih. Lebar 390 px pada viewport 1440 px, nama dan jabatan menyatu di PNG. Wajib tetap utuh. Cahaya biru/ungu/merah muda bergerak di belakang foto tanpa kilatan; pada `prefers-reduced-motion: reduce` animasi mati. Pada layar sempit gunakan badge Ketua kecil saja. Foto: `frontend/public/images/ketua-umum-komando-dengan-nama.png`, sumbernya di `assets/Logo-PWA-Komando/`.
- Verifikasi sesi: preview lokal desktop 1440 px dan HP 390 px, semua logo termuat, motto dan formulir di tengah, tanpa scroll horizontal; posisi foto dan nama utuh; animasi desktop aktif dan mode reduce menonaktifkannya. TypeScript `tsc --noEmit --incremental false` lulus pada revisi dengan foto dan animasi. CSS setelahnya menambah cadangan tinggi untuk desktop pendek; viewport desktop pendek belum diuji khusus.
- `handleSubmit`, autentikasi, GAS/API, sesi, dan tautan bantuan tidak diubah; login dengan kredensial, build/deploy produksi, serta integrasi backend tidak diuji pada sesi desain ini. Jika melanjutkan visual, batasi perubahan ke `/login` dan uji lagi desktop/HP tanpa mengirim formulir.



## Handoff UI Komando · 28 November 2026 WIB

- Implementasi lokal, bukan mockup: [Beranda](http://localhost:3042/anggota), [Kartu Digital](http://localhost:3042/anggota/kartu), Iuran, Bayar, Riwayat, Profil, popup pengingat, Admin, Ketua dan Minta Akses. Desain Login yang sudah disetujui dipertahankan.
- Sistem visual di `frontend/app/komando-ui.css` (diimpor root, aturan bertema dibatasi pada `.kc-shell`). Branding memakai emblem R2/R4, wordmark metalik dan dua peran huruf. Kanvas neon di halaman Anggota menggantikan latar krem, dan Beranda tidak lagi berada dalam panel besar. Tombol jeda disimpan lokal untuk halaman Anggota.
- Kartu Digital R2/R4: identitas, status, dan QR ditempatkan dalam satu kartu horizontal. Nilai QR tetap ID anggota, ukuran dasar 112 px dan margin empat modul. Sumber foto kartu tetap selfie kartu, terpisah dari foto profil. Jangan menyamakan keduanya tanpa permintaan.
- Uji browser lokal pada 1440 dan 390 px menggunakan profil fiktif dan respons API tiruan: keenam rute Anggota plus Admin, Ketua, Minta Akses dan Login termuat tanpa overflow halaman; variasi R4 dicek pada HP; dialog ditutup dengan Escape dan animasi bisa dijeda. TypeScript lulus. Uji tidak mencakup pemindaian QR dengan kamera, unggah ke Drive asli, transaksi, atau autentikasi produksi. Tidak ada deploy.


### Revisi Light dan emboss
Tema Light aktif dari `frontend/app/light.css`, diimpor setelah `emboss.css`. Bayangan emboss mengambil warna asli teks, termasuk status iuran dan keanggotaan. Animasi latar tetap ada. Kartu identitas mempertahankan warna R2/R4.
Foto stok hanya contoh di mode development untuk profil bertanda (TEST) atau halaman Anggota dengan ?foto=contoh. Demo tidak mengubah unggahan/foto tersimpan, kartu, atau data profil. Sumber foto: Tunde Visuals via Pexels, https://www.pexels.com/photo/a-man-in-blue-denim-button-up-jacket-9860362/ (https://www.pexels.com/license/).

## Handoff Ketua dan Regresi Iuran · 28 November 2026 WIB

- `/ketua` lokal menyambungkan daftar calon ke `listAntrean`, konfirmasi ke jalur Admin `konfirmasiAntrean`, penolakan ke `reviewCalon`, acara aktif dan form poster, serta daftar/tambah/edit peraturan. Ketua hanya melihat tautan/draf WA; tidak ada pembukaan WA otomatis. Server tetap memeriksa role dari sesi.
- `reviewCalon_` menolak hanya calon berstatus `MENUNGGU_REVIEW`, mengunci perubahan, menghapus token/expiry, mencatat `DITOLAK`, dan menolak pemrosesan ulang. `updatePeraturan_` memvalidasi isi dan nomor, menolak nomor ganda, dan hanya memperbarui nomor yang ditemukan tepat satu kali.
- Form acara menerima PNG/JPEG/WebP sampai 5 MB, memvalidasi isi gambar dan tanggal, hanya menambah baris ke skema `Acara`, serta menggunakan folder Drive `Komando/Acara` yang sudah ada. Pemeriksaan Drive baca-saja menemukan folder tersebut kosong dan sharing bawaan “anyone with the link” sebagai reader; kode tidak mengubah sharing. Unggah ke Drive nyata belum dijalankan.
- Parser periode bukti bersama `parseBulanBukti_` menerima teks seperti `November 2026` dan sel `Date` lama untuk daftar pending, verifikasi, dan riwayat. Simulasi lokal memastikan Bike menulis ke `Iuran_Bike`, Car ke `Iuran_Car`, dan keduanya mencentang kolom bulan yang sesuai.
- Source GAS yang dilacak oleh `clasp status` adalah `.gs`; pasangan `.js` berbeda dan tidak dilacak/dipush. `clasp deployments` mencantumkan versi `@13` (parser Date fallback) serta deployment `@HEAD`. Spreadsheet live yang diberikan memiliki `Config.gasWebAppUrl` kosong. Pemeriksaan internal terhadap ID di env lokal mencocokkan proxy preview lokal dengan @13; ID URL tidak ditampilkan. Action `health` lewat proxy merespons HTTP 200. Env Vercel/produksi belum diperiksa sehingga deployment produksi belum teridentifikasi. Tidak ada `clasp push` atau deploy pada sesi ini.
- Verifikasi lokal: TypeScript lulus; `npx next build --webpack` lulus; package tidak menyediakan script lint. UI diuji dengan API tiruan pada desktop 1440 px dan HP 390 px tanpa overflow. Simulasi mencakup akses role admin yang diarahkan keluar dari `/ketua`, calon terima/tolak, aksi ganda (satu request), kegagalan API, tambah/edit peraturan, form poster acara, Keuangan gagal lalu pulih melalui retry, serta regresi `/admin`, `/anggota/bayar`, `/anggota/riwayat` dengan data Bike/Car dan periode teks/Date. Tidak ada transaksi atau perubahan Sheet/Drive produksi.
- Screenshot lokal: [`docs/handoff/ketua-desktop.png`](docs/handoff/ketua-desktop.png), [`docs/handoff/ketua-mobile.png`](docs/handoff/ketua-mobile.png). Preview mencatat 404 ikon `/icon-192.png` pada manifest; belum diperbaiki dalam scope ini.
- Revisi foto Ketua 28 Nov: ukuran desktop `.ketua-avatar` dinaikkan dari batas 90 px menjadi clamp 140–190 px; HP dibatasi 260 px. Visual diperiksa pada viewport 1440×900 dan 375 px; screenshot `docs/handoff/ketua-desktop-foto-besar.png` dan `docs/handoff/ketua-mobile-foto-besar.png` memakai data API simulasi. Typecheck dan build webpack lulus setelah revisi CSS.
- Source terbaru `/ketua` memiliki tab `Keuangan` dan `KeuanganKetua.tsx`, yang muncul saat sesi berlangsung setelah pembacaan awal. `getRiwayatKetua_` kini membaca tab `Keuangan`, membatasi role `ketua`, dan menghitung ringkasan bulan pilihan. Simulasi lokal dengan mock memastikan filter bulan, penghitungan masuk/keluar, parsing tanggal `Date`/teks dalam WIB, baris invalid terhitung terlewati, penolakan role lain, serta error/retry di UI. Implementasi GAS aktual tetap perlu diuji di staging.
- Checkout lokal ini tidak memiliki metadata Git, sehingga branch, commit, dan diff terhadap basis sebelumnya tidak dapat diverifikasi. Screenshot handoff terdahulu tidak ditemukan; screenshot di atas dibuat dari preview lokal dengan data tiruan.
- Follow-up baca-saja 28 Nov: spreadsheet yang diberikan teridentifikasi sebagai `KOMANDO_MASTER`; metadata menunjukkan tab `Config`, `Keuangan`, `Peraturan`, `Acara`, `Pengurus`, dan tab lain yang diperlukan backend. Nilai `Config.gasWebAppUrl` kosong. `clasp deployments` tetap mencantumkan @13 dan @HEAD, tetapi deployment yang melayani URL produksi belum dapat dipastikan dari konfigurasi ini. Tidak ada data operasional yang dibaca selain rentang Config!A1:B40, dan tidak ada perubahan Sheet atau deploy.
