# KOMANDO GAS Backend

Google Apps Script backend untuk PWA KOMANDO Batam. Dideploy sebagai **Web App**,
dipanggil oleh frontend via HTTPS POST.

## File Structure

- `WebApp.gs` — entry point (`doPost` + routing)
- `Config.gs` — reader tab `Config` + cache 5 menit + default values
- `Auth.gs` — session token + login
- `Actions_Anggota.gs` — daftar, bayar, profil, riwayat
- `Actions_Admin.gs` — antrean, verifikasi bukti, broadcast data
- `Actions_Ketua.gs` — dashboard, review calon, upload acara
- `Backup_Purge.gs` — snapshot bulanan + arsip otomatis
- `Trigger.gs` — pasang time-based triggers
- `Setup.gs` — inisialisasi 16 tab + default config (jalankan 1x)
- `Helpers.gs` — sheet accessor, lock service, hash, ID generator
- `appsscript.json` — manifest (scope, timezone, webapp config)

## Setup Pertama (Manual Step)

### 1. Buat Spreadsheet master
```
File → New → Spreadsheet → beri nama "KOMANDO_MASTER"
```
Pindah ke folder Drive `Komunitas_Backup_1FniSu.../Komando/Spreadsheet/`.

### 2. Bind GAS ke spreadsheet (via clasp)
```bash
cd D:\MENALA\CODEX\Workspace\komando-app\backend

# login sekali di laptop
clasp login

# create project baru bound ke spreadsheet
clasp create --type sheets --title "KOMANDO_GAS_BACKEND" --parentId <SPREADSHEET_ID>

# push semua .gs
clasp push

# buka di editor
clasp open-script
```

### 3. Rename .clasp.json.template → .clasp.json
Edit `scriptId` dengan ID yang dihasilkan `clasp create`.

### 4. Di editor GAS, jalankan:
```javascript
setupAll()
```
Fungsi ini:
- Generate `PASSWORD_SALT` (1x, jangan diulang)
- Buat 16 tab + header + format
- Isi default config
- Pasang time-triggers (backup bulanan, cache rebuild)

### 5. Deploy sebagai Web App
```
Deploy → New deployment → Type: Web app
Execute as: Me (Owner)
Who has access: Anyone
```
Copy URL, paste ke sel **Config.gasWebAppUrl**.

### 6. Frontend baca URL dari `/api/config` endpoint yang proxy ke GAS Web App.

## Deploy Perubahan

```bash
clasp push         # upload perubahan ke GAS
clasp deployments  # list deployment
clasp deploy -i <DEPLOYMENT_ID>  # update deployment lama (biar URL tetap sama)
```

**JANGAN** buat deployment baru tiap push — URL berubah = PWA harus update config.
Update deployment yang sama pakai `-i <DEPLOYMENT_ID>`.

## Testing

Dari browser, buka `<WEB_APP_URL>` → tampil health check.

Dari terminal:
```bash
curl -X POST <WEB_APP_URL> \
  -H "Content-Type: application/json" \
  -d '{"action":"health"}'
```

## Keamanan

- Password: `HMAC-SHA256(password, SALT)` — SALT disimpan di `PropertiesService`
- Session: random 40-char token, TTL 7 hari, disimpan di tab `Token`
- Setiap action write pakai `withLock_()` untuk anti-race
- Audit log di tab `Log` untuk setiap aksi penting
- Role guard di tiap action via `requireRole_()`
