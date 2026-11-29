# HANDOFF untuk Codex — KOMANDO App

> Prompt tunggal untuk dijalankan di ChatGPT Codex / chatgpt-codex-connector.
> **Jangan berhenti sampai semua TODO di bagian 9 selesai, lulus smoke test,
> dan dilaporkan di Pull Request.** Kalau ragu, pilih yang paling aman dan
> paling kecil blast-radius-nya; lanjut kerja; lapor di akhir.

---

## 0. Identitas & tata bahasa

Komunitas: **Komunitas Andalan Driver Online (KOMANDO) Batam**. Ketua Umum
Feryandi Tarigan, S.H. Motto "Tidak Harus Sedarah Untuk Bersaudara — SALAM
SATU ASPAL". Skala ~2.300 anggota (R2 Bike + R4 Car). Iuran flat per bulan
di tab `Config.nominalIuranFlat` (angka Rp).

Semua kode, komentar, log, PR description → Bahasa Indonesia ringkas.
Prinsip kerja: **tulis sejujurnya yang BELUM DIUJI/DILEWATI di setiap
laporan**. Jangan mengarang file/angka. Kalau tidak tahu → bilang tidak tahu.

---

## 1. Baseline (sumber kebenaran per 28 Nov 2026 23:30 WIB)

| Item | Nilai |
|---|---|
| GitHub repo | `menala-Tech/komando-app` (private) |
| Default branch | `main` |
| Branch kerja Codex | `codex/komando-preview` |
| HEAD commit baseline | `5a0cefe` |
| Open PR | #1 → base `main`, head `codex/komando-preview` (Auto-fix aktif) |
| Vercel team | `rifim01-6153s-projects` |
| Vercel project id | `prj_C6u1DohbiwhjdwzO4PvBC4YeI43A` |
| Vercel project name | `komando-app` |
| Production Domain | `https://komando-batam.vercel.app` |
| Env server-side | `GAS_WEB_APP_URL` → GAS exec URL |
| GAS Script id | `1lWqnlWOC_fhyNKqAPQkY47mGYO0Sc86-X99_aOcOnVZ4eeFTDnrR_d2l` |
| GAS Deployment id (jangan ubah) | `AKfycbwehYdBY7i-TYL0AGJfKOunPVkbZO5QvgtzVhj29ES_6aSdIHs1zZ2yQ5zBHycCFwfKuA` |
| GAS Web App URL | `https://script.google.com/macros/s/AKfycbwehYdBY7i-TYL0AGJfKOunPVkbZO5QvgtzVhj29ES_6aSdIHs1zZ2yQ5zBHycCFwfKuA/exec` |
| GAS versi live | @25 (build sig `MYBUILD-28NOV-V4-COLB`) |
| Spreadsheet `KOMANDO_MASTER` id | `1_bqx3lfxyqNGbQDBnl8ql2jct_uYx6UBEYVOVKXllQY` |
| Spreadsheet URL | `https://docs.google.com/spreadsheets/d/1_bqx3lfxyqNGbQDBnl8ql2jct_uYx6UBEYVOVKXllQY/edit` |
| Spreadsheet sharing | **tetap `anyoneWithLink: reader`** per keputusan owner — jangan diubah |
| Drive root Komando | `1ork8m42BXRt_lthsf98ggb5bJfm6Go-B` (sharing anyoneWithLink OK) |
| Drive `Komando/Spreadsheet/` | `1qoDVGyIYnfZjwQM5CgkUmNiPwROvd5WK` |
| Drive `Komando/Foto_Anggota/` | `19MJ3MDFxSnQmeWTrzCZaHxrGOQ7pbSRL` |
| Folder lokal kanonik (Windows) | `D:\MENALA\CODEX\Workspace\komando-app\` |
| Backend GAS source lokal | `D:\MENALA\CODEX\Workspace\komando-app\backend\` (clasp-managed) |
| Frontend PWA | `D:\MENALA\CODEX\Workspace\komando-app\frontend\` (Next.js 16) |

### Akun test
- **ID**: `K-2611-0001`, **Password**: `K12345`, **Role**: `ketua` (whitelistKetua), **Jenis**: Bike.
- Login live via proxy `https://komando-batam.vercel.app/api/gas`
  `{"action":"login","payload":{"idAnggota":"K-2611-0001","password":"K12345"}}`
