# Deploy Guide — KOMANDO App

## Prasyarat

- Node.js 20+ (buat frontend + clasp)
- Google account dengan akses ke folder Drive `1FniSu...`
- GitHub akses ke org `menala-Tech`
- Vercel akses ke tim `rifim01-6153s-projects`

---

## Phase 1: Drive + Spreadsheet (via GAS MCP atau manual)

### Opsi A — Via Claude (Google Drive MCP)
Re-auth google-drive MCP via `/mcp`, lalu minta Claude eksekusi.

### Opsi B — Manual
1. Buka Drive parent: https://drive.google.com/drive/folders/1FniSuPTI1DbnrUpt5LaaUfeOlclUpuZT
2. Buat subfolder `Komando/`
3. Di dalam `Komando/`, buat subfolder: `Spreadsheet/`, `Foto_Anggota/{KTP,Selfie,Profil}`, `Bukti_Bayar/`, `Backup_Iuran/`, `Acara/`, `Aset/`
4. Di `Komando/Spreadsheet/`, New → Google Sheets, beri nama `KOMANDO_MASTER`
5. Catat ID Drive folder + Spreadsheet ke `docs/RESOURCES.md`

---

## Phase 2: GAS Backend (clasp)

### Instalasi clasp (sekali per laptop)
```bash
npm install -g @google/clasp
clasp login
```

### Buat project GAS
```bash
cd D:\MENALA\CODEX\Workspace\komando-app\backend

# Opsi 1: bind ke spreadsheet (DISARANKAN)
clasp create --type sheets --title "KOMANDO_GAS_BACKEND" --parentId <SPREADSHEET_ID>

# Opsi 2: standalone
# clasp create --type standalone --title "KOMANDO_GAS_BACKEND"
```

Hasil: file `.clasp.json` + `appsscript.json` auto-generated. Rename
`.clasp.json.template` → `.clasp.json` kalau mau pakai template, atau pakai
hasil clasp create.

### Push kode
```bash
clasp push
```

### Siapkan tab wajib (manual, 1x)

`setupAllSheets` tidak membuat tab — hanya memvalidasi header dan
memformat. Sebelum menjalankan `setupAll`, buat 19 tab berikut manual
di `KOMANDO_MASTER` (urutan bebas, header persis seperti
`SHEET_SCHEMAS` di `backend/Setup.gs`):

`Readme, Config, Antrean, Pengurus, Antrean_Pengurus, Anggota_Bike,
Anggota_Car, Iuran_Bike, Iuran_Car, Bukti, Keuangan, Peraturan, Acara,
Log, Token, Dashboard_Cache, Arsip_Anggota, Bukti_Archive,
Log_Archive`.

### Jalankan setup (di editor GAS)
```bash
clasp open-script
```
Di editor, pilih fungsi `setupAll` → Run → approve permission.

Setup akan:
- Generate `PASSWORD_SALT` (random, 1x)
- Validasi header 19 tab wajib + format banner header + kolom `No`
- Isi default Config (28+ key, tidak menimpa nilai yang sudah ada)
- Pasang 3 time-trigger (backup bulanan, cache rebuild, cache invalidate)

Kalau header tab produksi berbeda dari skema, setup berhenti dengan
pesan `Header tidak cocok ... <nama tab>` tanpa menyentuh data.

### Deploy Web App
Di editor GAS: **Deploy → New deployment**
- Type: **Web app**
- Execute as: **Me (Owner)**
- Who has access: **Anyone**

Copy URL yang dihasilkan → paste ke sel **Config.gasWebAppUrl** di spreadsheet.

---

## Phase 3: GitHub Repo

```bash
cd D:\MENALA\CODEX\Workspace\komando-app
git init
git add .
git commit -m "init: KOMANDO app workspace + GAS backend scaffold"
gh repo create menala-Tech/komando-app --private --source=. --remote=origin --push
```

---

## Phase 4: Frontend (Next.js) — belum di-scaffold

Phase 4 belum dieksekusi. Akan dibuat sebagai Next.js app dengan:
- PWA manifest + service worker
- 3 role route (anggota, admin, ketua)
- Tailwind + shadcn/ui
- Komponen glass + neumorphic sesuai mockup
- Deploy ke Vercel project `komando-app`

Scaffold command (nanti):
```bash
cd D:\MENALA\CODEX\Workspace\komando-app
npx create-next-app@latest frontend --typescript --tailwind --app --no-src-dir
cd frontend
npm install
```

---

## Phase 5: Vercel

### Lewat dashboard
1. Login https://vercel.com/rifim01-6153s-projects
2. Add New → Project → Import dari `menala-Tech/komando-app`
3. Root directory: `frontend/`
4. Environment Variables:
   - `GAS_WEB_APP_URL` = URL dari phase 2
   - `GAS_API_KEY` = random string (shared dengan GAS)
5. Deploy

### Lewat CLI
```bash
npm install -g vercel
cd frontend
vercel link --scope rifim01-6153s-projects
vercel --prod
```

---

## Post-Deploy Checklist

- [ ] `/` di komando-batam.vercel.app → redirect ke `/login`
- [ ] Login dengan ID+password berhasil (butuh seed anggota dulu via GAS)
- [ ] Config tab bisa diedit, PWA pick up perubahan dalam 10 menit
- [ ] Popup "belum bayar" muncul saat anggota belum lunas
- [ ] Upload bukti → masuk ke Drive + tab Bukti dengan status PENDING
- [ ] Admin bisa approve → centang di Iuran_Bike/Car + bulan lunas di kartu anggota
- [ ] Bookmarklet dari halaman admin bisa fetch list + buka modal di WA Web
- [ ] Trigger bulanan jalan: cek `backup_done_YYYY-MM` di PropertiesService

---

## Rollback

- **GAS:** `clasp versions` → `clasp deploy -i <DEPLOYMENT_ID> -V <VERSION_LAMA>`
- **Vercel:** dashboard → Deployments → Promote to Production versi lama
- **Spreadsheet:** File → Version history → Restore

---

## Troubleshooting

### GAS error "Script function not found: doPost"
→ Pastikan sudah `clasp push` + reload deployment.

### Vercel 500 saat panggil GAS
→ Cek `GAS_WEB_APP_URL` di env Vercel. Hit URL langsung dari browser; harus tampil health page.

### Anggota tidak bisa login
→ Cek `PASSWORD_SALT` ada di PropertiesService GAS (`setupSalt` sudah jalan).

### Popup acara tidak muncul
→ Cek tab `Acara` kolom `Aktif` = TRUE + `TglMulai` ≤ today ≤ `TglSelesai`.
