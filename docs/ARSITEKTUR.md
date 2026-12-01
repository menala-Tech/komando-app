# Arsitektur KOMANDO App

> Dokumen ini adalah SSOT arsitektur tunggal. Setiap perubahan struktural
> (tab baru, action baru, route baru, trigger baru) wajib mengubah file
> ini di commit yang sama. Lihat `docs/AUDIT-01-DES-2026.md` untuk gap
> yang ditemukan terakhir dan rekomendasinya.

## Overview

```
┌─────────────┐   HTTPS POST   ┌──────────────┐   openById   ┌──────────────┐
│  PWA Next   │ ─────────────▶ │ GAS Web App  │ ───────────▶ │ KOMANDO_     │
│  (Vercel)   │ ◀───────────── │ (10 .gs)     │ ◀─────────── │ MASTER (19+) │
└─────────────┘                └──────┬───────┘              └──────┬───────┘
    /api/gas                          │ DriveApp                     │
    proxy server                      ▼                              │
                               ┌──────────────┐                      │
                               │ Drive folder │  ◀───── seed init ───┘
                               │ Komando/     │
                               └──────────────┘
```

**1 PWA Next.js (3 role) + 1 GAS Web App + 1 Spreadsheet (KOMANDO_MASTER) + 1 Drive root folder.**

## Build & deployment aktual (per repo)

| Area | Nilai |
|---|---|
| Build signature GAS (HEAD) | `MYBUILD-30NOV-V10-IURAN-NOMINAL` (`backend/WebApp.gs`) |
| Deployment GAS dikunci | ID `AKfycbwehYdBY7i-…ycCFwfKuA` (jangan buat new deployment tiap push) |
| Spreadsheet ID | `1_bqx3lfxyqNGbQDBnl8ql2jct_uYx6UBEYVOVKXllQY` (`backend/Helpers.gs`) |
| Drive root ID | `1ork8m42BXRt_lthsf98ggb5bJfm6Go-B` (`Config.driveKomandoFolderId`) |
| Frontend | `komando-batam.vercel.app` (alias Vercel; `komando-app.vercel.app` ditempati akun lain) |
| Env wajib Vercel | `GAS_WEB_APP_URL` (server-side, tidak di-expose ke browser) |

## Tab Spreadsheet KOMANDO_MASTER (19+1 dinamis)

| # | Tab | Kolom data | Fungsi |
|---|---|---|---|
| 1 | `Readme` | — | Panduan tab dan cara memakai spreadsheet (tidak dipakai code) |
| 2 | `Config` | Key, Value, Keterangan | Key-value settings — editable live |
| 3 | `Antrean` | Timestamp, RequestId, Nama, Wa, Jenis, TokenDaftar, Expiry, Status | Calon anggota menunggu review admin/ketua |
| 4 | `Pengurus` | ID Anggota, Jabatan **(butuh juga: Password, Link PWA — lihat §Gap)** | Mapping jabatan display + sumber Password Pengurus + rich-text Link PWA |
| 5 | `Antrean_Pengurus` | Waktu, ID Anggota, Jabatan, Status, Ditinjau Oleh | Antrean permintaan jabatan Pengurus (dibuat dinamis oleh `mintaPengurus_`) |
| 6 | `Anggota_Bike` | ID, Nama, NIK, WA, Alamat, TglLahir, PlatMotor, FotoKTP_URL, FotoSelfie_URL, Password, Status, TglGabung, FotoProfil_URL | Driver R2 aktif |
| 7 | `Anggota_Car` | sama (PlatMobil) | Driver R4 aktif |
| 8 | `Iuran_Bike` | ID, Nama, Jan..Des (nominal Rp), TotalLunas (=SUM) | Grid 12 bulan × anggota R2; sel = nominal, bukan checkbox |
| 9 | `Iuran_Car` | sama | Grid 12 bulan × anggota R4 |
| 10 | `Bukti` | Timestamp, ID, Nama, Jenis, Bulan (teks "Nov 2026"), Nominal, Bukti_URL, Status, VerifiedBy, VerifiedAt, Catatan, BuktiID | Log upload bukti (60 hari aktif) |
| 11 | `Keuangan` | Tanggal, Jenis, Kategori, Nominal, Keterangan, DiinputOleh | Pemasukan + pengeluaran komunitas |
| 12 | `Peraturan` | No, Judul, Isi, UpdatedAt, UpdatedBy | Peraturan komunitas, editable dari PWA Ketua |
| 13 | `Acara` | Judul, GambarURL, TglMulai, TglSelesai, UploadedBy, Aktif | Poster acara + rentang tayang popup |
| 14 | `Log` | Timestamp, Aktor, Aksi, Target, Detail | Audit semua aksi |
| 15 | `Token` | Token, IdAnggota, Role, Expiry, CreatedAt | Session TTL 7 hari |
| 16 | `Dashboard_Cache` | Key, Value | Snapshot stat yang di-rebuild per jam |
| 17 | `Arsip_Anggota` | ID, Nama, Jenis, TglGabung, TglKeluar, Alasan, SnapshotData | Anggota NONAKTIF/KELUAR >30 hari |
| 18 | `Bukti_Archive` | (= Bukti tanpa BuktiID) | Bukti >1 bulan |
| 19 | `Log_Archive` | (= Log) | Log >90 hari |
| + | `Backup_Iuran_YYYYMM_Bike/Car` | copy tab iuran | Dibuat dinamis tiap tgl 1 oleh `snapshotIuranBulanLalu_` (snapshot bulan lalu) |

