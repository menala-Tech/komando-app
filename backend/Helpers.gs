/**
 * Helpers — akses sheet, lock service, logging, ID generator.
 */

// ID spreadsheet KOMANDO_MASTER (dibuat manual oleh owner).
// Kalau pernah pindah/ganti file, update di sini + jalankan `clasp push`.
const SPREADSHEET_ID = '1_bqx3lfxyqNGbQDBnl8ql2jct_uYx6UBEYVOVKXllQY';

function getSS_() {
  if (SPREADSHEET_ID) return SpreadsheetApp.openById(SPREADSHEET_ID);
  return SpreadsheetApp.getActiveSpreadsheet();
}

function getSheet_(name) {
  return getSheetView_(name).sh;
}

/**
 * Tampilan kolom data yang tetap kompatibel dengan urutan lama GAS.
 * `sh` memakai indeks logis (tanpa kolom No); kolom fisik No dideteksi
 * otomatis agar caller tidak menambahkan offset atau No untuk kedua kalinya.
 */
function getSheetView_(name) {
  const physical = getSS_().getSheetByName(name);
  if (!physical) throw new Error('Tab tidak ditemukan: ' + name);
  const skipCol = hasNumberColumn_(physical) ? 1 : 0;
  const view = {
    physical: physical,
    skipCol: skipCol,
    dataStartCol: 1 + skipCol,
    appendNo: skipCol === 1,
    nextNoForAppend: function () { return Math.max(1, physical.getLastRow()); }
  };
  view.sh = logicalSheet_(physical, view);
  return view;
}

/** Cari posisi bulan pada tab iuran berdasar header, bukan asumsi nomor kolom. */
function getBulanCol_(sheet, bulanIdx) {
  if (!Number.isInteger(bulanIdx) || bulanIdx < 0 || bulanIdx > 11) {
    throw new Error('Indeks bulan harus 0..11');
  }
  const lastCol = sheet.getLastColumn();
  if (lastCol < 1) throw new Error('Header tab iuran kosong');
  const headers = sheet.getRange(1, 1, 1, lastCol).getDisplayValues()[0]
    .map(function (value) { return String(value || '').trim().toLocaleLowerCase('id-ID'); });
  const aliases = [BULAN_ID_SHORT[bulanIdx], BULAN_ID[bulanIdx]].map(function (value) {
    return value.toLocaleLowerCase('id-ID');
  });
  const index = headers.findIndex(function (value) { return aliases.indexOf(value) >= 0; });
  if (index < 0) throw new Error('Kolom bulan tidak ditemukan: ' + BULAN_ID[bulanIdx]);
  return index + 1;
}

function hasNumberColumn_(sheet) {
  const first = String(sheet.getRange(1, 1).getDisplayValue() || '').trim().toLowerCase();
  if (first !== 'nomor' && first !== 'no') return false;
  const schema = typeof SHEET_SCHEMAS !== 'undefined' && SHEET_SCHEMAS[sheet.getName()];
  if (!schema || !schema.headers.length) return false;
  const second = String(sheet.getRange(1, 2).getDisplayValue() || '').trim().toLowerCase();
  return second === schema.headers[0].toLowerCase();
}

/**
 * Expose the historical GAS column layout while a visible `Nomor` column is
 * stored at physical column A. This keeps the backend compatible during and
 * after the spreadsheet migration.
 */
function logicalSheet_(sheet, view) {
  const offset = view ? view.skipCol : (hasNumberColumn_(sheet) ? 1 : 0);
  return new Proxy(sheet, {
    get: function (target, property) {
      if (property === 'getRange') {
        return function () {
          const args = Array.prototype.slice.call(arguments);
          if (typeof args[0] === 'number' && typeof args[1] === 'number') args[1] += offset;
          else if (typeof args[0] === 'string' && offset) args[0] = shiftA1Columns_(args[0], offset);
          return target.getRange.apply(target, args);
        };
      }
      if (property === 'appendRow') {
        return function (row) {
          const nextNo = view ? view.nextNoForAppend() : Math.max(1, target.getLastRow());
          return target.appendRow.apply(target, offset ? [ [nextNo].concat(row) ] : [row]);
        };
      }
      if (property === 'getLastColumn') {
        return function () { return Math.max(0, target.getLastColumn() - offset); };
      }
      if (property === 'setColumnWidth') {
        return function (column, width) { return target.setColumnWidth(column + offset, width); };
      }
      if (property === 'autoResizeColumns') {
        return function (start, count) { return target.autoResizeColumns(start + offset, count); };
      }
      const value = target[property];
      return typeof value === 'function' ? value.bind(target) : value;
    }
  });
}

