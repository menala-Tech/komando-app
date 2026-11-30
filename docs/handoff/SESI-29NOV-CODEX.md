# Handoff Codex — 29 Nov 2026

## Pengurus dan Komando Hub

- Tab Pengurus di KOMANDO_MASTER kini memiliki Link PWA di kolom E. Baris
  dengan ID dan Jabatan menampilkan tautan ke Login. Dropdown Jabatan memuat
  opsi lama serta Kasatgas, Wakasatgas, dan Satgas.
- Tautan membuka formulir Login standar. ID ditampilkan pada label di Sheet.
  Gunakan password akun anggota yang sudah dimiliki. Jabatan adalah label,
  sedangkan izin Admin dan Ketua tetap mengikuti Config dan validasi server.
- Menu KOMANDO HUB tersedia di sumber GAS lokal. Pilih **Buat ulang Link PWA
  Pengurus** untuk membangun ulang formula dari Config.frontendUrl, atau
  **Salin bookmarklet WhatsApp Web** untuk mengambil kode bookmark.
- Bookmarklet menerima draf yang sudah disiapkan. Draf grup bisa disalin,
  draf individu bisa dibuka di WhatsApp Web. Pengiriman dilakukan manual.
  Pembentukan draf otomatis dari daftar tunggakan belum terhubung.
- Form Login diuji dengan respons API tiruan dan akun fiktif. Hasil ini
  tidak membuktikan penulisan akun atau login pada spreadsheet produksi.

## Hasil yang diterapkan

- Backend menambahkan lapisan pembacaan kolom yang mengenali `No`/`Nomor` di
  kolom A sambil mempertahankan pemetaan lama; kolom bulan iuran ditentukan dari
  header. Config, antrean, anggota, token, bukti, arsip, cache dashboard,
  peraturan, dan log mengikuti skema ini.
- Periode bukti tetap menerima teks seperti “November 2026” dan nilai Date.
  Persetujuan bukti memvalidasi anggota dan bulan iuran lebih dulu; bila target
  tidak ada, bukti tidak berubah status. Bike dan Car ditulis ke tabnya sendiri.
- Penyimpanan URL Drive memakai URL file lengkap. Pencarian subfolder hanya
  memakai folder yang sudah ada. Tidak ada perubahan izin Drive atau trash.
- Config URL empat aset dan GAS diperbarui di key yang diizinkan handoff.
  Aset ditempatkan di folder `Komando/Aset` yang sudah ada. Placeholder kontak,
  rekening, WhatsApp, dan whitelist tidak disentuh.
- Admin menampilkan tautan bukti dan draf WhatsApp inline; tidak ada pesan WA
  yang dikirim otomatis. UI lokal juga menambahkan tab riwayat bukti admin
  (khusus role admin), filter, total terverifikasi, CSV, dan iframe pratinjau
  Drive; Ketua dapat mengunduh riwayat kasnya ke CSV.

## Bukti uji

- `node scripts/test-sheet-schema.cjs`: PASS (kolom No, tab legacy, lookup
  Pengurus, kolom nomor bisnis Peraturan, periode teks/Date, routing Bike/Car,
  riwayat/status/daftar tunggakan simulasi, validasi fail-closed untuk anggota/
  periode rusak, duplikasi, dan role anggota ditolak).
- `npx tsc --noEmit`: PASS.
- Sesudah penambahan tab riwayat/CSV dan pratinjau Drive: `npx tsc --noEmit`
  tetap PASS; UI tambahan belum bisa diuji end-to-end pada preview sampai env
  `GAS_WEB_APP_URL` tersedia.
- Production GAS push berisi 11 file `.gs` yang dilacak; file `.js` duplikat
  tidak ikut. Deployment ID yang sama diperbarui ke @27 dengan signature
  `MYBUILD-29NOV-V5-NO-COLS`; `clasp deployments` mengonfirmasi @27 dan endpoint
  health setelah deploy memberi HTTP 200 dengan signature itu.
- Smoke baca Production: `/ketua`, `/admin`, `/anggota/bayar`, `/anggota/riwayat`;
  endpoint `getPeraturan`, `getAcaraAktif`, `getRiwayatKetua`, `getRiwayatBayar`,
  `getListBelumBayar`, dan `cekStatusIuran` merespons. Tidak ada aksi tulis.
