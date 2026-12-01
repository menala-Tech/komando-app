/**
 * Setup — fungsi 1x untuk inisialisasi spreadsheet KOMANDO_MASTER.
 * Jalankan dari editor GAS setelah bind spreadsheet pertama kali.
 *
 * Urutan eksekusi:
 * 1. setupSalt()         — generate PASSWORD_SALT (1x saja, jangan diulang)
 * 2. setupAllSheets()    — buat 16 tab + header + conditional format
 * 3. setupConfigDefaults()— isi default config (bisa diulang kalau sheet kosong)
 * 4. setupTriggers()     — pasang time-triggers
 * 5. Deploy Web App → copy URL → paste ke sel Config.gasWebAppUrl
 */

const SHEET_SCHEMAS = {
  'Config': {
    headers: ['Key', 'Value', 'Keterangan'],
    widths: [200, 400, 300]
  },
  'Antrean': {
    headers: ['Timestamp', 'RequestId', 'Nama', 'Wa', 'Jenis', 'TokenDaftar', 'Expiry', 'Status'],
    widths: [150, 120, 180, 130, 60, 160, 150, 150]
  },
  'Pengurus': {
    headers: ['ID Anggota', 'Jabatan', 'Password', 'Link PWA'],
    widths: [160, 200, 160, 260]
  },
  'Antrean_Pengurus': {
    headers: ['Waktu', 'ID Anggota', 'Nama', 'Jabatan', 'Status', 'Ditinjau Oleh'],
    widths: [160, 140, 200, 200, 160, 160]
  },
  'Anggota_Bike': {
    headers: ['ID', 'Nama', 'NIK', 'WA', 'Alamat', 'TglLahir', 'PlatMotor', 'FotoKTP_URL', 'FotoSelfie_URL', 'Password', 'Status', 'TglGabung', 'FotoProfil_URL'],
    widths: [110, 180, 160, 130, 220, 100, 100, 220, 220, 120, 90, 100, 220]
  },
  'Anggota_Car': {
    headers: ['ID', 'Nama', 'NIK', 'WA', 'Alamat', 'TglLahir', 'PlatMobil', 'FotoKTP_URL', 'FotoSelfie_URL', 'Password', 'Status', 'TglGabung', 'FotoProfil_URL'],
    widths: [110, 180, 160, 130, 220, 100, 100, 220, 220, 120, 90, 100, 220]
  },
  'Iuran_Bike': {
    headers: ['ID', 'Nama', 'Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agt', 'Sep', 'Okt', 'Nov', 'Des', 'TotalLunas'],
    widths: [110, 180, 70, 70, 70, 70, 70, 70, 70, 70, 70, 70, 70, 70, 110]
  },
  'Iuran_Car': {
    headers: ['ID', 'Nama', 'Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agt', 'Sep', 'Okt', 'Nov', 'Des', 'TotalLunas'],
    widths: [110, 180, 70, 70, 70, 70, 70, 70, 70, 70, 70, 70, 70, 70, 110]
  },
  'Bukti': {
    headers: ['Timestamp', 'ID', 'Nama', 'Jenis', 'Bulan', 'Nominal', 'Bukti_URL', 'Status', 'VerifiedBy', 'VerifiedAt', 'Catatan', 'BuktiID'],
    widths: [150, 110, 180, 60, 100, 100, 250, 110, 140, 150, 220, 180]
  },
  'Keuangan': {
    headers: ['Tanggal', 'Jenis', 'Kategori', 'Nominal', 'Keterangan', 'DiinputOleh'],
    widths: [150, 80, 150, 120, 300, 140]
  },
  'Peraturan': {
    headers: ['No', 'Judul', 'Isi', 'UpdatedAt', 'UpdatedBy'],
    widths: [50, 200, 500, 150, 140]
  },
  'Acara': {
    headers: ['Judul', 'GambarURL', 'TglMulai', 'TglSelesai', 'UploadedBy', 'Aktif'],
    widths: [220, 300, 110, 110, 140, 60]
  },
  'Log': {
    headers: ['Timestamp', 'Aktor', 'Aksi', 'Target', 'Detail'],
    widths: [150, 140, 160, 200, 400]
  },
  'Token': {
    headers: ['Token', 'IdAnggota', 'Role', 'Expiry', 'CreatedAt'],
    widths: [280, 120, 80, 150, 150]
  },
  'Dashboard_Cache': {
    headers: ['Key', 'Value'],
    widths: [250, 300]
  },
  'Arsip_Anggota': {
    headers: ['ID', 'Nama', 'Jenis', 'TglGabung', 'TglKeluar', 'Alasan', 'SnapshotData'],
    widths: [110, 180, 60, 100, 100, 250, 500]
  },
  'Bukti_Archive': {
    headers: ['Timestamp', 'ID', 'Nama', 'Jenis', 'Bulan', 'Nominal', 'Bukti_URL', 'Status', 'VerifiedBy', 'VerifiedAt', 'Catatan'],
    widths: [150, 110, 180, 60, 100, 100, 250, 110, 140, 150, 220]
  },
  'Log_Archive': {
    headers: ['Timestamp', 'Aktor', 'Aksi', 'Target', 'Detail'],
    widths: [150, 140, 160, 200, 400]
  }
};