Kolom fisik `No` opsional di baris pertama setiap tab. `backend/Helpers.gs::getSheet_()` otomatis memberi view logis yang melewati kolom itu sehingga indeks kolom pada code tidak bergeser. Nomor di-renumber setelah `delete`/`clear` via `renumberDisplayNo_`.

Iuran: sel bulan menyimpan **nominal rupiah**; `TotalLunas` di kolom O diisi formula `=IFERROR(SUM(Jan:Des),0)`. Legacy TRUE/FALSE tetap dibaca lunas selama transisi.

## Drive layout

```
Parent folder owner (dinamai "Projek Administrasi 2026")
└── Komando/   (ID 1ork8m42BXRt_lthsf98ggb5bJfm6Go-B)
    ├── Spreadsheet/           → KOMANDO_MASTER
    ├── Foto_Anggota/
    │   ├── KTP/    (fallback ke Foto_KTP)
    │   └── Selfie/ (fallback ke Foto_Selfie)
    ├── Foto_Profil/            → foto pribadi pasca-login
    ├── Bukti_Bayar/YYYY-MM/    → bukti bayar aktif
    ├── Acara/                  → poster acara (upload lewat PWA Ketua)
    └── Aset/                   → logo + foto ketua
```

Subfolder diresolve dinamis via `getKomandoSubfolder_(path)` dengan
cache 1 jam. Fungsi ini tidak membuat folder baru — folder harus
sudah ada di Drive.

## PWA Routes (Next.js 16 app router)

```
/                         → redirect ke /login
/login                    → form ID + password
/minta-akses              → form minta akses (nama + WA + jenis)
/daftar?token=…           → form daftar (butuh token dari antrean, 7 hari)
/anggota                  → beranda dengan ringkasan iuran
/anggota/kartu            → kartu digital + QR
/anggota/iuran            → grid 12 bulan tahun berjalan
/anggota/bayar            → form upload bukti
/anggota/riwayat          → history upload sendiri
/anggota/profil           → data diri + ganti password + pengunduran diri
/anggota/pengurus         → form ajukan jabatan Pengurus
/admin                    → SPA 5 tab (Antrean, Verifikasi, Riwayat, Iuran, Pengurus)
/ketua                    → SPA 5 tab (Antrean, Peraturan, Acara, Keuangan, Pengurus)
```

Deviasi dari rencana awal: admin/ketua awalnya direncanakan nested
route. Aktual: masing-masing 1 `page.tsx` SPA dengan tab lokal. Tidak
ada deep link ke tab tertentu.

## Peta Action GAS (`WebApp.gs::ACTION_ROUTES`)

Request format:
```json
{ "action": "...", "sessionToken": "...optional...", "payload": { ... } }
```
Respon selalu `{ ok: boolean, data?, error? }`.

### Terbuka (tanpa session)
`health`, `getConfig`, `flushConfigCache`, `mintaAkses`, `cekTokenDaftar`, `daftar`, `login`, `getPeraturan`, `getAcaraAktif`

