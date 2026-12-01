/**
 * Config reader — baca tab `Config` sebagai key-value.
 * Cache 5 menit via CacheService untuk mengurangi hit ke sheet.
 *
 * Tab `Config` fisik: A = No, B = Key, C = Value, D = Keterangan.
 * getSheet_ mempertahankan indeks logis lama (Key/Value/Keterangan = 1/2/3).
 * Baris 1 = header, data mulai baris 2.
 */

const CONFIG_CACHE_KEY = 'komando_config_v2';
const CONFIG_CACHE_TTL = 300; // 5 menit

function getConfigAll_() {
  const cache = CacheService.getScriptCache();
  const cached = cache.get(CONFIG_CACHE_KEY);
  if (cached) return JSON.parse(cached);

  const sh = getSheet_('Config');
  // `getSheet_` otomatis melewati kolom No bila ada; gunakan kolom logis Key=1,
  // Value=2 agar tidak menggeser dua kali.
  const values = sh.getRange(2, 1, Math.max(1, sh.getLastRow() - 1), 2).getValues();
  const config = {};
  for (const row of values) {
    const key = String(row[0] || '').trim();
    if (!key) continue;
    config[key] = row[1];
  }

  cache.put(CONFIG_CACHE_KEY, JSON.stringify(config), CONFIG_CACHE_TTL);
  return config;
}

function getConfigValue_(key, defaultValue) {
  const cfg = getConfigAll_();
  return cfg[key] !== undefined && cfg[key] !== '' ? cfg[key] : defaultValue;
}

function invalidateConfigCache_() {
  CacheService.getScriptCache().remove(CONFIG_CACHE_KEY);
}

// Action publik untuk force-refresh config cache setelah edit via Sheet UI
// (misal admin edit whitelistAdmin). Hanya mem-flush cache, tidak mengembalikan
// data sensitif.
function flushConfigCache_() {
  invalidateConfigCache_();
  return { ok: true, data: { flushed: true, ts: new Date().toISOString() } };
}

// Action: dipanggil PWA untuk ambil config publik (filter yang aman saja)
function getConfig_(payload, sessionToken) {
  const cfg = getConfigAll_();
  const publicKeys = [
    'namaKomunitas', 'namaPendek', 'mottoUtama', 'namaKetua', 'jabatanKetua',
    'nominalIuranFlat', 'nominalIuranMin', 'nominalIuranMaks',
    'noAdminUtama', 'bankTujuan', 'noRekening', 'namaRekening',
    'waGrupBikeInvite', 'waGrupCarInvite', 'logoBersama_URL', 'logoBike_URL',
    'logoCar_URL', 'fotoKetua_URL', 'templateBayarKonfirmasi', 'templatePopupBelumBayar'
  ];
  const publicConfig = {};
  for (const k of publicKeys) {
    if (cfg[k] !== undefined) publicConfig[k] = cfg[k];
  }
  return { ok: true, data: publicConfig };
}

/**
 * Tambahkan hanya key Config yang belum ada. Nilai yang telah diatur owner
 * tidak pernah ditimpa oleh fungsi setup.
 */