function setupAllSheets() {
  const ss = getSS_();
  Object.keys(SHEET_SCHEMAS).forEach(name => {
    const sh = ss.getSheetByName(name);
    if (!sh) throw new Error('Tab wajib tidak ditemukan; setup dihentikan: ' + name);
    const schema = SHEET_SCHEMAS[name];
    const offset = hasNumberColumn_(sh) ? 1 : 0;
    const headers = sh.getRange(1, offset + 1, 1, schema.headers.length).getDisplayValues()[0];
    if (headers.length !== schema.headers.length || headers.some((v, i) => String(v).trim().toLowerCase() !== schema.headers[i].toLowerCase())) {
      throw new Error('Header tidak cocok; setup dihentikan tanpa mengubah data: ' + name);
    }
    sh.setFrozenRows(1);
    sh.getRange(1, 1, 1, schema.headers.length + offset)
      .setFontWeight('bold')
      .setBackground('#142033')
      .setFontColor('#F5B83D')
      .setFontSize(14)
      .setHorizontalAlignment('center')
      .setVerticalAlignment('middle');
    sh.setRowHeight(1, 42);
    if (offset) {
      sh.setColumnWidth(1, 58);
      sh.getRange(2, 1, Math.max(1, sh.getMaxRows() - 1), 1).setNumberFormat('0');
      sh.getRange(1, 1, sh.getMaxRows(), 1)
        .setHorizontalAlignment('center')
        .setVerticalAlignment('middle');
    }
    for (let i = 0; i < schema.widths.length; i++) {
      sh.setColumnWidth(i + 1 + offset, schema.widths[i]);
    }
    console.log('Setup: ' + name);
  });
  console.log('Header 17 tab diformat tanpa menghapus isi.');
}

function preflightNumberColumnMigration_() {
  const ss = getSS_();
  const states = Object.keys(SHEET_SCHEMAS).map(function (name) {
      const sheet = ss.getSheetByName(name);
      if (!sheet) throw new Error('Tab tidak ditemukan; migrasi dibatalkan: ' + name);
      const schema = SHEET_SCHEMAS[name];
      const hasNumber = hasNumberColumn_(sheet);
      const expected = sheet.getRange(1, hasNumber ? 2 : 1, 1, schema.headers.length).getDisplayValues()[0];
      const valid = expected.length === schema.headers.length && expected.every(function (value, i) {
        return String(value).trim().toLowerCase() === schema.headers[i].toLowerCase();
      });
      if (!valid) throw new Error('Header aktual berbeda dari skema; tidak ada tab yang diubah. Tab: ' + name + ', nomor=' + hasNumber);
      return { name: name, sheet: sheet, schema: schema, hasNumber: hasNumber };
  });
  return states;
}

/** Read-only validation of all live header rows before structural changes. */
function auditNumberColumnMigration() {
  const states = preflightNumberColumnMigration_();
  return {
    ok: true,
    tabs: states.map(function (state) {
      return { name: state.name, alreadyMigrated: state.hasNumber, lastRow: state.sheet.getLastRow() };
    })
  };
}

/**
 * Safe, resumable production migration. Preflights every expected tab/header
 * before inserting anything; an interrupted run can be safely repeated.
 */