### Anggota (role: anggota|admin|ketua)
`getProfil`, `uploadFotoProfil`, `getFotoProfil`, `hapusFotoProfil`, `uploadBukti`, `cekStatusIuran`, `gantiPassword`, `getRiwayatBayar`, `mintaPengurus`

### Anggota-only
`pengunduranDiri`

### Admin & Ketua
`listAntrean`, `konfirmasiAntrean`, `listBuktiPending`, `verifyBukti`, `nonaktifkanAnggota`, `getListBelumBayar`, `listAntreanPengurus`, `reviewPengurus`, `reviewCalon` (tolak), `listAnggotaRajin`, `getDashboard`, `updatePeraturan`

### Admin-only
`inputKeuangan`, `getRiwayatAdmin`

### Ketua-only
`uploadAcara`, `getRiwayatKetua`

### Maintenance (admin|ketua, dari PWA atau editor)
`triggerRebuildDashboardCache`, `migrasiPasswordKePlaintext`, `kunciSpreadsheet`

## Autentikasi & Role

- Login (`Auth.gs::login_`) match password plaintext di kolom J tab
  `Anggota_Bike`/`Anggota_Car`. Password lama berformat
  `hmac-sha256:…` masih diterima (pengguna lama dari rilis @28).
- Role ditentukan di login dari `Config.whitelistKetua` /
  `Config.whitelistAdmin`. Anggota yang tidak di whitelist → role
  `anggota`.
- Role `Pengurus` di tab `Pengurus` murni **label jabatan** untuk
  tampilan kartu/profil; tidak memengaruhi autentikasi.
- Session TTL 7 hari (`Auth.gs::SESSION_TTL_DAYS`). Token di tab
  `Token`. `revokeSession_` di sign-out & `pengunduranDiri`.

## Notifikasi

| Channel | Kapan | Trigger |
|---|---|---|
| Popup PWA | Saat anggota buka PWA & belum bayar bulan ini | `cekStatusIuran` |
| Broadcast grup WA | Reminder tgl 5/15/25 | Admin klik bookmarklet → WA Web |
| DM WA Individu | Tunggakan | Admin pilih di bookmarklet |
| wa.me manual | Konfirmasi daftar, bukti bayar, reset password | Tombol di PWA → buka WA |

Tidak pakai Firebase/FCM.

## Trigger otomatis GAS (`Trigger.gs::setupTriggers`)

1. `backupAndPurgeBulanan` — tanggal 1, 02:00 WIB
2. `rebuildDashboardCache` — tiap 1 jam
3. `invalidateConfigCache_` — tiap 10 menit (biar admin edit sheet cepat efek)

## Backup & Purge Bulanan

Trigger `backupAndPurgeBulanan` jalan otomatis tanggal 1 pukul 02:00 WIB.
Keputusan desain (1 Des 2026): **semua arsip disimpan di dalam
spreadsheet KOMANDO_MASTER**, tidak ada file XLSX/ZIP yang di-upload
ke Drive. Alasan: idempoten, tahan mati listrik, tidak terpengaruh
kuota Drive atau batas eksekusi GAS 6 menit. Kalau owner butuh file
lepas untuk audit eksternal, export manual via File → Download →
`.xlsx` dari tab snapshot yang relevan.

`backend/Backup_Purge.gs::backupAndPurgeBulanan` mengerjakan:

1. `snapshotIuranBulanLalu_` — copy tab `Iuran_Bike`/`Iuran_Car` jadi
   `Backup_Iuran_YYYYMM_{Bike,Car}` di spreadsheet yang sama
   (idempoten; kalau tab snapshot sudah ada, skip).
2. `archiveBuktiBulanLalu_` — pindahkan baris `Bukti` dengan periode
   `(bulan, tahun) == targetBulan-1` ke `Bukti_Archive`.
3. `archiveLogLama_` — baris Log >90 hari ke `Log_Archive`.
4. `archiveAnggotaKeluar_` — baris Anggota dengan status `NONAKTIF`/
   `KELUAR` dan tanggal >30 hari ke `Arsip_Anggota`.
5. `rebuildDashboardCache` — snapshot stat baru.

Marker `PropertiesService.backup_done_YYYY-MM` mencegah double-run.

Tab snapshot dan arsip (`Backup_Iuran_YYYYMM_*`, `Bukti_Archive`,
`Log_Archive`, `Arsip_Anggota`) tunduk pada aturan proteksi sheet:
boleh dibaca, tidak boleh dipurge manual.