/** Sinkronkan nomor tampilan setelah operasi yang memindahkan baris sekaligus. */
function renumberDisplayNo_(name) {
  const view = getSheetView_(name);
  if (!view.appendNo) return;
  const last = view.physical.getLastRow();
  if (last < 2) return;
  const values = Array.from({ length: last - 1 }, function (_, i) { return [i + 1]; });
  view.physical.getRange(2, 1, values.length, 1).setValues(values);
}

function shiftA1Columns_(range, offset) {
  return String(range).replace(/(^|!|:)(\$?)([A-Z]+)(\$?\d+)/g, function (match, prefix, dollar, letters, row) {
    let column = 0;
    for (let i = 0; i < letters.length; i++) column = column * 26 + letters.charCodeAt(i) - 64;
    column += offset;
    let shifted = '';
    while (column > 0) {
      const remainder = (column - 1) % 26;
      shifted = String.fromCharCode(65 + remainder) + shifted;
      column = Math.floor((column - 1) / 26);
    }
    return prefix + dollar + shifted + row;
  });
}

function withLock_(fn) {
  const lock = LockService.getScriptLock();
  try {
    lock.waitLock(10000);
    return fn();
  } finally {
    try { lock.releaseLock(); } catch (_) {}
  }
}

function logAudit_(aktor, aksi, target, detail) {
  try {
    const sh = getSheet_('Log');
    sh.appendRow([
      new Date(),
      aktor || 'system',
      aksi,
      target || '',
      typeof detail === 'object' ? JSON.stringify(detail) : String(detail || '')
    ]);
  } catch (err) {
    console.error('logAudit_ failed:', err);
  }
}

function logError_(where, err) {
  console.error('[' + where + ']', err && err.stack ? err.stack : err);
  try {
    logAudit_('system', 'ERROR', where, String(err && err.stack ? err.stack : err));
  } catch (_) {}
}

/**
 * Generate ID anggota format K-YYMM-XXXX dengan auto-increment per bulan.
 * Counter disimpan di PropertiesService supaya aman dari race.
 */
function nextIdAnggota_() {
  const now = new Date();
  const yymm = Utilities.formatDate(now, 'Asia/Jakarta', 'yyMM');
  const props = PropertiesService.getScriptProperties();
  const key = 'id_counter_' + yymm;

  // Floor counter dari sheet supaya seed manual / import tidak bentrok.
  // Scan Anggota_Bike + Anggota_Car untuk ID bulan ini, ambil maks urutan.
  var maxSeen = 0;
  const prefix = 'K-' + yymm + '-';
  ['Anggota_Bike', 'Anggota_Car'].forEach(function (tab) {
    try {
      const sh = getSheet_(tab);
      const last = sh.getLastRow();
      if (last < 2) return;
      const ids = sh.getRange(2, 1, last - 1, 1).getValues();
      for (var i = 0; i < ids.length; i++) {
        const v = String(ids[i][0] || '');
        if (v.indexOf(prefix) === 0) {
          const n = Number(v.slice(prefix.length));
          if (!isNaN(n) && n > maxSeen) maxSeen = n;
        }
      }
    } catch (err) { /* tab mungkin belum ada */ }
  });

  const stored = Number(props.getProperty(key) || '0');
  const base = Math.max(stored, maxSeen);
  const next = base + 1;
  props.setProperty(key, String(next));
  return prefix + ('0000' + next).slice(-4);
}

/**
 * Random token (untuk session, form daftar, reset password).
 */
function randomToken_(len) {
  const bytes = Utilities.getUuid().replace(/-/g, '') + Utilities.getUuid().replace(/-/g, '');
  return bytes.slice(0, len || 32);
}

