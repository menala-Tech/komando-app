# Resource IDs — KOMANDO App

> Dokumen ini diisi SETELAH resource dibuat. Semua ID resmi dicatat di sini
> supaya setiap agen AI / developer bisa reference dengan cepat.

## Status: ✅ Backend @33 live (`MYBUILD-30NOV-V10-IURAN-NOMINAL`); frontend domain live

### Catatan verifikasi Codex — 1 Des 2026

- GAS dipush ulang dan deployment ID lama diperbarui ke **@33** dengan
  deskripsi `MYBUILD-30NOV-V10-IURAN-NOMINAL`. URL Web App tetap
  `AKfycbwehYdBY7i-…ycCFwfKuA/exec`. Signature produksi dikonfirmasi
  via Vercel proxy:
  `{service:"KOMANDO_GAS_BACKEND", build:"MYBUILD-30NOV-V10-IURAN-NOMINAL"}`.
- Schema Pengurus naik ke 4 kolom (`ID Anggota, Jabatan, Password,
  Link PWA`); tab Pengurus produksi sudah mengandung header tsb +
  3 baris data (K-2611-0001..0003). `Antrean_Pengurus` ditambahkan ke
  SHEET_SCHEMAS.
- Opsi backup diputuskan: semua arsip tetap di dalam spreadsheet
  (`Backup_Iuran_YYYYMM_*`, `Bukti_Archive`, `Log_Archive`,
  `Arsip_Anggota`). Tidak ada upload XLSX/ZIP ke
  `Komando/Backup_Iuran/`; folder itu dihapus dari ARSITEKTUR.md.
- 10 file legacy `backend/*.js` dihapus dari repo.

### Catatan verifikasi Codex — 29 Nov 2026 (arsip)

- GAS source terbaru dipush ke project yang sama dan deployment lama diperbarui
  pada ID yang sama ke **@27**. `clasp deployments` membuktikan deployment
  aktif memakai deskripsi `MYBUILD-29NOV-V5-NO-COLS`; endpoint health harus
  menunjukkan signature build tersebut.
- Seluruh tab dideteksi melalui header `No`/`Nomor`; backend membaca kolom data
  secara logis tanpa kolom nomor. Iuran membaca kolom bulan dari nama header.
  Uji lokal skema, parser periode teks/Date, routing Bike/Car, riwayat/status/
  tunggakan tiruan, fail-closed, duplikasi verifikasi, dan penolakan role anggota
  lulus.
- Production `/ketua` dan `/admin` lulus pemeriksaan baca; layar Ketua desktop
  dan mobile tersimpan pada `docs/handoff/ketua-desktop.png` dan
  `docs/handoff/ketua-mobile.png`. `/anggota/bayar` terbuka.
- Vercel preview untuk branch kerja (commit `0e21eba` saat diperiksa) berstatus
  READY. Pemeriksaan
  GET `/api/gas` di deployment itu mengembalikan `gasUrlConfigured:false`;
  env tidak dibaca atau diubah. Preview end-to-end tetap perlu `GAS_WEB_APP_URL`
  diisi/diperbaiki oleh pemilik project.
- Temuan live: riwayat menunjukkan bukti Oktober dan November berstatus
  DIVERIFIKASI, tetapi `cekStatusIuran` dan `getListBelumBayar` masih menganggap
  November belum lunas untuk sesi yang diuji. Bukti November tersimpan sebagai
  tanggal dan tampak “November 2026”; log verifikasi lama untuk baris itu
  mencatat `bulan:-1`, sedangkan checkbox November masih FALSE dan Oktober TRUE.
  Kode verifikasi saat ini menolak periode yang tidak dikenal. Data produksi
  tidak diubah; pemilik perlu memutuskan rekonsiliasi checkbox.
- `Iuran_Bike!P2` pada baris yang diperiksa berisi angka 0 tanpa formula,
  meskipun checkbox Oktober TRUE. `Setup.gs` memberi nilai awal 0 dan tidak
  ditemukan penulis aktif untuk `TotalLunas`; PWA menghitung nilai dari checkbox
  dan nominal Config. Belum ada perubahan data. Arti kolom perlu dipastikan
  (jumlah bulan atau total rupiah) sebelum migrasi/backfill.
- Build terisolasi `npx next build --webpack` berhasil; percobaan build dengan
  Turbopack sebelumnya macet. `npx tsc --noEmit` lulus; tidak ada script lint
  terpisah di `frontend/package.json`.
- Tidak ada transaksi baru, upload, persetujuan, perubahan status anggota,
  atau perubahan sharing Drive pada smoke test sesi ini.

