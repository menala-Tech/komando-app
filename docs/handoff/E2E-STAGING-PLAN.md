# Test Plan E2E Staging — 30 Nov 2026

Rencana uji end-to-end sebelum rilis produksi, aman dijalankan tanpa menyentuh
data atau sesi produksi. Semua uji di bawah berjalan di mesin Owner.

## 1. Staging lokal admin (sudah di-wire)

Jalankan skrip:

```powershell
node scripts/staging-admin.cjs
```

PWA stage di `http://127.0.0.1:3043`, API tiruan di `http://127.0.0.1:3044/gas`.
Login dengan `K-9912-0001` + `KomandoUji3043`.

Tab yang kini dicakup:
- Antrean calon → `listAntrean` + `konfirmasiAntrean`
- Verifikasi bukti → `listBuktiPending` + `verifyBukti` (approve & reject)
- Iuran → `getListBelumBayar` (filter Semua/Bike/Car)
- Pengurus → `listAntreanPengurus` + `reviewPengurus` (approve & reject)
- Riwayat bukti (role admin saja) → `getRiwayatAdmin` dengan filter periode/status/jenis

Yang **belum** dicakup staging dan masih butuh pengujian terpisah:
- Upload acara (butuh Drive asli)
- Edit peraturan dan reset password Pengurus (butuh menu `KOMANDO HUB` + onOpen di spreadsheet)
- Rebuild `Dashboard_Cache` trigger

## 2. Audit read-only bukti vs iuran

Setelah Owner login ke PWA produksi sebagai admin, ambil token dari
`localStorage.komando_session` (DevTools → Application), lalu:

```powershell
$env:GAS_WEB_APP_URL = "<url deployment GAS produksi>"
$env:KOMANDO_ADMIN_TOKEN = "<token dari localStorage>"
node scripts/audit-bukti-vs-iuran.cjs 2026
```

Skrip ini **hanya membaca** (`getRiwayatAdmin` + `getListBelumBayar`) dan
melaporkan:
- Bukti DIVERIFIKASI dengan periode tidak dikenali (bulan:-1 dst.) → kasus
  Bukti November insiden lama.
- Bukti DIVERIFIKASI valid tapi checkbox bulan masih kosong di `Iuran_Bike`/
  `Iuran_Car`.

Hasilnya menjadi masukan untuk Owner memutuskan baris mana yang perlu
dicentang manual via tab Admin (atau diberi bukti ulang dengan periode
benar).

## 3. Invariant `TotalLunas` (regresi otomatis)

`node scripts/test-sheet-schema.cjs` menegaskan `TotalLunas` tetap 0 setelah
`verifyBukti` jalan — konfirmasi tidak ada writer aktif di backend. Keputusan
desain (jumlah bulan vs nominal rupiah) menunggu Pak Bobby sebelum migrasi.

## 4. Smoke Preview Vercel

- PR #2 draft dipublikasikan sebagai Preview Vercel. GET `/api/gas` saat ini
  mengembalikan `gasUrlConfigured:false` di env Preview (per handoff lama).
  Owner perlu mengisi `GAS_WEB_APP_URL` di Env Preview sebelum Preview bisa
  memukul GAS staging.
- Setelah Preview punya GAS, uji minimal: load `/login`, `/anggota`,
  `/admin`, `/ketua`, `/anggota/pengurus`, `/daftar?token=…`.

## 5. Tidak dilakukan tanpa izin Pak Bobby

- `clasp push` + deploy GAS produksi
- Vercel `vercel deploy --prod`
- `verifyBukti` atau `reviewPengurus` di spreadsheet produksi
- Reset password Pengurus live
- Merge PR #2 ke `main`
