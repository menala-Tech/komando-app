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
    headers: ['key', 'value', 'keterangan'],
    widths: [200, 400, 300]
  },
  'Antrean': {
    headers: ['timestamp', 'requestId', 'nama', 'wa', 'jenis', 'tokenDaftar', 'expiry', 'status'],
    widths: [150, 120, 180, 130, 60, 160, 150, 150]
  },
  'Anggota_Bike': {
    headers: ['ID', 'Nama', 'NIK', 'WA', 'Alamat', 'TglLahir', 'PlatMotor', 'FotoKTP_URL', 'FotoSelfie_URL', 'PasswordHash', 'Status', 'TglGabung', 'FotoProfil_URL'],
    widths: [110, 180, 160, 130, 220, 100, 100, 220, 220, 250, 90, 100, 220]
  },
  'Anggota_Car': {
    headers: ['ID', 'Nama', 'NIK', 'WA', 'Alamat', 'TglLahir', 'PlatMobil', 'FotoKTP_URL', 'FotoSelfie_URL', 'PasswordHash', 'Status', 'TglGabung', 'FotoProfil_URL'],
    widths: [110, 180, 160, 130, 220, 100, 100, 220, 220, 250, 90, 100, 220]
  },
  'Iuran_Bike': {
    headers: ['ID', 'Nama', 'Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agt', 'Sep', 'Okt', 'Nov', 'Des', 'TotalLunas'],
    widths: [110, 180, 50, 50, 50, 50, 50, 50, 50, 50, 50, 50, 50, 50, 110]
  },
  'Iuran_Car': {
    headers: ['ID', 'Nama', 'Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agt', 'Sep', 'Okt', 'Nov', 'Des', 'TotalLunas'],
    widths: [110, 180, 50, 50, 50, 50, 50, 50, 50, 50, 50, 50, 50, 50, 110]
  },
  'Bukti': {
    headers: ['Timestamp', 'ID', 'Nama', 'Jenis', 'Bulan', 'Nominal', 'Bukti_URL', 'Status', 'VerifiedBy', 'VerifiedAt', 'Catatan'],
    widths: [150, 110, 180, 60, 100, 100, 250, 110, 140, 150, 220]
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
    headers: ['key', 'value'],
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
    let sh = ss.getSheetByName(name);
    if (!sh) sh = ss.insertSheet(name);
    const schema = SHEET_SCHEMAS[name];
    sh.clear();
    sh.getRange(1, 1, 1, schema.headers.length).setValues([schema.headers]);
    sh.setFrozenRows(1);
    sh.getRange(1, 1, 1, schema.headers.length)
      .setFontWeight('bold')
      .setBackground('#1A1A1A')
      .setFontColor('#F5B83D')
      .setHorizontalAlignment('center');
    for (let i = 0; i < schema.widths.length; i++) {
      sh.setColumnWidth(i + 1, schema.widths[i]);
    }
    console.log('Setup: ' + name);
  });

  // Hapus sheet default "Sheet1" kalau masih ada
  const def = ss.getSheetByName('Sheet1');
  if (def) ss.deleteSheet(def);

  console.log('Semua 16 tab siap.');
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
    'TEST-NIK-0001',              // NIK (C) — test data
    'TEST-WA-0001',                  // WA (D) — placeholder
    'Batam Centre (TEST)',           // Alamat (E)
    '1990-01-01',                    // TglLahir (F)
    'BP 1234 XY',                    // PlatMotor (G)
    '',                              // FotoKTP_URL (H)
    '',                              // FotoSelfie_URL (I)
    hashPassword_(passTest),         // PasswordHash (J)
    'AKTIF',                         // Status (K)
    new Date(),                      // TglGabung (L)
    ''                               // FotoProfil_URL (M)
  ]);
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