### 🧪 Test Account (via `seedTestAnggota()`)
- **ID:** `K-2611-0001`
- **Password:** dihilangkan dari dokumen; jangan menyimpan kredensial di sini.
- **Role:** admin (di whitelistAdmin)
- **Jenis:** Bike (R2)
- **Status:** AKTIF
- Hapus via `removeTestAnggota()` di editor GAS saat production siap.

---

## Status detail:

- [x] Workspace folder lokal `D:\MENALA\CODEX\Workspace\komando-app\`
- [x] Backend GAS: 10 .gs + manifest + container-bound ke KOMANDO_MASTER
- [x] Mockup HTML live di `http://localhost:5174/`
- [x] Drive folder `Komando/` + 9 subfolder
- [x] Spreadsheet `KOMANDO_MASTER` + 18 tab (termasuk Readme) + 29 default config + PASSWORD_SALT + 3 trigger
- [x] Web App deployed & tested (health + getConfig OK)
- [x] Frontend Next.js 16 + Tailwind v4 + 3 fonts
- [x] Login page premium (foto Ketua asli + banner Logo Bersama asli)
- [x] `/api/gas` proxy Next → GAS
- [x] `seedTestAnggota()` jalan → K-2611-0001 akun test siap
- [x] **Login E2E verified** → browser → proxy → GAS → spreadsheet → session → redirect `/admin` ✓
- [x] Halaman `/anggota` (Kartu, Iuran, Bayar, Riwayat, Profil) terimplementasi — lihat handoff CLAUDE.md §6
- [x] Halaman `/admin` + `/ketua` terimplementasi sebagai SPA tab tunggal (deviasi dari arsitektur nested-routes)
- [x] Register flow `/daftar?token=…` + upload bukti bayar (`uploadBukti_` di `Actions_Anggota.gs:369`)
- [x] 10 stub GAS terisi (commit `0983848`) — Backup_Purge 4 fungsi + Admin 3 + Anggota 2 + Ketua 1
- [x] Icon PWA `/icon-192.png` + `/icon-512.png` ada (dibuat dari `assets/Logo-PWA-Komando/login-3d/komando-r2.png`)
- [x] GitHub repo `menala-Tech/komando-app` (PR #1 open)
- [x] Vercel project `komando-app` di `rifim01-6153s-projects` — Production Domain: `komando-batam.vercel.app`
- [x] GAS Web App deployed ulang @15 (28 Nov 2026) — URL tetap `AKfycbwehYdBY7i-…/exec`
- [x] Smoke test backend baru live (login, getListBelumBayar, listAnggotaRajin, nonaktifkanAnggota, gantiPassword) — semua respons sesuai kontrak
- [ ] **TODO owner:** isi placeholder Config via tab `Config` spreadsheet KOMANDO_MASTER (noAdminUtama, noRekening, waGrupBikeInvite, waGrupCarInvite)
- [ ] **TODO owner:** trash accidental GAS standalone `1H8qTh8MZnjl4Fdj8VFML7YUuixBHzu6wnzWLhQDSi_fRV0aGt4vGFWJa` + file `15FYK…` (Drive menolak via connector, harus manual lewat drive.google.com)
- [ ] Trigger `rebuildDashboardCache` perlu dijalankan sekali manual di editor GAS supaya tab Dashboard_Cache terisi (atau tunggu trigger otomatis per jam)
- [ ] Trigger `backupAndPurgeBulanan` belum diuji end-to-end — baru jalan otomatis 1 Desember 02:00 WIB

---

## Drive

**Parent:** folder "Projek Administrasi 2026" di Drive owner
(user menempatkan `Komando/` di sini, bukan di `1FniSu...`)

| Folder | File ID |
|---|---|
| `Komando/` | `1ork8m42BXRt_lthsf98ggb5bJfm6Go-B` |
| `Komando/Spreadsheet/` | `1qoDVGyIYnfZjwQM5CgkUmNiPwROvd5WK` |
| `Komando/Foto_Anggota/` | `19MJ3MDFxSnQmeWTrzCZaHxrGOQ7pbSRL` |
| `Komando/Foto_Anggota/KTP/` | _(ada, ID blm ter-record)_ |
| `Komando/Foto_Anggota/Selfie/` | _(ada, ID blm ter-record)_ |
| `Komando/Foto_Anggota/Profil/` | _(ada, ID blm ter-record)_ |
| `Komando/Bukti_Bayar/` | _(ada, ID blm ter-record)_ |
| `Komando/Backup_Iuran/` | _(ada, ID blm ter-record)_ |
| `Komando/Acara/` | _(ada, ID blm ter-record)_ |
| `Komando/Aset/` | _(ada, ID blm ter-record)_ |

> Subfolder ID bisa di-resolve dinamis oleh GAS lewat helper `getKomandoSubfolder_(name)`
> (lihat `backend/Helpers.gs`) — jadi tidak wajib ter-record di sini.

**Sharing:** "Siapa saja dengan link: Pelihat" (viewer)
> ⚠️ **Rekomendasi keamanan:** setelah setup selesai, ubah ke **"Restricted"** (hanya owner + admin spesifik). GAS Web App jalan sebagai owner, jadi PWA tetap bisa baca via Web App — tidak perlu spreadsheet public viewable. Data anggota (NIK, password hash) sensitif.

---

## Spreadsheet

| Item | Value |
|---|---|
| Nama | `KOMANDO_MASTER` |
| ID | `1_bqx3lfxyqNGbQDBnl8ql2jct_uYx6UBEYVOVKXllQY` |
| URL | https://docs.google.com/spreadsheets/d/1_bqx3lfxyqNGbQDBnl8ql2jct_uYx6UBEYVOVKXllQY/edit |
| Status | ⏳ Kosong (1 tab default) — butuh `setupAll()` via GAS |

---

## GAS Script

| Item | Value |
|---|---|
| Nama | `KOMANDO_MASTER` (default name, container-bound) |
| Type | Container-bound ke spreadsheet KOMANDO_MASTER |
| Script ID | `1lWqnlWOC_fhyNKqAPQkY47mGYO0Sc86-X99_aOcOnVZ4eeFTDnrR_d2l` |
| Editor URL | https://script.google.com/u/0/home/projects/1lWqnlWOC_fhyNKqAPQkY47mGYO0Sc86-X99_aOcOnVZ4eeFTDnrR_d2l/edit |
| Container | KOMANDO_MASTER (`1_bqx3lfxyqNGbQDBnl8ql2jct_uYx6UBEYVOVKXllQY`) |
| Spreadsheet akses | Via `SpreadsheetApp.openById(SPREADSHEET_ID)` di `backend/Helpers.gs` (eksplisit, bukan getActiveSpreadsheet) — tahan banting walau nanti dipanggil dari context non-active |
| Web App URL | `https://script.google.com/macros/s/AKfycbwehYdBY7i-TYL0AGJfKOunPVkbZO5QvgtzVhj29ES_6aSdIHs1zZ2yQ5zBHycCFwfKuA/exec` |
| Deployment ID | `AKfycbwehYdBY7i-TYL0AGJfKOunPVkbZO5QvgtzVhj29ES_6aSdIHs1zZ2yQ5zBHycCFwfKuA` |
| Deployed | 01 Des 2026, 15:49 WIB, @33 (`MYBUILD-30NOV-V10-IURAN-NOMINAL`) |
| Standalone yg dibuat accidental | `1H8qTh8MZnjl4Fdj8VFML7YUuixBHzu6wnzWLhQDSi_fRV0aGt4vGFWJa` — **trash via Drive** |

**Test endpoint:**
```bash
curl -L -X POST -H "Content-Type: application/json" \
  -d '{"action":"health"}' \
  https://script.google.com/macros/s/AKfycbwehYdBY7i-TYL0AGJfKOunPVkbZO5QvgtzVhj29ES_6aSdIHs1zZ2yQ5zBHycCFwfKuA/exec
```
Harus return: `{"ok":true,"data":{"service":"KOMANDO_GAS_BACKEND",...}}`

**Triggers aktif (verified):**
1. `backupAndPurgeBulanan` (CLOCK) — tgl 1 pukul 02:00 WIB
2. `rebuildDashboardCache` (CLOCK) — tiap 1 jam
3. `invalidateConfigCache_` (CLOCK) — tiap 10 menit

**Update pada `clasp push` berikutnya:** `clasp deployments` → `clasp deploy -i AKfycbwehYdBY7i-TYL0AGJfKOunPVkbZO5QvgtzVhj29ES_6aSdIHs1zZ2yQ5zBHycCFwfKuA` supaya URL tetap sama (jangan "New deployment" tiap push — URL berubah!).

---

## GitHub

| Item | Value |
|---|---|
| Repo | `menala-Tech/komando-app` |
| Branch default | `main` |
| URL | _(belum)_ |

---

## Vercel

| Item | Value |
|---|---|
| Project | `komando-app` |
| Team | `rifim01-6153s-projects` |
| Domain | `komando-batam.vercel.app` _(alias aktif per 28 Nov 2026; `komando-app.vercel.app` dipakai akun lain di global namespace Vercel, tidak bisa direbut)_ |

---

## Catatan

1. **Jangan hardcode** ID di kode. Baca dari Config tab atau env var.
2. **Backup semua ID** di tempat terpisah (misal di root `D:\MENALA\CODEX\Workspace\CLAUDE.md` Bagian 5-7)
   setelah setup selesai.
3. **File ID Drive** — sekali dibuat, JANGAN hapus dan unlink. Kalau perlu
   replace, overwrite in-place (pola CLAUDE.md root Bagian 14.6).