- Ada akun kedua `K-2611-0002` di `Pengurus!B3` (Sekretaris) + password `K12345`.
  Perlu di-insert ke `Anggota_Bike` atau `Anggota_Car` manual kalau Codex mau login sebagai sekretaris.

---

## 2. Izin eksplisit untuk Codex

Owner mengizinkan Codex **tanpa pertanyaan ulang** melakukan hal berikut selama
semua perubahan masuk ke branch `codex/komando-preview` dan dilaporkan di PR #1:

1. **Git**: `git add`, `git commit`, `git push` ke `codex/komando-preview` saja
   (bukan `main`). Tiap commit kecil + fokus, pesan Bahasa Indonesia.
2. **Google Apps Script**: `clasp push -f` + `clasp deploy -i
   AKfycbwehYdBY7i-TYL0AGJfKOunPVkbZO5QvgtzVhj29ES_6aSdIHs1zZ2yQ5zBHycCFwfKuA
   -d "<deskripsi>"` berkali-kali. Deployment ID WAJIB tetap (jangan `clasp
   deploy` tanpa `-i`, URL akan berubah). Setiap push: tunggu 10-15 detik
   sebelum deploy supaya propagate; tunggu 15-30 detik setelah deploy sebelum
   test.
3. **Google Sheets API** (via connector yang tersedia): update_values + append
   ke `KOMANDO_MASTER` untuk seeding/ngisi link Drive, header, data test.
   Jangan hapus data anggota riil (kalau nanti ada). Boleh tulis ke tab
   `Config` nilai yang bukan placeholder owner (lihat §9.4).
4. **Vercel MCP**: boleh baca project status + alias; **tidak perlu** ubah
   domain lagi (production domain sudah di `komando-batam.vercel.app`).
5. **Smoke test live**: boleh call endpoint PWA & GAS berkali-kali.

**TIDAK BOLEH tanpa izin eksplisit baru dari owner**:
- Ubah GAS deployment ID atau Web App URL.
- Hapus/edit sharing Drive (owner mau `anyoneWithLink` tetap).
- Trash file Drive apapun, termasuk `1H8qTh8MZnjl4Fdj8VFML7YUuixBHzu6wnzWLhQDSi_fRV0aGt4vGFWJa`.
- Merge PR #1 ke `main`.
- Push ke `main` langsung.
- Ubah `.clasp.json` scriptId.
- Ubah `SPREADSHEET_ID` konstanta di `backend/Helpers.gs`.
- Ubah `whitelistAdmin` / `whitelistKetua` di Config (owner isi manual).
- Edit `CLAUDE.md` root workspace (di luar folder komando-app).

---

## 3. URL penting untuk tes

- PWA login: `https://komando-batam.vercel.app/login`
- PWA kartu anggota: `https://komando-batam.vercel.app/anggota/kartu`
- PWA admin: `https://komando-batam.vercel.app/admin`
- PWA ketua: `https://komando-batam.vercel.app/ketua`
- PWA daftar (dengan token): `https://komando-batam.vercel.app/daftar?token=<TOKEN>`
- PWA minta akses: `https://komando-batam.vercel.app/minta-akses`
- API proxy: `https://komando-batam.vercel.app/api/gas` (POST `{action, payload, sessionToken?}`)
- GAS direct (untuk health + doGet saja; POST via curl kena 411/404, pakai proxy):
  `https://script.google.com/macros/s/AKfycbwehYdBY7i-TYL0AGJfKOunPVkbZO5QvgtzVhj29ES_6aSdIHs1zZ2yQ5zBHycCFwfKuA/exec`