- Pemeriksaan ulang Production `/ketua` pada 29 Nov 2026: keempat tab Calon,
  Acara, Peraturan, dan Keuangan terbuka; tampilan kosong yang terlihat sesuai
  respons data saat diperiksa. Permintaan `/api/gas` yang dipicu tab memberi HTTP
  200, konsol browser tanpa error. Di lebar 390 px dan 1440 px tidak ditemukan
  overflow horizontal. Form simpan tidak dikirim.
- Pemeriksaan ulang tautan Production `/ketua` dari sesi browser terisolasi
  mengalihkan ke `/login`; tanpa sesi autentikasi, isi Ketua tidak dapat
  diverifikasi pada kunjungan ini dan tidak ada kredensial yang digunakan.
- Screenshot Ketua 1440 px dan 390 px: `ketua-desktop.png`, `ketua-mobile.png`.
- Build Next.js terisolasi dengan `npx next build --webpack` lulus; percobaan
  Turbopack sebelumnya macet. `npx tsc --noEmit` juga lulus; tidak ada lint
  script mandiri.
- Preview branch kerja untuk commit `0e21eba` berstatus READY. GET `/api/gas`
  mengembalikan `gasUrlConfigured:false`, sehingga POST proxy tidak dapat
  berjalan sampai owner mengisi/memperbaiki env Preview. Nilai env tidak dibaca
  atau diubah.

## Temuan yang masih perlu tindak lanjut

- Pada akun sesi uji, riwayat menampilkan bukti Oktober dan November sebagai
  DIVERIFIKASI, tetapi November masih dianggap belum lunas oleh `cekStatusIuran`
  dan `getListBelumBayar`. Pemeriksaan baca-saja menemukan Bukti November
  tersimpan sebagai tanggal (cell `Bukti!F2`, tampilan “November 2026”) dan
  statusnya DIVERIFIKASI, tetapi log verifikasinya merekam `bulan:-1`; checkbox
  November di `Iuran_Bike` masih FALSE sementara Oktober TRUE. Ini mengaitkan
  ketidaksesuaian dengan verifikasi lama yang tidak mengenali periodenya; log
  tidak cukup untuk menetapkan versi kode atau pelaku penyebab. Kode aktif kini
  menolak approval bila periode tidak dikenali, dan uji lokal memastikan bukti
  tetap PENDING untuk periode rusak. Bukti dan checkbox produksi tidak disentuh;
  rekonsiliasi tetap menunggu pemilik.
- Kolom `TotalLunas` pada baris uji `Iuran_Bike` bernilai 0 tanpa formula walau
  checkbox Oktober TRUE. `Setup.gs` menambahkan baris dengan nilai awal 0 dan
  tidak ada writer aktif yang memperbarui kolom ini; PWA menghitung total dari
  checkbox dan nominal Config. Tidak ada sel yang diubah. Pemilik perlu
  memastikan apakah kolom itu dimaksudkan sebagai jumlah bulan atau nominal
  rupiah sebelum dibuatkan migrasi/backfill.
- E2E tulis daftar anggota, upload foto/bukti, verifikasi baru, nonaktifkan,
  upload acara, edit peraturan, dan rebuild cache belum dilakukan karena target
  merupakan data produksi dan tidak tersedia staging/cleanup aman. Smoke test
  hanya baca.
- Fitur personal dengan PIN pada URL tidak dibuat: PIN di URL dapat bocor lewat
  riwayat browser/log/referrer dan bertentangan dengan otorisasi sesi server.
  Perlu keputusan desain aman dari pemilik.
- PR #1 sudah digabung sebelum sesi ini; perubahan terbaru berada di PR #2
  sebagai draft untuk direview. Build perlu dijalankan ulang pada mesin yang
  tidak menggantung. Jangan merge ke `main` tanpa persetujuan pemilik.

## File utama yang berubah

`backend/Helpers.gs`, `Config.gs`, `Actions_Anggota.gs`, `Actions_Admin.gs`,
`Actions_Ketua.gs`, `Auth.gs`, `Backup_Purge.gs`; `frontend/app/admin/page.tsx`,
`frontend/lib/gas.ts`, `frontend/next.config.ts`; `scripts/test-sheet-schema.cjs`,
`scripts/build-icons.js`; `docs/RESOURCES.md`, `docs/ARSITEKTUR.md`, dan dua
Screenshot Ketua.