function setupConfigDefaults() {
  const sh = getSheet_('Config');
  const defaults = [
    ['key', 'value', 'keterangan'],
    ['namaKomunitas', 'Komunitas Andalan Driver Online (Komando) Batam', 'Nama resmi, tampil di login+footer'],
    ['namaPendek', 'KOMANDO BATAM', 'Judul tab browser + header PWA'],
    ['mottoUtama', 'Tidak Harus Sedarah Untuk Bersaudara — Salam Satu Aspal', 'Motto di login, footer, template WA'],
    ['namaKetua', 'Feryandi Tarigan, S.H', 'Tampil di login + tanda tangan template'],
    ['jabatanKetua', 'Ketua Umum KOMANDO', 'Tampil di login'],
    ['nominalIuranFlat', 50000, 'Nominal iuran bulanan Rp target (angka)'],
    ['nominalIuranMin', 20000, 'Batas bawah nominal bukti bayar (angka). Driver boleh bayar >= nilai ini'],
    ['nominalIuranMaks', 50000, 'Batas atas nominal bukti bayar (angka). Default = nominalIuranFlat'],
    ['noAdminUtama', '62812XXXXXXX', 'WA admin utama, format internasional tanpa +'],
    ['bankTujuan', 'BCA', 'Bank untuk transfer iuran'],
    ['noRekening', '1234567890', 'Nomor rekening tujuan'],
    ['namaRekening', 'KOMANDO BATAM', 'Nama pemilik rekening'],
    ['waGrupBikeInvite', 'https://chat.whatsapp.com/XXX', 'Link invite grup WA R2'],
    ['waGrupCarInvite', 'https://chat.whatsapp.com/YYY', 'Link invite grup WA R4'],
    ['logoBersama_URL', '', 'URL Drive logo bersama (7 badge)'],
    ['logoBike_URL', '', 'URL Drive logo R2 Bike'],
    ['logoCar_URL', '', 'URL Drive logo R4 Car'],
    ['fotoKetua_URL', '', 'URL Drive foto ketua PNG (sudah bg removal)'],
    ['templateGrupBike', '📢 PENGINGAT IURAN KOMANDO R2 - {bulan}\nBatas bayar: {tglLimit}\n\nYang belum bayar bulan ini ({jumlahBelum} anggota R2):\n{listAnggota}\n\nTransfer: {bankTujuan} {noRekening}\na.n. {namaRekening}\n\n🏍️ Salam Satu Aspal 🙏', 'Template broadcast grup R2'],
    ['templateGrupCar', '📢 PENGINGAT IURAN KOMANDO R4 - {bulan}\nBatas bayar: {tglLimit}\n\nYang belum bayar bulan ini ({jumlahBelum} anggota R4):\n{listAnggota}\n\nTransfer: {bankTujuan} {noRekening}\na.n. {namaRekening}\n\n🚗 Salam Satu Aspal 🙏', 'Template broadcast grup R4'],
    ['templateIndividuBike', 'Halo {nama},\n\nIuran {bulan} (ID: {id}) belum tercatat. Mohon transfer ke {bankTujuan} {noRekening} a.n. {namaRekening}.\n\nUpload bukti di {linkPWA}.\n\n🏍️ Terima kasih 🙏\n\nAdmin KOMANDO', 'DM individu R2'],
    ['templateIndividuCar', 'Halo {nama},\n\nIuran {bulan} (ID: {id}) belum tercatat. Mohon transfer ke {bankTujuan} {noRekening} a.n. {namaRekening}.\n\nUpload bukti di {linkPWA}.\n\n🚗 Terima kasih 🙏\n\nAdmin KOMANDO', 'DM individu R4'],
    ['templateAccept', 'Halo {nama},\n\nSelamat! 🎉\nPengajuan keanggotaan Anda telah DISETUJUI.\n\nID Anggota: {id}\nPassword: {password}\n\nSilakan login di: {linkPWA}\n\nMohon simpan kredensial dengan baik.\nSelamat bergabung di komunitas 🤝\n\nSalam hangat,\n{namaPemutus}', 'Template WA konfirmasi diterima'],
    ['templateReject', 'Halo {nama},\n\nTerima kasih atas minat Anda untuk bergabung dengan komunitas kami.\n\nMohon maaf, setelah pertimbangan matang, pengajuan Anda belum dapat kami terima saat ini dengan alasan:\n\n{alasan}\n\nAnda dipersilakan mencoba kembali di kesempatan berikutnya 🙏\n\nSalam hormat,\n{namaPemutus}', 'Template WA penolakan'],
    ['templateBayarKonfirmasi', 'Halo Admin KOMANDO,\n\nSaya sudah bayar iuran:\nID: {id}\nNama: {nama}\nBulan: {bulan}\nNominal: Rp {nominal}\nTransfer: {tanggal}\n\nBukti: {linkBukti}\n\nMohon diverifikasi. Terima kasih 🙏', 'Konfirmasi dari anggota ke admin'],
    ['templatePopupBelumBayar', 'Halo {nama},\n\nMohon maaf mengingatkan, iuran bulan {bulan} belum tercatat di sistem kami.\n\nMohon kesediaannya untuk melunasi agar operasional komunitas tetap berjalan 🙏\n\nNominal: Rp {nominal}', 'Popup reminder di PWA'],
    ['tglReminder1', 5, 'Tanggal reminder ke-1'],
    ['tglReminder2', 15, 'Tanggal reminder ke-2'],
    ['tglReminder3', 25, 'Tanggal reminder ke-3'],
    ['gasWebAppUrl', '', 'URL Web App GAS (diisi setelah deploy)'],
    ['frontendUrl', 'https://komando-batam.vercel.app', 'URL PWA frontend'],
    ['driveKomandoFolderId', '1ork8m42BXRt_lthsf98ggb5bJfm6Go-B', 'Root folder Drive — semua subfolder resolve dari sini'],
    ['driveSpreadsheetFolderId', '1qoDVGyIYnfZjwQM5CgkUmNiPwROvd5WK', 'Folder Spreadsheet/'],
    ['driveFotoAnggotaFolderId', '19MJ3MDFxSnQmeWTrzCZaHxrGOQ7pbSRL', 'Folder Foto_Anggota/'],
    ['whitelistAdmin', '', 'ID anggota role admin, dipisah koma. Contoh: K-2611-0001,K-2611-0002'],
    ['whitelistKetua', '', 'ID anggota role ketua, dipisah koma']
  ];
  const existing = getConfigAll_();
  defaults.slice(1).forEach(function (row) {
    if (existing[row[0]] === undefined) sh.appendRow(row);
  });
  setupAllSheets();
  invalidateConfigCache_();
}