### Log jejak sesi sebelum Codex ambil alih (ringkas)
- @23 deploy build sig V4 → confirmed live
- @24 Config auto-detect "No" col → getConfig jalan
- @25 findAnggota_ auto-detect + patch setValue col K/L/N →
  **login K-2611-0001/K12345 sukses** (role ketua), migrasiPasswordKePlaintext
  idempoten (`{changed:0, skipped:1, renamed:0}`), getProfil ok.
- `kunciSpreadsheet` ditolak `"Access denied: DriveApp"` — **owner mau
  spreadsheet tetap anyoneWithLink**, jangan kejar lagi.
- 2 commit baru yang relevan: `f8b8b27` password plaintext + `5a0cefe` auto-detect.

---

## 4. Arsitektur PWA + Spreadsheet (ringkas kerja)

### 4.1 Frontend PWA
- Next.js 16 + Tailwind v4 + React 19, deploy Vercel.
- Service worker `frontend/public/sw.js`, dipicu `ServiceWorkerRegister` di
  layout (hanya aktif di `NODE_ENV=production`).
- Env server-side `GAS_WEB_APP_URL` diproksi oleh `frontend/app/api/gas/route.ts`.
- Rute saat ini (SPA tab tunggal per role):
  - `/` → redirect ke `/login` kalau belum ada sesi.
  - `/login` — form ID + password.
  - `/minta-akses` — tombol WA ke admin.
  - `/daftar?token=…` — form daftar; password awal auto `K12345`
    (lihat §4.3 point 2).
  - `/anggota/kartu`, `/iuran`, `/bayar`, `/riwayat`, `/profil`.
  - `/admin` — SPA tab Antrean/Verifikasi/Anggota/Dashboard/Riwayat
    (deviasi dari `docs/ARSITEKTUR.md` yang menjanjikan nested routes).
  - `/ketua` — SPA tab Keuangan/Calon/Acara/Peraturan/Riwayat/Dashboard.

### 4.2 Backend GAS
- Container-bound ke `KOMANDO_MASTER`, Web App ANYONE_ANONYMOUS executeAs
  USER_DEPLOYING.
- Format request: `{ action, payload, sessionToken? }`. Route table di
  `backend/WebApp.gs` `ACTION_ROUTES`.
- Autentikasi: session token disimpan di tab `Token` (7 hari TTL),
  role: `anggota` / `admin` / `ketua` berdasar `Config.whitelistAdmin` +
  `Config.whitelistKetua`. Password **plaintext** di kolom Password tab
  `Anggota_Bike`/`Anggota_Car` kolom K (setelah drift "No" col A owner).
- Password default calon anggota = `K12345`, ganti via `gantiPassword`.

### 4.3 Spreadsheet KOMANDO_MASTER — skema AKTUAL (sudah drift)

Owner menambahkan kolom **"No"** sebagai col A di SEMUA tab berikut.
Backend Codex WAJIB auto-detect header A ("No"/"Nomor" → data mulai col B).

| Tab | Real header baris 1 (col A → ...) |
|---|---|
| `Readme` | sheet dokumentasi owner (biarkan) |
| `Config` | No, Key, Value, Keterangan |
| `Antrean` | No, Timestamp, RequestId, Nama, Wa, Jenis, TokenDaftar, Expiry, Status |
| `Pengurus` | No, ID Anggota, Jabatan, Password |
| `Anggota_Bike` | No, ID, Nama, NIK, WA, Alamat, TglLahir, PlatMotor, FotoKTP_URL, FotoSelfie_URL, Password, Status, TglGabung, FotoProfil_URL |
| `Anggota_Car` | No, ID, Nama, NIK, WA, Alamat, TglLahir, PlatMobil, FotoKTP_URL, FotoSelfie_URL, Password, Status, TglGabung, FotoProfil_URL |
| `Iuran_Bike` | No, ID, Nama, Jan..Des, TotalLunas |
| `Iuran_Car` | No, ID, Nama, Jan..Des, TotalLunas |
| `Bukti` | No, Timestamp, ID, Nama, Jenis, Bulan, Nominal, Bukti_URL, Status, VerifiedBy, VerifiedAt, Catatan, BuktiID |
| `Keuangan` | No, Tanggal, Jenis, Kategori, Nominal, Keterangan, DiinputOleh |
| `Peraturan` | No, No, Judul, Isi, UpdatedAt, UpdatedBy (owner mungkin salah double-No, konfirmasi dulu) |
| `Acara` | No, Judul, GambarURL, TglMulai, TglSelesai, UploadedBy, Aktif |
| `Log` | No, Timestamp, Aktor, Aksi, Target, Detail |
| `Token` | No, Token, IdAnggota, Role, Expiry, CreatedAt |
| `Dashboard_Cache` | No, Key, Value |
| `Arsip_Anggota` | No, ID, Nama, Jenis, TglGabung, TglKeluar, Alasan, SnapshotData |
| `Bukti_Archive` | No, Timestamp, ID, Nama, Jenis, Bulan, Nominal, Bukti_URL, Status, VerifiedBy, VerifiedAt, Catatan |
| `Log_Archive` | No, Timestamp, Aktor, Aksi, Target, Detail |