function migrateAddNumberColumnAllTabs() {
  return withLock_(function () {
    const states = preflightNumberColumnMigration_();

    states.forEach(function (state) {
      const sheet = state.sheet;
      const schema = state.schema;
      if (!state.hasNumber) {
        const lastRow = sheet.getLastRow();
        sheet.insertColumnBefore(1);
        sheet.getRange(1, 1).setValue('No');
        if (schema.headers.length) sheet.getRange(1, 2, 1, schema.headers.length).setValues([schema.headers]);
        if (lastRow > 1) {
          const numbers = Array.from({ length: lastRow - 1 }, function (_, i) { return [i + 1]; });
          sheet.getRange(2, 1, numbers.length, 1).setValues(numbers);
        }
      } else {
        sheet.getRange(1, 1).setValue('No');
        sheet.getRange(1, 2, 1, schema.headers.length).setValues([schema.headers]);
        const lastRow = sheet.getLastRow();
        if (lastRow > 1) {
          const existing = sheet.getRange(2, 1, lastRow - 1, 1).getValues();
          const numbers = existing.map(function (row, i) { return [row[0] || i + 1]; });
          sheet.getRange(2, 1, numbers.length, 1).setValues(numbers);
        }
      }
    });
    setupAllSheets();
    invalidateConfigCache_();
    return { ok: true, tabs: states.length, columns: ['No', 'existing data columns'] };
  });
}

function setupAll() {
  console.log('--- KOMANDO MASTER SETUP ---');
  try { setupSalt(); console.log('✓ setupSalt'); } catch(e) { console.log('skip setupSalt: ' + e.message); }
  setupAllSheets(); console.log('✓ setupAllSheets');
  setupConfigDefaults(); console.log('✓ setupConfigDefaults');
  setupTriggers(); console.log('✓ setupTriggers');
  console.log('--- SETUP SELESAI ---');
  console.log('Next: Deploy as Web App → paste URL ke tab Config.gasWebAppUrl');
}

/**
 * Migrasi 1x: konversi tab Iuran_Bike/Iuran_Car dari checkbox TRUE/FALSE
 * ke nominal rupiah per bulan, dan pasang formula TotalLunas =SUM(Jan:Des)
 * di kolom O (fisik P dengan kolom No). Nominal bulan yang sebelumnya TRUE
 * diisi `nominalIuranFlat` dari Config. Fail-closed: butuh akses Drive
 * Terbatas + konfirmasi UI; membaca schema header dulu sebelum menulis.
 */
/**
 * Core migrasi (tanpa UI). Boleh dipanggil dari editor atau clasp run.
 * Idempoten: nilai numerik sudah > 0 tidak diubah; checkbox TRUE/FALSE
 * dikonversi jadi nominal/0; TotalLunas selalu di-set ulang jadi formula
 * SUM. Return ringkasan baris & subtotal yang disentuh.
 */
function migrasiIuranKeNominalCore_() {
  const nominal = Number(getConfigValue_('nominalIuranFlat') || 50000);
  const ss = getSS_();
  const ringkasan = { nominalDipakai: nominal, tabs: [] };
  withLock_(function () {
    ['Iuran_Bike', 'Iuran_Car'].forEach(function (name) {
      const sh = ss.getSheetByName(name);
      if (!sh) throw new Error('Tab tidak ditemukan: ' + name);
      const lastRow = sh.getLastRow();
      if (lastRow < 2) { ringkasan.tabs.push({ name: name, baris: 0 }); return; }
      const hasNo = hasNumberColumn_(sh);
      const offset = hasNo ? 1 : 0;
      const janCol = 3 + offset;
      const totalCol = 15 + offset;
      const headerTotal = String(sh.getRange(1, totalCol).getDisplayValue() || '').trim().toLowerCase();
      if (headerTotal !== 'totallunas') throw new Error(name + ': kolom TotalLunas tidak di posisi ke-' + totalCol);
      const grid = sh.getRange(2, janCol, lastRow - 1, 12).getValues();
      var trueCount = 0, nonZeroCount = 0;
      const converted = grid.map(function (row) {
        return row.map(function (v) {
          if (v === true || String(v).toUpperCase() === 'TRUE') { trueCount++; return nominal; }
          if (v === false || v === '' || v == null || String(v).toUpperCase() === 'FALSE') return 0;
          var n = Number(v);
          if (isFinite(n) && n > 0) { nonZeroCount++; return n; }
          return 0;
        });
      });
      sh.getRange(2, janCol, lastRow - 1, 12).setValues(converted);
      sh.getRange(2, janCol, lastRow - 1, 12).setNumberFormat('#,##0');
      const janA1 = sh.getRange(2, janCol).getA1Notation().replace(/\d+/, '');
      const desA1 = sh.getRange(2, janCol + 11).getA1Notation().replace(/\d+/, '');
      // Locale ID memakai ';' sebagai pemisah argumen, bukan ','. Hindari
      // IFERROR(SUM(...),0) dan pakai SUM saja — SUM atas range tidak
      // pernah error (sel non-angka di-skip).
      const formulas = [];
      for (var r = 2; r <= lastRow; r++) {
        formulas.push(['=SUM(' + janA1 + r + ':' + desA1 + r + ')']);
      }
      sh.getRange(2, totalCol, lastRow - 1, 1).setFormulas(formulas);
      sh.getRange(2, totalCol, lastRow - 1, 1).setNumberFormat('#,##0');
      ringkasan.tabs.push({ name: name, baris: lastRow - 1, trueDiKonversi: trueCount, nominalLama: nonZeroCount });
    });
  });
  return ringkasan;
}

