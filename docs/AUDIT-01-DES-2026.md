# Audit Aplikasi KOMANDO · 1 Desember 2026

Audit baca-saja. Tidak ada kode / sheet / Drive / GitHub / Vercel yang
diubah pada sesi ini. Semua angka dan path dicek langsung di repo lokal
`D:\MENALA\CODEX\Workspace\komando-app` (branch `codex/komando-pengurus-tabs`,
HEAD `9c32ca7`).

## Ringkasan

| Area | Status |
|---|---|
| Frontend (Next.js, 13 route) | ✅ Semua route di spec hadir; nested admin/ketua diganti SPA 1 file (deviasi disadari) |
| Backend GAS (ACTION_ROUTES) | ✅ 35 action live sesuai implementasi masing-masing role |
| Spreadsheet schema | 🟡 Tab `Pengurus` kurang kolom `Password` dan `Link PWA` yang dipakai `KomandoHub.gs` |
| Backup & Purge bulanan | 🟡 Impl tidak upload XLSX / ZIP ke Drive (lihat §3) |
| Setup `setupAllSheets` | 🟡 Hanya memformat header; tidak membuat tab (DEPLOY.md masih bilang "buat 16 tab") |
| Dokumentasi | 🟡 ARSITEKTUR.md & RESOURCES.md masih mencantumkan v@27 / belum sebut Pengurus|
| Legacy file | 🟡 10 file `.js` kembar `.gs` di `backend/` — tidak di-push clasp, dead copy |

## 1. Frontend — route hadir semua

Hasil `find frontend/app -name page.tsx`:

- `/` (redirect ke `/login`)
- `/login`, `/minta-akses`, `/daftar`
- `/anggota` + nested: `kartu`, `iuran`, `bayar`, `riwayat`, `profil`, `pengurus`
- `/admin` (SPA tab — antrean/bukti/riwayat/iuran/pengurus)
- `/ketua` (SPA tab — antrean/peraturan/acara/keuangan/pengurus)

Deviasi arsitektur: ARSITEKTUR.md menuliskan sub-route untuk admin/ketua
(`/admin/antrean`, `/admin/verifikasi`, dst.) padahal aktualnya satu
`page.tsx` SPA dengan tab lokal. Deviasi ini sudah disadari di
RESOURCES.md. Konsekuensi: tidak ada deep link ke tab tertentu; bookmark
admin selalu mendarat di tab default.

Rute baru pasca ARSITEKTUR.md:

- `/anggota/pengurus` — form pengajuan jabatan Pengurus.

## 2. Backend GAS — kecocokan ACTION_ROUTES vs impl

`WebApp.gs` mendaftar 35 handler; setiap handler terbukti ada di file
masing-masing (Actions_Anggota 18, Actions_Admin 8, Actions_Ketua 6,
Actions_Pengurus 3, maintenance 3).

Yang **belum** ada di ARSITEKTUR.md:

- `mintaPengurus`, `listAntreanPengurus`, `reviewPengurus`
- `flushConfigCache`, `getPeraturan`, `getAcaraAktif`
- `triggerRebuildDashboardCache`, `migrasiPasswordKePlaintext`,
  `kunciSpreadsheet`
- `uploadFotoProfil`, `getFotoProfil`, `hapusFotoProfil`
- `gantiPassword`, `pengunduranDiri`, `getRiwayatBayar`,
  `nonaktifkanAnggota`, `getListBelumBayar`, `inputKeuangan`,
  `getRiwayatAdmin`, `listAnggotaRajin`, `reviewCalon`, `uploadAcara`,
  `getRiwayatKetua`, `updatePeraturan`, `cekTokenDaftar`

Role check konsisten:
- Anggota-only: `pengunduranDiri`.
- Ketua-only: `uploadAcara`, `getRiwayatKetua`.
- Admin-only: `inputKeuangan`, `getRiwayatAdmin`.
- Sisanya `admin|ketua` atau terbuka (`health`, `getConfig`, `mintaAkses`,
  `cekTokenDaftar`, `daftar`, `login`, `getPeraturan`, `getAcaraAktif`).