**Pola toleransi wajib** (contoh untuk Anggota):
```js
const headerA = String(sh.getRange(1, 1).getValue() || '').trim().toLowerCase();
const skipCol = (headerA === 'no' || headerA === 'nomor') ? 1 : 0;
const startCol = 1 + skipCol;
// baca data pakai getRange(2, startCol, ..., lastCol - skipCol)
// setValue absolut: tambahkan +skipCol ke col-number
// appendRow: prepend nextNo = sh.getLastRow() - 1 (kalau skipCol=1)
```

### 4.4 Drive layout
- `Komando/` (root `1ork8m42BXRt_lthsf98ggb5bJfm6Go-B`) → `Spreadsheet/`, `Foto_KTP/`, `Foto_Selfie/`, `Foto_Profil/`, `Foto_Anggota/`, `Bukti_Bayar/<YYYY-MM>/`, `Backup_Iuran/<YYYY-MM>/`, `Acara/`, `Aset/`.
- `getKomandoSubfolder_` + `getOrCreateKomandoSubfolder_` di `backend/Helpers.gs` resolve subfolder dengan cache.
- Semua URL foto/bukti yang disimpan di sheet WAJIB berupa Drive **file URL
  lengkap** (`https://drive.google.com/file/d/<ID>/view` atau Drive viewer
  URL), bukan sekadar file id. Lihat §9.8.

---

## 5. Hal yang SUDAH berjalan (jangan rusak)

- Auth path (login, getProfil, gantiPassword, pengunduranDiri, migrasiPasswordKePlaintext).
- `daftar_` prepend No + default password K12345.
- Service worker PWA + ikon 192/512 dari `media-center-komando.png`.
- Smoke test live K-2611-0001/K12345 lulus.
- NIK validation tepat 16 digit regex.
- `.gitignore` sudah exclude `*.csv *.xlsx *.xls *.zip` + `.tmp.*`.
- `docs/ARSITEKTUR.md` sudah update ke 17 tab + `/daftar?token=…`.

## 6. Hal yang MASIH broken (prioritas Codex)

Semua action berikut masih pakai asumsi col A = ID (tanpa "No") dan akan
mengembalikan data salah / crash saat dipanggil live:

| Backend action | Tab yang dibaca | Catatan |
|---|---|---|
| `cekStatusIuran_` | Iuran_Bike/Car | grid bulan Jan..Des sekarang di D..O, bukan C..N |
| `getListBelumBayar_` | Anggota + Iuran | sudah di-handle via findAnggota_ untuk Anggota, Iuran belum |
| `listAnggotaRajin_` | Anggota + Iuran | sda |
| `listAntrean_` | Antrean | d[7]=Status → d[8]; kolom shift |
| `konfirmasiAntrean_` | Antrean | setValue col 6/7/8 → 7/8/9 |
| `listBuktiPending_` | Bukti | d[*] shift; pakai col B+ |
| `verifyBukti_` | Bukti + Iuran | setValue + centang bulan grid |
| `getRiwayatBayar_` | Bukti | shift |
| `getRiwayatAdmin_` | Bukti | shift |
| `reviewCalon_` | Antrean | shift |
| `uploadAcara_` | Acara | appendRow prepend No |
| `getRiwayatKetua_` | Keuangan | shift |
| `inputKeuangan_` | Keuangan | appendRow prepend No |
| `updatePeraturan_` | Peraturan | shift + konfirmasi struktur kolom double-No |
| `getPeraturan_` | Peraturan | shift |
| `rebuildDashboardCache` | Anggota + Iuran + Keuangan | status col 12 (bukan 11), lunas bulan grid col D..O |
| `archiveBuktiBulanLalu_` | Bukti | shift |
| `archiveAnggotaKeluar_` | Anggota | shift |
| `snapshotIuranBulanLalu_` | Iuran | copyTo tidak perlu shift tapi backup tab nama consistent |
| `verifySession_` + `revokeSession_` | Token | d[0]=Token / d[3]=Expiry sekarang d[1]/d[4] |

**Pola fix wajib:** auto-detect sama seperti `findAnggota_` / `getConfigAll_`
di commit `5a0cefe`. Ekstraksi ke helper `getSheetView_(name)` yang
mengembalikan `{sh, startCol, nextNoForAppend}` supaya DRY.

## 7. Form login calon anggota & UI yang belum selesai

### 7.1 Form daftar (sudah ada tapi perlu polish)
- `/daftar?token=…` (`frontend/app/daftar/page.tsx`): field password sudah
  dihapus, banner "Password awal K12345" sudah ada.
- **TODO Codex**: test E2E dengan token yang di-generate oleh admin via
  `konfirmasiAntrean`. Confirm akun hasil daftar bisa login dengan K12345.
- Pastikan mobile viewport (390px) tetap bersih.

### 7.2 PWA anggota
- Rute: `/anggota/kartu`, `/anggota/iuran`, `/anggota/bayar`, `/anggota/riwayat`, `/anggota/profil`.
- **Yang belum selesai / perlu validasi Codex**:
  - `kartu`: QR code nilai = ID anggota (sudah). Cek rendering R2/R4.
  - `iuran`: grid 12 bulan tahun berjalan — butuh `cekStatusIuran_` jalan
    dulu (lihat §6).
  - `bayar`: form upload bukti → `uploadBukti_`. Pastikan Drive URL file
    lengkap dicatat di Bukti.
  - `riwayat`: panggil `getRiwayatBayar_` — broken sampai §6 fix.
  - `profil`: ganti password + pengunduran diri (sudah live), tapi upload
    foto profil perlu validasi (`uploadFotoProfil_` setValue col 14 sudah
    dipatch, tapi belum E2E tested).
- Popup "belum bayar" di load PWA → butuh `cekStatusIuran_` jalan.

### 7.3 PWA admin (`/admin`)
- Tab Antrean → `listAntrean_` + `konfirmasiAntrean_` (broken).
- Tab Verifikasi → `listBuktiPending_` + `verifyBukti_` (broken).
- Tab Anggota → list semua + `nonaktifkanAnggota_` (sudah dipatch, tapi
  list anggota butuh baca Anggota_Bike/Car dengan shift).
- Tab Dashboard → `getDashboard_` baca Dashboard_Cache (perlu
  `rebuildDashboardCache` jalan).
- Tab Riwayat → `getRiwayatAdmin_` (broken) + export CSV.
- Shortcut "buka Config" → tautan `https://docs.google.com/spreadsheets/d/<ID>/edit#gid=<CONFIG_GID>` (gid Config = `1717861704`).

### 7.4 PWA ketua (`/ketua`)
- Tab Dashboard → sama seperti admin.
- Tab Calon → `reviewCalon_` (broken) + draf WA (terima/tolak).
- Tab Acara → `uploadAcara_` + daftar `getAcaraAktif_`.
- Tab Peraturan → `updatePeraturan_` + `getPeraturan_` (broken).
- Tab Riwayat Keuangan → `getRiwayatKetua_` (broken) + ringkasan bulan.
- Tab Profil ketua.