/**
 * Hash password dengan HMAC-SHA256 + salt dari PropertiesService.
 */
function hashPassword_(password) {
  const salt = PropertiesService.getScriptProperties().getProperty('PASSWORD_SALT');
  if (!salt) throw new Error('PASSWORD_SALT belum di-set. Jalankan setupSalt() dulu.');
  const sig = Utilities.computeHmacSha256Signature(password, salt);
  return Utilities.base64Encode(sig);
}

function setupSalt() {
  const props = PropertiesService.getScriptProperties();
  if (props.getProperty('PASSWORD_SALT')) {
    throw new Error('PASSWORD_SALT sudah ada. JANGAN ganti (semua password lama akan invalid).');
  }
  props.setProperty('PASSWORD_SALT', randomToken_(48));
  console.log('PASSWORD_SALT dibuat. Backup di tempat aman.');
}

/**
 * Format Rupiah, mis. 50000 → "Rp 50.000"
 */
function formatRupiah_(angka) {
  const n = Number(angka || 0);
  return 'Rp ' + n.toLocaleString('id-ID');
}

/**
 * Cari anggota berdasarkan ID di tab Anggota_Bike dulu, lalu Anggota_Car.
 * Return { tabName, row, data } atau null.
 *
 * Tampilan logis getSheet_ otomatis melewati kolom No bila ada. Fungsi ini
 * membaca data mulai kolom ID sehingga indeks `data` tetap:
 * d[0]=ID, d[1]=Nama, ..., d[9]=Password, d[10]=Status, d[11]=TglGabung,
 * d[12]=FotoProfil_URL. Semua pemanggil setValue yang targetkan kolom
 * historis (Password = col 10, Status = col 11, FotoProfil = col 13).
 */
function findAnggota_(idAnggota) {
  const id = String(idAnggota || '').toUpperCase();
  if (!id) return null;
  for (const tabName of ['Anggota_Bike', 'Anggota_Car']) {
    const sh = getSheet_(tabName);
    const last = sh.getLastRow();
    if (last < 2) continue;
    const ids = sh.getRange(2, 1, last - 1, 1).getValues().flat();
    const idx = ids.findIndex((x) => String(x).toUpperCase() === id);
    if (idx >= 0) {
      const data = sh.getRange(idx + 2, 1, 1, sh.getLastColumn()).getValues()[0];
      return { tabName, row: idx + 2, data };
    }
  }
  return null;
}

/**
 * Masking NIK: 31•••••••1234
 */
function maskNik_(nik) {
  const s = String(nik || '');
  if (s.length < 8) return s;
  return s.slice(0, 2) + '•'.repeat(Math.max(1, s.length - 6)) + s.slice(-4);
}

/**
 * Masking nomor WA: 0812•••••1234 → tetap tampil awal + akhir
 */
function maskPhone_(wa) {
  const s = String(wa || '');
  if (s.length < 7) return s;
  return s.slice(0, 4) + '•••' + s.slice(-3);
}

/**
 * Format tanggal ke 'yyyy-MM-dd' WIB kalau Date object, else biarkan.
 */
function fmtDate_(v) {
  if (v instanceof Date && !isNaN(v)) {
    return Utilities.formatDate(v, 'Asia/Jakarta', 'yyyy-MM-dd');
  }
  return v || '';
}

/**
 * Resolve subfolder Drive Komando/ by name, pakai cache.
 * Hindari lookup berulang untuk nama yang sama.
 *
 * Contoh: getKomandoSubfolder_('Bukti_Bayar') → DriveApp.Folder object
 *         getKomandoSubfolder_('Foto_Anggota/KTP') → nested lookup
 */
function getKomandoSubfolder_(relativePath) {
  const cache = CacheService.getScriptCache();
  const cacheKey = 'drive_folder_' + relativePath;
  const cachedId = cache.get(cacheKey);
  if (cachedId) return DriveApp.getFolderById(cachedId);

  const rootId = getConfigValue_('driveKomandoFolderId');
  if (!rootId) throw new Error('driveKomandoFolderId belum di-set di Config');

  const parts = relativePath.split('/').filter(Boolean);
  let current = DriveApp.getFolderById(rootId);
  for (const name of parts) {
    const iter = current.getFoldersByName(name);
    if (!iter.hasNext()) throw new Error('Subfolder tidak ditemukan: ' + name + ' (di dalam ' + current.getName() + ')');
    current = iter.next();
  }
  cache.put(cacheKey, current.getId(), 3600); // cache 1 jam
  return current;
}