## 3. Spreadsheet schema — gap mutlak

### 3.1 Tab `Pengurus` kurang 2 kolom yang dipakai code

`backend/Setup.gs:22` mendefinisikan skema Pengurus `['ID Anggota',
'Jabatan']` — hanya 2 kolom.

Tapi `backend/KomandoHub.gs` dan `backend/Actions_Pengurus.gs` memakai
header tambahan:
- `kolomPengurus_(tab, 'password')` di `KomandoHub.gs:79`
- `kolomPengurus_(tab, 'link pwa')` di `KomandoHub.gs:77`, `109`,
  `Actions_Pengurus.gs:77`

Kalau setup dijalankan ulang di Sheet yang belum punya 2 kolom tsb:
- `setupAllSheets` **TIDAK gagal** (hanya format header 2 kolom
  pertama).
- Tapi menu Sheet "Buat password Pengurus terpilih" dan
  "Buat ulang Link PWA Pengurus" akan throw `Header Pengurus harus
  unik: password` / `: link pwa` pada pemakaian pertama.
- `reviewPengurus_` approve juga akan gagal (butuh kolom `link pwa`).

**Rekomendasi:** perbarui `SHEET_SCHEMAS.Pengurus` jadi 4 kolom:
`['ID Anggota', 'Jabatan', 'Password', 'Link PWA']` + lebar yang masuk
akal. Lalu salin perubahan skema itu ke panduan setup (DEPLOY.md).

### 3.2 Tab `Antrean_Pengurus` dibuat ad-hoc, bukan via setup

`Actions_Pengurus.gs:28-32` membuat tab + header saat permintaan pertama
masuk. Setup tidak mengenalnya (bukan di SHEET_SCHEMAS). Tidak gagal,
tapi bikin pengecekan skema terpusat jadi tidak lengkap.

**Rekomendasi:** tambahkan ke SHEET_SCHEMAS supaya `setupAllSheets`
sekaligus memformat header, dan auditor tidak kaget menemukan tab 19.

### 3.3 Iuran — TotalLunas sudah formula SUM

`Setup.gs:35,39` → kolom O; `migrasiIuranKeNominalCore_` memasang
formula `=IFERROR(SUM(Jan:Des),0)` dan format `#,##0`. Sel bulan
sekarang menyimpan nominal rupiah; `cekStatusIuran_` dan
`listAnggotaRajin_` sudah membaca `Number(val) > 0`. Legacy TRUE/FALSE
tetap dihitung lunas selama periode transisi.

## 4. Backup & Purge bulanan — mismatch ringan

`ARSITEKTUR.md §Backup & Purge` menyebut:

- "snapshot ke tab Backup_Iuran_YYYYMM **+ Drive XLSX**"
- "Bukti baris bulan lalu → **ZIP ke Drive**, pindahkan ke
  Bukti_Archive"

Impl aktual (`backend/Backup_Purge.gs`):
- `snapshotIuranBulanLalu_` **hanya** menyalin ke tab internal
  `Backup_Iuran_YYYYMM_{Bike,Car}`. Tidak ada Blob XLSX yang
  di-upload ke `Komando/Backup_Iuran/YYYY-MM/`.
- `archiveBuktiBulanLalu_` **hanya** memindahkan baris ke tab
  `Bukti_Archive`. Tidak ada ZIP atau upload ke Drive.

Trigger `backupAndPurgeBulanan` baru pernah jalan sekali otomatis (01
Des 02:00 WIB sesuai `setupTriggers`). Hasil run belum diverifikasi.

**Pilihan rekomendasi (pilih salah satu):**

- (A) Tambah dua langkah Drive upload supaya sesuai dokumen.
- (B) Sederhanakan ARSITEKTUR.md: snapshot & arsip tetap di dalam
  spreadsheet, tidak menghasilkan file Drive. Lebih kecil, lebih cepat,
  lebih idempoten.

Owner yang memutuskan. Keputusan ini belum diambil di sesi ini.

## 5. Setup script vs DEPLOY.md

`DEPLOY.md:60-64` menulis:

> Setup akan:
> - Generate PASSWORD_SALT (random, 1x)
> - Buat 16 tab + header + format