### 7.5 Link personal Ketua + Admin
- Tambahkan di tab `Config` sebagai key baru (owner setuju Codex yang isi
  URL-nya):
  - `linkKetuaAnggotaRajin` → URL tampilan PWA ketua (routingnya buat Codex, mis. `https://komando-batam.vercel.app/ketua/rajin`).
  - `linkAdminAntreanShortcut` → PWA (`/admin?tab=antrean`).
  - `linkPersonalKetua` → `https://komando-batam.vercel.app/ketua?tab=profil&pin=<KEY>` (Codex rancang skema PIN akses via Config).
  - `linkPersonalAdmin` → analog admin.
- Juga pastikan `Config.gasWebAppUrl` terisi dengan URL Web App di atas.
- Codex tulis ini lewat Sheets API, **bukan** owner yang isi manual.
- Nilai placeholder OWNER (tetap kosong atau default demo, JANGAN diisi Codex):
  `noAdminUtama`, `noRekening`, `waGrupBikeInvite`, `waGrupCarInvite`,
  `whitelistAdmin`, `whitelistKetua`.

## 8. Sinkronisasi Sheet ↔ PWA (data konkrit yang masih perlu)

- PWA tab Kartu Anggota baca `getProfil` ✔; tapi butuh `hasFotoProfil` &
  `getFotoProfil` tested end-to-end (upload 1 foto → tampil di kartu →
  hapus → hilang).
- PWA bayar: upload file → `uploadBukti_` menulis **file URL Drive lengkap
  `https://drive.google.com/file/d/<ID>/view`** di kolom `Bukti.Bukti_URL`,
  bukan sekadar `<ID>`. Saat ini masih file id; perbaiki Codex.
- Admin verifikasi bukti: tampilkan preview via Drive URL (iframe atau
  Image dengan referer header Drive).
- Rebuild Dashboard_Cache saat admin klik "Refresh dashboard" via
  `triggerRebuildDashboardCache` (sudah live di `WebApp.gs`).

## 9. TODO checklist Codex (urut, selesaikan semua)

> Tiap item: buat commit sendiri + `clasp push + deploy -i …` setelah tiap
> grup backend yang koheren. Smoke test segera via proxy. Catat hasil di PR.

### 9.1 Patch index shift untuk SEMUA tab ber-"No" col A
- Buat helper baru `backend/Helpers.gs::getSheetView_(name)` →
  `{ sh, skipCol, dataStartCol, appendNo }` untuk DRY.
- Refactor action di §6 pakai helper. Setelah refactor, auto-detect
  per-tab (biar kalau owner hapus "No" di masa depan tetap jalan).
- Khusus Iuran grid: fungsi untuk `getBulanCol(bulanIdx)` dynamic.

### 9.2 Form login calon anggota + UI selesaikan
- E2E test flow `mintaAkses → konfirmasiAntrean → daftar → login K12345`
  via test account baru (bikin sendiri lewat `mintaAkses` + skrip admin).
- Lengkapi `/admin` tab Antrean (tombol Terima + Tolak + draf WA) ✓
- Lengkapi `/ketua` tab Calon (duplikasi dengan admin, beda UI hanya warna).
- Lengkapi `/admin` tab Verifikasi (preview bukti + tombol Approve/Reject).
- Lengkapi `/anggota/bayar` (upload bukti + preview sebelum submit).
- Lengkapi `/anggota/iuran` (grid 12 bulan).
- Lengkapi `/ketua/acara` (upload poster + form tanggal).
- Lengkapi `/ketua/peraturan` (editor Markdown + simpan).
- `/admin/riwayat` + `/ketua/riwayat` keuangan (filter bulan + export CSV).

### 9.3 Link personal Ketua + Admin
- Rancang skema PIN akses (misal 6-digit random di Config).
- Tulis 4 key baru ke tab `Config` lewat Sheets API (lihat §7.5).
- Buat halaman `/ketua/personal/[pin]` + `/admin/personal/[pin]` di PWA.