/**
 * Upload file ke subfolder Komando. Return URL yang bisa disimpan di sheet.
 */
function uploadToKomando_(relativePath, filename, blob) {
  const folder = getKomandoSubfolder_(relativePath);
  const file = folder.createFile(blob).setName(filename);
  return {
    id: file.getId(),
    url: file.getUrl(),
    name: file.getName()
  };
}

/** Ambil ID dari ID mentah lama atau URL Drive penuh yang baru disimpan. */
function driveFileId_(value) {
  const text = String(value || '').trim();
  if (!text) return '';
  const match = text.match(/\/d\/([A-Za-z0-9_-]{10,})/) || text.match(/[?&]id=([A-Za-z0-9_-]{10,})/);
  return match ? match[1] : text;
}

/**
 * Resolve subfolder Komando; buat bila belum ada (termasuk nested).
 * Dipanggil untuk Bukti_Bayar/YYYY-MM (rotasi bulanan), Foto_KTP,
 * Foto_Selfie, Foto_Profil. Nama segment selalu konstan dari kode
 * (bukan input user bebas) sehingga tidak ada risiko polusi folder.
 * Tidak cache — hasil create perlu segera terlihat tanpa invalidasi.
 */
function getOrCreateKomandoSubfolder_(relativePath) {
  const rootId = getConfigValue_('driveKomandoFolderId');
  if (!rootId) throw new Error('driveKomandoFolderId belum di-set di Config');
  const parts = String(relativePath).split('/').filter(Boolean);
  let current = DriveApp.getFolderById(rootId);
  for (const name of parts) {
    const iter = current.getFoldersByName(name);
    current = iter.hasNext() ? iter.next() : current.createFolder(name);
  }
  return current;
}

/**
 * Nama bulan Indonesia, 0-based (0=Jan ... 11=Des)
 */
const BULAN_ID = ['Januari','Februari','Maret','April','Mei','Juni','Juli','Agustus','September','Oktober','November','Desember'];
const BULAN_ID_SHORT = ['Jan','Feb','Mar','Apr','Mei','Jun','Jul','Agt','Sep','Okt','Nov','Des'];

/** Parse periode Bukti yang tersimpan sebagai teks baru atau Date lama. */
function parseBulanBukti_(value) {
  if (value instanceof Date && !isNaN(value.getTime())) {
    return { bulan: value.getMonth(), tahun: value.getFullYear() };
  }
  const parts = String(value || '').trim().split(/\s+/);
  if (parts.length < 2) return null;
  const month = parts[0].toLocaleLowerCase('id-ID');
  const idx = BULAN_ID.findIndex(function (name) { return name.toLocaleLowerCase('id-ID') === month; });
  const year = Number(parts[1]);
  if (idx < 0 || !Number.isInteger(year) || year < 1 || year > 9999) return null;
  return { bulan: idx, tahun: year };
}

function namaBulan_(idx, short) {
  return short ? BULAN_ID_SHORT[idx] : BULAN_ID[idx];
}

// Jabatan display saja: tidak mempengaruhi autentikasi/role.
function getJabatanPengurus_(idAnggota) {
  const id = String(idAnggota || "").trim().toUpperCase();
  if (!id) return "";
  let tab;
  try { tab = getSheet_('Pengurus'); } catch (_) { return ''; }
  if (tab.getLastRow() < 2) return "";
  // Skema logis: ID Anggota, Jabatan; No fisik dilewati oleh getSheet_.
  const rows = tab.getRange(2, 1, tab.getLastRow() - 1, 2).getDisplayValues();
  const match = rows.filter(function (r) { return String(r[0]).trim().toUpperCase() === id; });
  return match.length === 1 ? String(match[0][1]).trim() : "";
}