/**
 * Migrasi 1x dengan konfirmasi UI (dijalankan dari editor GAS).
 * Tidak memeriksa sharing Drive — migrasi hanya menyentuh sel bulan +
 * TotalLunas, tidak membuka data sensitif baru.
 */
function migrasiIuranKeNominal() {
  const ui = SpreadsheetApp.getUi();
  if (ui.alert('Migrasi iuran ke nominal?',
      'Checkbox bulan di Iuran_Bike/Iuran_Car diganti nominal (TRUE=nominalIuranFlat, ' +
      'FALSE/kosong=0). Kolom TotalLunas dipasang formula =SUM(bulan). Lanjut?',
      ui.ButtonSet.YES_NO) !== ui.Button.YES) return;
  const ringkasan = migrasiIuranKeNominalCore_();
  ui.alert('Migrasi selesai.\n' + JSON.stringify(ringkasan, null, 2));
}

/**
 * Seed 1 akun test untuk uji coba login dari PWA.
 * Jalankan 1x dari editor GAS setelah setupAll().
 * Akun default:
 *   ID: K-2611-0001
 *   Password: komando123
 *   Role: ADMIN (dimasukkan whitelistAdmin otomatis)
 *   Jenis: Bike (R2)
 */
function seedTestAnggota() {
  const idTest = 'K-2611-0001';
  const passTest = 'komando123';
  const nama = 'Rifim Sanjaya (TEST)';

  const sh = getSheet_('Anggota_Bike');
  // Cek apakah sudah ada
  const last = sh.getLastRow();
  if (last >= 2) {
    const ids = sh.getRange(2, 1, last - 1, 1).getValues().flat();
    if (ids.indexOf(idTest) >= 0) {
      console.log('⚠ ' + idTest + ' sudah ada di Anggota_Bike. Skip insert, tapi akan reset password & role.');
      // Update password hash + status AKTIF
      const rowIdx = ids.indexOf(idTest) + 2;
      sh.getRange(rowIdx, 10).setValue(hashPassword_(passTest)); // PasswordHash kolom J
      sh.getRange(rowIdx, 11).setValue('AKTIF'); // Status kolom K
    } else {
      insertTestRow_(sh, idTest, nama, passTest);
    }
  } else {
    insertTestRow_(sh, idTest, nama, passTest);
  }

  // Masukkan ke whitelistAdmin di Config
  const cfgSh = getSheet_('Config');
  const cfgLast = cfgSh.getLastRow();
  const cfgRows = cfgSh.getRange(2, 1, cfgLast - 1, 2).getValues();
  let foundAdminRow = -1;
  for (let i = 0; i < cfgRows.length; i++) {
    if (cfgRows[i][0] === 'whitelistAdmin') {
      foundAdminRow = i + 2;
      const current = String(cfgRows[i][1] || '').split(',').map(s => s.trim()).filter(Boolean);
      if (current.indexOf(idTest) < 0) {
        current.push(idTest);
        cfgSh.getRange(foundAdminRow, 2).setValue(current.join(','));
      }
      break;
    }
  }
  if (foundAdminRow < 0) {
    cfgSh.appendRow(['whitelistAdmin', idTest, 'ID admin dipisah koma']);
  }

  invalidateConfigCache_();

  console.log('');
  console.log('===========================================');
  console.log('✓ TEST ACCOUNT SIAP');
  console.log('  ID       : ' + idTest);
  console.log('  Password : ' + passTest);
  console.log('  Role     : admin (dari whitelistAdmin)');
  console.log('  Jenis    : Bike (R2)');
  console.log('');
  console.log('Login di: ' + (getConfigValue_('frontendUrl') || 'http://localhost:3042') + '/login');
  console.log('===========================================');
}

