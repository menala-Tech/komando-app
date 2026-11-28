# Arsitektur KOMANDO App

## Catatan skema aktif — 29 Nov 2026

Kolom tampilan `No` di kolom A bersifat nomor baris, bukan bagian dari data
bisnis. `backend/Helpers.gs::getSheetView_()` mendeteksi header `No` atau
`Nomor` dan memberi action GAS tampilan kolom logis yang melewati kolom itu.
Tab lama tanpa kolom nomor tetap didukung. Penambahan baris otomatis memberi
nomor tampilan dan operasi pemadatan yang disentuh mengurutkan ulang nomor.
Tab `Peraturan` memiliki kolom `No` tampilan dan kolom nomor peraturan sendiri;
keduanya tidak boleh tertukar.

Tab iuran dicocokkan dengan nama bulan pada header (singkatan atau nama penuh),
sehingga perubahan posisi kolom tidak mengalihkan checkbox Bike/Car. Parser
bukti menerima periode berupa teks seperti “November 2026” maupun sel tanggal
lama bertipe Date. Deployment GAS yang diuji setelah perubahan ini adalah
deployment Web App yang sama pada versi @27 (`MYBUILD-29NOV-V5-NO-COLS`).

## Overview

**1 PWA Next.js (3 role) + 1 GAS Web App + 1 Spreadsheet + Drive folders.**

```
┌─────────────┐    HTTPS POST    ┌──────────────┐
│  PWA Next   │ ────────────────▶│ GAS Web App  │
│  (Vercel)   │ ◀────────────────│ (Code.gs)    │
└─────────────┘                  └──────┬───────┘
                                        │ SpreadsheetApp API
                                        ▼
                                 ┌──────────────┐
                                 │ KOMANDO      │
                                 │ MASTER       │
                                 │ (18 tab)     │
                                 └──────┬───────┘
                                        │ DriveApp API
                                        ▼
                                 ┌──────────────┐
                                 │ Drive Folder │
                                 │ Komando/     │
                                 └──────────────┘
```

## Spreadsheet KOMANDO_MASTER (18 tab, termasuk Readme dokumentasi)

| # | Tab | Fungsi |
|---|---|---|
| 1 | `Readme` | Panduan tab dan cara memakai spreadsheet |
| 2 | `Config` | Key-value settings (nominal iuran, no WA, template, dll) — editable live |
| 3 | `Antrean` | Calon anggota menunggu review admin/ketua |
| 4 | `Pengurus` | Mapping idAnggota → jabatan display di kartu/profil (tidak memengaruhi autentikasi) |
| 5 | `Anggota_Bike` | Driver R2 aktif. Berisi data akun; akses mengikuti sharing workbook |
| 6 | `Anggota_Car` | Driver R4 aktif. Skema sama dengan Bike |
| 7 | `Iuran_Bike` | Grid 12 bulan × anggota R2 (checkbox lunas) |
| 8 | `Iuran_Car` | Grid 12 bulan × anggota R4 |
| 9 | `Bukti` | Log upload bukti (60 hari aktif, lebih tua → Bukti_Archive) |
| 10 | `Keuangan` | Pemasukan + pengeluaran komunitas |
| 11 | `Peraturan` | Aturan komunitas editable dari PWA Ketua |
| 12 | `Acara` | Poster acara + tgl mulai-selesai (upload dari PWA Ketua) |
| 13 | `Log` | Audit semua aksi (90 hari aktif) |
| 14 | `Token` | Session JWT-like + token form daftar (TTL 7 hari) |
| 15 | `Dashboard_Cache` | Snapshot stat untuk dashboard instant |
| 16 | `Arsip_Anggota` | Anggota NONAKTIF/KELUAR >30 hari |
| 17 | `Bukti_Archive` | Bukti >60 hari |
| 18 | `Log_Archive` | Log >90 hari |
| + | `Backup_Iuran_YYYYMM_Bike/Car` | Dibuat dinamis tiap tgl 1 oleh `snapshotIuranBulanLalu_` (snapshot bulan lalu) |

## Struktur Folder Drive