### 9.4 Isi Config URL asset
Codex upload / referensikan asset lokal di `assets/Logo-PWA-Komando/` ke
`Komando/Aset/` Drive, kemudian tulis URL lengkap `https://drive.google.com/file/d/<ID>/view`
ke kolom `Value` tab `Config` untuk key:
- `logoBersama_URL` → gabungan 7 emblem (`media-center-komando.png` default)
- `logoBike_URL`
- `logoCar_URL`
- `fotoKetua_URL`
- `gasWebAppUrl` → URL Web App di §1

(TETAP KOSONGKAN: `noAdminUtama`, `noRekening`, `waGrupBikeInvite`,
`waGrupCarInvite`, `whitelistAdmin`, `whitelistKetua` → owner.)

### 9.5 Sinkronisasi full sheet ↔ PWA
- Pastikan setiap write sheet dari PWA memakai URL lengkap (file url dengan
  prefix Drive viewer), bukan id mentah: `Bukti.Bukti_URL`, `Anggota.*_URL`,
  `Acara.GambarURL`, dll.
- Codex update semua tempat di backend yang saat ini menyimpan `file.getId()` saja.

### 9.6 Smoke test final
Semua action di §6 harus lulus via proxy (role ketua token). Catat response
singkat di PR. Minimum:
- Daftar → login → ganti password → upload bukti → admin verify → anggota lihat riwayat.
- Admin nonaktifkan anggota test dummy → status KELUAR.
- Ketua upload acara poster → tampil di `/anggota/kartu` sebagai aktif.
- Ketua update peraturan → tampil di PWA.
- Trigger `rebuildDashboardCache` → `getDashboard` return data valid.

### 9.7 Dokumentasi
- Update `docs/RESOURCES.md` untuk GAS deployment, build sig, dan status
  "live".
- Update `docs/ARSITEKTUR.md` catat helper getSheetView dan auto-detect.
- Tulis `docs/handoff/SESI-29NOV-CODEX.md` berisi ringkasan perubahan.

### 9.8 Perbaikan yang belum sempat
- Snapshot Backup_Iuran: pastikan nama snapshot konsisten
  `Backup_Iuran_YYYYMM_Bike/Car` (sesuai CLAUDE.md §PASSWORD).
- Hapus `hashPassword_` + `setupSalt` kalau tidak dipakai sama sekali
  (grep pastikan dulu).
- Pengurus tab: pastikan `getJabatanPengurus_` bisa baca Pengurus col B+C
  dengan auto-detect (sekarang mungkin hit ID "1" bukan "K-2611-0001").
- Ikon 192/512: cadangan skrip di `scripts/build-icons.js` supaya future
  regenerate tidak ad-hoc.
- Vercel production domain `komando-batam.vercel.app` sudah aktif; Codex
  TIDAK perlu sentuh.
- Jangan sentuh fungsi `kunciSpreadsheet_` lagi (owner setuju sheet tetap
  anyoneWithLink).
- `docs/handoff/ketua-desktop.png` dan `ketua-mobile.png` masih dipakai
  dokumentasi; regenerate kalau UI ketua banyak berubah.

### 9.9 Deploy & PR
- Push semua commit ke `codex/komando-preview`.
- Post ringkasan di PR #1 (edit body) + comment.
- Jangan merge ke `main` sampai owner approve.

---

## 10. Format laporan akhir Codex (WAJIB)

Di komentar terakhir PR, tulis seperti ini (contoh):

```
## Ringkasan sesi Codex 2026-11-29

Commit baseline: 5a0cefe
Commit akhir Codex: <SHA>
GAS versi live: @<N> (build sig: <sig>)

### Yang live & lulus smoke test
- …

### Yang masih menggantung (tidak semua tuntas)
- …

### Yang sengaja tidak dilakukan (per izin §2)
- Sharing Drive dibiarkan anyoneWithLink (sesuai keputusan owner).
- Placeholder Config (noAdminUtama, noRekening, waGrup*) kosong (menunggu owner).

### Belum diuji / batas pengetahuan
- …
```

---

**End of prompt. Lanjutkan kerja sekarang, laporkan di akhir.**