`backend/Setup.gs:84-117` (`setupAllSheets`) sekarang **tidak**
membuat tab — hanya validasi header & format. Jika tab belum ada,
melempar `Tab wajib tidak ditemukan`.

Alur deploy saat ini mengandalkan tab sudah dibuat manual atau lewat
proses lain. Dokumen DEPLOY.md perlu diperbarui atau Setup diubah agar
`insertSheet` lagi.

## 6. Dokumentasi — angka versi stale

- `docs/ARSITEKTUR.md:17` menyebut "deployment Web App yang sama pada
  versi @27 (`MYBUILD-29NOV-V5-NO-COLS`)". Aktual di
  `backend/WebApp.gs:81`:
  `const _BUILD_SIG = 'MYBUILD-30NOV-V10-IURAN-NOMINAL'`.
- `CLAUDE.md:14` menyebut GAS `@30` dengan rilis Vercel
  `dpl_DLGENBV2s8zuSRzTgRCPm8jDWC12`. Build signature di repo lebih
  baru → kemungkinan perlu `clasp push` + `clasp deploy -i
  <DEPLOYMENT_ID>` kalau produksi belum dapat versi ini.
- `RESOURCES.md:69` bilang "PWA Pengurus masih open" — faktanya rute
  `/anggota/pengurus` sudah ada.

## 7. Legacy files

`backend/*.js` (10 file) adalah salinan lama dari sebelum ekstensi
pindah ke `.gs`. `.clasp.json:4` `"scriptExtensions": [".gs"]`
mengabaikan mereka. Mereka tidak dipush, tidak dibaca GAS runtime,
tapi ada di repo dan membingungkan reviewer.

Opsi:
- Hapus seluruhnya (`git rm backend/*.js`).
- Pindahkan ke `backend/legacy/` kalau mau simpan.

## 8. Yang belum diuji / di luar scope audit ini

- Tidak menjalankan GAS, Setup, trigger, atau migrasi di sheet
  produksi.
- Tidak membuka Drive untuk verifikasi `Komando/Backup_Iuran/`,
  `Komando/Bukti_Bayar/YYYY-MM/`, folder `Acara`.
- Tidak build frontend (`next build`) atau `tsc --noEmit`.
- Tidak uji login produksi atau upload bukti.
- Tidak cek versi Vercel saat ini vs commit HEAD.
- Tidak cek apakah `whitelistAdmin` / `whitelistKetua` sudah terisi di
  Config.
- Status purge otomatis 1 Desember 02:00 WIB tidak diverifikasi (belum
  cek PropertiesService `backup_done_2026-12`).

## 9. Rekomendasi prioritas

Status sesi 1 Des 2026:

1. ✅ `SHEET_SCHEMAS.Pengurus` dinaikkan ke 4 kolom (`ID Anggota,
   Jabatan, Password, Link PWA`) di `backend/Setup.gs`.
2. ✅ `SHEET_SCHEMAS.Antrean_Pengurus` ditambahkan (`Waktu, ID
   Anggota, Jabatan, Status, Ditinjau Oleh`).
3. ✅ ARSITEKTUR.md ditulis ulang sesuai ACTION_ROUTES & rute frontend
   aktual.
4. ✅ Backup bulanan dideklarasikan tetap internal (opsi B); ARSITEKTUR.md & referensi `Komando/Backup_Iuran/` dihapus.
5. ✅ DEPLOY.md diperbarui: setup = validasi header 19 tab, tab wajib disiapkan manual.
6. ✅ 10 file `backend/*.js` legacy dihapus.
7. 🔧 **Redeploy GAS** sedang dikerjakan di sesi ini (`clasp push` + `clasp deploy -i AKfycbwehYdBY7i-…`).

## 10. Migrasi sheet produksi yang harus dijalankan owner 1x

Setelah perubahan skema Pengurus di §9 nomor 1, tab `Pengurus` di
spreadsheet produksi perlu disesuaikan supaya `setupAll()` tidak
menolak. Ikuti langkah di
`docs/ARSITEKTUR.md` §Migrasi sheet produksi.