## Config Tab — kunci fleksibilitas

Admin ganti nominal iuran, nomor WA, template broadcast, link grup —
semua tanpa redeploy. Cache 5 menit via `CacheService`
(`CONFIG_CACHE_KEY`), diinvalidasi setiap 10 menit oleh trigger atau
manual via action `flushConfigCache`.

Daftar key default: `backend/Config.gs::setupConfigDefaults` (30
key). `getConfig` action hanya memapar whitelist kunci publik yang
aman diambil tanpa sesi.

## Setup, Migrasi & Maintenance

- `setupAll()` — entry utama. Jalankan sekali di editor GAS setelah
  menyiapkan spreadsheet. Memanggil `setupSalt`, `setupAllSheets`,
  `setupConfigDefaults`, `setupTriggers`.
- `setupAllSheets()` — **tidak membuat tab**; hanya memvalidasi
  header & memformat. Tab wajib harus disiapkan dulu (manual atau via
  migrasi).
- `migrateAddNumberColumnAllTabs()` — insert kolom `No` ke semua tab
  dengan preflight header, idempoten.
- `migrasiIuranKeNominal()` / `migrasiIuranKeNominalCore_()` — ubah
  checkbox TRUE/FALSE jadi nominal Rp, pasang formula TotalLunas.
- `migrasiPasswordKePlaintext_()` + action
  `migrasiPasswordKePlaintext` — mengganti header `PasswordHash`
  menjadi `Password`, reset entri hash terlihat ke `K12345`.
- `kunciSpreadsheet_()` + action `kunciSpreadsheet` — set sharing
  file KOMANDO_MASTER ke Private.
- `seedTestAnggota()` / `removeTestAnggota()` — akun uji
  `K-2611-0001` (hanya gunakan di staging).

## Menu Spreadsheet (`KomandoHub.gs`)

Muncul via `onOpen` hanya di spreadsheet KOMANDO_MASTER:

- "Buat ulang Link PWA Pengurus" — mengisi kolom `Link PWA` (butuh
  kolom tersebut di tab Pengurus).
- "Buat password Pengurus terpilih" — generate password Pengurus
  sementara, revoke semua sesi, tulis plaintext ke kolom Password tab
  Anggota + tab Pengurus. Memerlukan Drive sharing Restricted.
- "Salin bookmarklet WhatsApp Web" — buka modal berisi bookmarklet.

## Gap aktual vs dokumen

Status pasca audit 1 Des 2026 (lihat `docs/AUDIT-01-DES-2026.md`):

- ✅ `SHEET_SCHEMAS.Pengurus` dinaikkan ke 4 kolom (`ID Anggota, Jabatan, Password, Link PWA`).
- ✅ `SHEET_SCHEMAS.Antrean_Pengurus` ditambahkan supaya validasi tersentral.
- ✅ 10 file legacy `backend/*.js` dihapus dari repo.
- ✅ Backup bulanan dideklarasikan tetap in-sheet (opsi B); dokumen & rencana upload Drive dihapus.
- ✅ DEPLOY.md disinkronkan: setup hanya validasi header 19 tab, tab wajib disiapkan manual.

## Migrasi sheet produksi saat skema Pengurus naik (1 Des 2026)

`setupAllSheets` sekarang memvalidasi 4 kolom `Pengurus`. Kalau tab
`Pengurus` di spreadsheet produksi hanya punya 2 kolom lama
(`ID Anggota`, `Jabatan`), panggilan `setupAll()` / `setupAllSheets()`
akan menolak dengan `Header tidak cocok ... Pengurus` tanpa menyentuh
data. Owner perlu sekali saja:

1. Buka tab `Pengurus` di `KOMANDO_MASTER`.
2. Tambah header kolom berikutnya: `Password` lalu `Link PWA`
   (dalam urutan itu). Biarkan sel data di bawahnya kosong.
3. Kalau tab `Antrean_Pengurus` belum ada, biarkan — `mintaPengurus_`
   tetap membuatnya saat permintaan pertama; setelah ada, header-nya
   divalidasi `setupAllSheets` di run berikutnya.
4. Jalankan `setupAll()` ulang di editor GAS untuk memastikan validasi
   lulus.