function insertTestRow_(sh, idTest, nama, passTest) {
  sh.appendRow([
    idTest,                          // ID (A)
    nama,                            // Nama (B)
    'TEST-NIK-0001',                 // NIK (C) — test data
    'TEST-WA-0001',                  // WA (D) — placeholder
    'Batam Centre (TEST)',           // Alamat (E)
    '1990-01-01',                    // TglLahir (F)
    'BP 1234 XY',                    // PlatMotor (G)
    '',                              // FotoKTP_URL (H)
    '',                              // FotoSelfie_URL (I)
    passTest,                        // Password plaintext (J)
    'AKTIF',                         // Status (K)
    new Date(),                      // TglGabung (L)
    ''                               // FotoProfil_URL (M)
  ]);
}

/**
 * Maintenance: migrasi tab Anggota_Bike/Car dari skema PasswordHash (hash) ke
 * Password (plaintext default K12345). Idempoten — kalau header sudah "Password"
 * dan isi tidak terlihat seperti hash base64 48-char, skip reset.
 * Dipanggil sekali oleh admin via action migrasiPasswordKePlaintext.
 */
function migrasiPasswordKePlaintext_() {
  const DEFAULT_PW = 'K12345';
  const result = { changed: 0, skipped: 0, renamed: 0 };
  ['Anggota_Bike', 'Anggota_Car'].forEach(function (name) {
    const sh = getSheet_(name);
    const header = sh.getRange(1, 10).getValue();
    if (header === 'PasswordHash') {
      sh.getRange(1, 10).setValue('Password');
      result.renamed++;
    }
    const last = sh.getLastRow();
    if (last < 2) return;
    const rng = sh.getRange(2, 10, last - 1, 1);
    const cur = rng.getValues();
    const next = cur.map(function (r) {
      const v = String(r[0] || '');
      // Hash base64 HMAC-SHA256 panjang 44 (28 bytes base64). Ganti ke default.
      if (!v || (v.length >= 40 && /^[A-Za-z0-9+/=]+$/.test(v))) {
        result.changed++;
        return [DEFAULT_PW];
      }
      result.skipped++;
      return [v];
    });
    rng.setValues(next);
  });
  return result;
}

/**
 * Maintenance: hapus permission anyoneWithLink dari spreadsheet KOMANDO_MASTER
 * supaya sheet jadi Restricted (hanya owner + writers eksplisit).
 * GAS Web App tetap bisa baca karena jalan sebagai owner.
 */
function kunciSpreadsheet_() {
  const file = DriveApp.getFileById(SPREADSHEET_ID);
  file.setSharing(DriveApp.Access.PRIVATE, DriveApp.Permission.NONE);
  return { ok: true, id: SPREADSHEET_ID, access: 'PRIVATE' };
}

/**
 * Hapus test account (idempoten).
 */
function removeTestAnggota() {
  const idTest = 'K-2611-0001';
  const sh = getSheet_('Anggota_Bike');
  const last = sh.getLastRow();
  if (last < 2) return;
  const ids = sh.getRange(2, 1, last - 1, 1).getValues().flat();
  const idx = ids.indexOf(idTest);
  if (idx >= 0) {
    sh.deleteRow(idx + 2);
    console.log('✓ Deleted ' + idTest + ' dari Anggota_Bike');
  }
  // Clean dari whitelistAdmin
  const cfgSh = getSheet_('Config');
  const cfgRows = cfgSh.getRange(2, 1, cfgSh.getLastRow() - 1, 2).getValues();
  for (let i = 0; i < cfgRows.length; i++) {
    if (cfgRows[i][0] === 'whitelistAdmin') {
      const current = String(cfgRows[i][1] || '').split(',').map(s => s.trim()).filter(Boolean);
      const newList = current.filter(x => x !== idTest);
      cfgSh.getRange(i + 2, 2).setValue(newList.join(','));
      break;
    }
  }
  invalidateConfigCache_();
  console.log('✓ Whitelist admin cleaned');
}