```
Parent: 1FniSuPTI1DbnrUpt5LaaUfeOlclUpuZT
└── Komando/
    ├── Spreadsheet/
    │   └── KOMANDO_MASTER
    ├── Foto_Anggota/
    │   ├── KTP/
    │   ├── Selfie/
    │   └── Profil/
    ├── Bukti_Bayar/
    │   ├── 2026-11/
    │   ├── 2026-12/
    │   └── ...
    ├── Backup_Iuran/
    │   └── YYYY-MM/
    ├── Acara/
    └── Aset/
        ├── Logo_Bersama.png
        ├── Logo_Bike_R2.png
        ├── Logo_Car_R4.png
        └── Foto_Ketua.png
```

## PWA Routes

```
/                     → redirect ke /login kalau belum auth
/login                → form ID + password + motto + ketua + logo bersama
/minta-akses          → tombol WA ke admin
/daftar?token=...     → form daftar (butuh token bertanggal kedaluwarsa, dibaca dari query string)
/anggota
  /kartu              → kartu anggota digital (default landing)
  /iuran              → grid 12 bulan tahun berjalan
  /bayar              → form upload bukti
  /riwayat            → history transaksi
  /profil             → data diri + ganti password + pengunduran diri
/admin
  /antrean            → calon anggota review
  /verifikasi         → bukti bayar pending
  /anggota            → daftar 2292 anggota + nonaktifkan
  /dashboard          → stat gabungan Bike+Car
  /riwayat            → transaksi semua anggota + export CSV
  /config             → shortcut buka Config tab di spreadsheet
/ketua
  /dashboard          → eksekutif stat + anggota rajin
  /calon              → review calon (sama dengan admin, beda UI)
  /acara              → upload poster + set tanggal
  /aturan             → editor Markdown peraturan
  /riwayat            → total penerimaan + tren bulanan
  /profil
```

## GAS Actions (dipanggil via POST)

Lihat `backend/WebApp.gs` → `ACTION_ROUTES`.

Request format:
```json
{
  "action": "login",
  "sessionToken": "optional-token-for-authed-calls",
  "payload": { ... }
}
```

Response format:
```json
{ "ok": true, "data": { ... } }
// atau
{ "ok": false, "error": "..." }
```

## Notifikasi Strategy

| Channel | Kapan | Trigger |
|---|---|---|
| Popup PWA | Saat anggota buka PWA & belum bayar bulan ini | PWA load → `cekStatusIuran` |
| Broadcast grup WA | Reminder tgl 5/15/25 | Admin klik bookmarklet → WA Web |
| DM WA Individu | Tunggakan >2 bulan | Admin pilih di bookmarklet → loop |
| wa.me manual | Konfirmasi daftar, bukti bayar, reset pw | Tombol di PWA → buka WA |
| `navigator.share()` | Ketua/Admin share ke grup/kontak pilihan | Tombol di PWA → native share |

**TIDAK pakai Firebase/FCM** — popup PWA-only + WA Web via bookmarklet.

## Backup & Purge Otomatis

**Trigger:** Tanggal 1 pukul 02:00 WIB (`backupAndPurgeBulanan` di `Backup_Purge.gs`).

**Yang dibackup + dipurge:**
- `Iuran_Bike`/`Iuran_Car` bulan lalu → snapshot ke `Backup_Iuran_YYYYMM` + Drive XLSX
- `Bukti` baris bulan lalu → ZIP ke Drive, pindah ke `Bukti_Archive`
- `Log` >90 hari → `Log_Archive`
- Anggota NONAKTIF/KELUAR >30 hari → `Arsip_Anggota`
- `Dashboard_Cache` rebuild

**Yang TIDAK pernah dipurge (proteksi mutlak):**
- `Config`, `Peraturan`, `Keuangan`, `Token`
- `Anggota_Bike`/`Anggota_Car` status AKTIF
- Semua file di `Komando/Backup_Iuran/` (snapshot keamanan)

**Fail-safe:** backup Drive HARUS sukses sebelum purge. Marker PropertiesService cegah double-run.

## Config Tab — Kunci Fleksibilitas

Admin ganti nominal iuran, nomor WA admin, template broadcast, link grup — semua
tanpa redeploy PWA atau GAS. PWA + bookmarklet refresh dari cache tiap 5-10 menit.

Lihat `backend/Config.gs` → `setupConfigDefaults()` untuk daftar lengkap key.
