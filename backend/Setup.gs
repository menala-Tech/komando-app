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
/**
 * Isi tab Readme dengan panduan singkat untuk admin non-teknis.
 * Jalankan dari editor GAS setelah setupAll(). Idempoten — baris data
 * lama di Readme (A2:C) di-clear dulu sebelum ditulis ulang.
 *
 * Konten mencakup: siapa pakai apa, alamat PWA, install di HP,
 * alur 5 skenario (daftar, bayar, pengurus, acara, reminder WA),
 * panduan setiap tab, larangan penting, dan prosedur kalau ada error.
 */
function updateReadme() {
  const ss = getSS_();
  const sh = ss.getSheetByName('Readme');
  if (!sh) throw new Error('Tab Readme tidak ditemukan.');

  const content = [
    ['Apa itu KOMANDO_MASTER', 'File ini adalah PUSAT DATA KOMANDO BATAM. Semua anggota, iuran, bukti bayar, keuangan, acara, peraturan, dan log disimpan di sini. PWA (aplikasi di HP/laptop) dan robot Apps Script baca–tulis ke file ini. Jangan edit sembarangan — rusak di sini = rusak di aplikasi.'],
    ['Siapa pengguna', '(1) Anggota lewat PWA: kartu digital, cek iuran, upload bukti bayar, ganti foto profil, pengunduran diri. (2) Admin: konfirmasi calon, verifikasi bukti, input keuangan, lihat daftar anggota. (3) Ketua: dashboard, acara, peraturan, review pengurus, daftar anggota & pengurus.'],
    ['Alamat PWA', 'Buka di HP atau laptop: komando-batam.vercel.app. Login pakai ID anggota (format K-2611-XXXX) + Password. ID diberi Admin saat konfirmasi pendaftaran. Password awal setiap anggota: K12345 — wajib diganti di menu Profil.'],
    ['Install PWA di HP', 'Android (Chrome): buka alamat PWA → menu 3 titik → "Install app" atau "Tambah ke layar utama". iPhone (Safari): buka alamat PWA → tombol Share (kotak panah atas) → "Add to Home Screen". Ikon KOMANDO muncul seperti aplikasi biasa.'],
    ['PWA Anggota', 'Beranda: sapaan & status iuran bulan ini. Kartu: kartu anggota digital + QR. Iuran: grid 12 bulan tahun berjalan. Bayar: upload bukti transfer (bisa kamera atau galeri). Riwayat: histori upload sendiri. Profil: ganti password, pengunduran diri, upload foto profil.'],
    ['PWA Admin', 'Tab Antrean: konfirmasi calon jadi anggota. Tab Verifikasi: approve/reject bukti bayar. Tab Iuran: tabel status iuran semua anggota. Tab Riwayat: semua bukti + filter & export. Tab Pengurus: review pengajuan jabatan. Tab Anggota: daftar semua anggota + filter & cari.'],
    ['PWA Ketua', 'Tab Dashboard: 4 kartu ringkasan (Total Pemasukan bulan ini, Potensi Belum Bayar, Total Pemasukan semua waktu, Anggota Aktif/Lunas). Tab Calon: review pengajuan. Tab Acara: upload poster. Tab Peraturan: tambah/edit aturan. Tab Keuangan: pemasukan–pengeluaran. Tab Anggota & Daftar Pengurus: direktori lengkap.'],
    ['ALUR 1: Calon jadi Anggota', '(1) Calon klik Minta Akses di PWA → isi nama + WA + jenis (R2/R4). (2) Baris masuk tab Antrean. (3) Admin buka PWA tab Antrean → klik Konfirmasi → sistem kirim tautan daftar via WA. (4) Calon buka link → isi NIK + alamat + plat + foto KTP + Selfie → otomatis dapat ID + password K12345 + auto-login.'],
    ['ALUR 2: Bayar Iuran', '(1) Anggota transfer ke rekening Komando (lihat tab Config: bankTujuan + noRekening). (2) Buka PWA → tab Bayar → pilih bulan + nominal + upload bukti (kamera atau galeri). (3) Baris masuk tab Bukti, status PENDING. (4) Admin buka Verifikasi → klik Approve → OTOMATIS: sel bulan di Iuran_Bike/Car terisi nominal + tab Keuangan tercatat Pemasukan kategori Iuran.'],
    ['ALUR 3: Jabatan Pengurus', '(1) Anggota aktif buka PWA → menu Ruang Pengurus → pilih jabatan (Ketua/Wakil/Sekretaris/Bendahara/Koordinator/Satgas/Pengurus). (2) Masuk tab Antrean_Pengurus. (3) Admin atau Ketua LAIN (bukan pengaju) klik Setujui → masuk tab Pengurus beserta Nama + Jabatan + tautan login khusus. Role login anggota tidak berubah; jabatan hanya label tampilan.'],
    ['ALUR 4: Pengumuman Acara', 'Ketua buka PWA → tab Acara → upload poster + judul + tanggal mulai–selesai. Selama tanggal masih dalam rentang & Aktif=TRUE, poster muncul sebagai BANNER di beranda PWA anggota. Anggota tap banner untuk lihat poster besar.'],
    ['ALUR 5: Reminder WA (Bookmarklet)', 'Alat bantu Admin kirim pengingat iuran lewat WA Web. Cara pasang: menu KOMANDO HUB di atas spreadsheet ini → "Salin bookmarklet WhatsApp Web" → copy → paste ke bookmark baru di browser → simpan. Cara pakai: buka web.whatsapp.com → klik bookmark → login mini (ID + password admin) → tabel daftar belum bayar muncul otomatis → pilih siapa yang mau ditegur → "Salin draf grup" (tempel ke grup R2/R4) atau "DM" per baris. Baris TUNGGAKAN ≥2 BULAN ditandai MERAH.'],
    ['ALUR 6: Non-aktifkan / Keluarkan Anggota', '(1) Admin atau Ketua buka PWA → tab Anggota → cari anggota → klik tombol [Non-aktif] atau [Keluar] → isi alasan (minimal 5 karakter). (2) Sistem OTOMATIS: pindahkan baris anggota ke tab Arsip_Anggota + hapus dari tab Pengurus (kalau ada) + cabut SEMUA sesi login anggota tsb (PWA anggota tidak bisa dipakai lagi meski belum logout). (3) Dashboard & direktori ter-update otomatis. Untuk mengaktifkan kembali: filter status NONAKTIF/KELUAR di tab Anggota → klik [Aktifkan] → data dikembalikan dari Arsip ke tab Anggota semula.'],
    ['ALUR 7: Backfill Keuangan (jarang dipakai)', 'Fungsi `sinkronKeuangan` di editor GAS (Backup_Purge.gs) menyapu tab Bukti baris DIVERIFIKASI yang belum tercatat di tab Keuangan, lalu insert row Masuk dengan marker BuktiID. Idempoten — aman dijalankan berkali-kali. Hanya perlu dipanggil kalau tab Keuangan tidak sinkron (misal verifikasi yang terjadi sebelum rilis V17).'],
    ['Tab Config', 'Pengaturan aplikasi: nominal iuran, batas min/maks nominal bukti, nomor rekening, nomor WA admin, link grup WA R2/R4, URL logo, URL foto Ketua, template pesan WA, whitelist admin/ketua. Admin boleh ubah KOLOM VALUE. JANGAN ubah kolom Key. Perubahan masuk ke PWA dalam ~10 menit.'],
    ['Tab Antrean', 'Calon anggota yang menunggu konfirmasi. Jangan edit langsung — pakai tombol Konfirmasi/Tolak di PWA Admin. Baris selesai dipakai ditandai DAFTAR_SELESAI.'],
    ['Tab Antrean_Pengurus', 'Pengajuan jabatan Pengurus dari anggota aktif. Kolom Nama diisi otomatis saat pengajuan. Direview via PWA Admin/Ketua tab Pengurus.'],
    ['Tab Pengurus', 'Daftar jabatan aktif komunitas. Kolom: ID, Nama, Jabatan, Password, Link PWA. Password dibuat via menu KOMANDO HUB → "Buat password Pengurus terpilih" (hanya pemilik file). Link PWA otomatis lewat menu "Buat ulang Link PWA Pengurus".'],
    ['Tab Anggota_Bike / Anggota_Car', 'Data pribadi anggota R2 (motor) dan R4 (mobil). Hanya berisi anggota STATUS AKTIF. Begitu Admin klik Non-aktif/Keluar, baris dipindah otomatis ke Arsip_Anggota + data pribadi tidak muncul lagi di sini. Kolom Password tampil sebagai TEKS. Jangan sebarkan link file ini. JANGAN HAPUS BARIS MANUAL — pakai PWA.'],
    ['Tab Iuran_Bike / Iuran_Car', 'Grid 12 bulan (Jan–Des) per anggota. Sel BERISI ANGKA (misal 50.000) = sudah bayar bulan itu. Sel kosong/0 = belum bayar. Kolom TotalLunas = SUM otomatis Jan–Des. JANGAN EDIT MANUAL — sistem yang menulis saat Admin Approve bukti bayar. Edit manual bisa buat laporan keuangan tidak sinkron.'],
    ['Tab Bukti', 'Semua bukti bayar yang di-upload anggota. Status: PENDING (nunggu review), DIVERIFIKASI (sudah OK), DITOLAK. Kolom Bukti_URL bisa DIKLIK LANGSUNG untuk buka file di Drive. Kolom BuktiID = kode unik; jangan diubah.'],
    ['Tab Keuangan', 'Catatan pemasukan & pengeluaran komunitas. Setiap bukti yang Admin Approve OTOMATIS masuk sebagai Pemasukan kategori "Iuran" dengan keterangan "Iuran Bike/Car [bulan] [tahun] — [nama] ([ID]) [BuktiID:xxx]". Admin boleh TAMBAH BARIS MANUAL untuk pengeluaran (sewa, konsumsi, dll) lewat PWA Admin menu Input Keuangan.'],
    ['Tab Peraturan', 'Aturan komunitas yang ditampilkan ke anggota. Ketua tambah/edit lewat PWA tab Peraturan. Nomor peraturan harus unik; kalau tambah baru, nomor = nomor terakhir + 1.'],
    ['Tab Acara', 'Poster acara. Kolom Aktif=TRUE dan tanggal hari ini masuk rentang TglMulai–TglSelesai → poster muncul sebagai banner di PWA anggota. Upload lewat PWA Ketua tab Acara. Kolom GambarURL bisa diklik untuk preview.'],
    ['Tab Log', 'Jejak semua aksi penting (login, verifikasi, approve, ganti password) untuk AUDIT. Jangan dihapus. Sistem otomatis arsipkan yang >90 hari ke Log_Archive setiap tanggal 1 jam 02:00.'],
    ['Tab Token', 'Sesi login anggota, berlaku 7 hari. Dibuat otomatis saat login dari PWA. JANGAN edit atau hapus — bisa bikin semua anggota ter-logout mendadak.'],
    ['Tab Dashboard_Cache', 'Angka ringkasan untuk dashboard Ketua (jumlah aktif, lunas, pemasukan, potensi belum bayar). Dibuat ulang OTOMATIS tiap 1 jam oleh sistem. Jangan edit.'],
    ['Tab Arsip_Anggota', 'Anggota yang di-Non-aktifkan atau Keluar LANGSUNG dipindah ke sini oleh PWA Admin (bukan menunggu purge bulanan). Kolom SnapshotData berisi JSON data lengkap anggota — dipakai sistem untuk restore ke tab Anggota kalau Admin klik Aktifkan. JANGAN edit SnapshotData manual; data bisa hilang permanen.'],
    ['Tab Bukti_Archive', 'Bukti bayar bulan lalu otomatis dipindahkan ke sini setiap tanggal 1 jam 02:00. URL bukti tetap bisa dibuka. Jangan hapus.'],
    ['Tab Log_Archive', 'Log >90 hari otomatis dipindahkan ke sini setiap tanggal 1 jam 02:00. Jangan hapus.'],
    ['Tab Backup_Iuran_YYYYMM_...', 'Snapshot bulanan tab Iuran, dibuat otomatis setiap tanggal 1 jam 02:00. Nama berisi tahun+bulan (misal Backup_Iuran_202612_Bike). Jangan edit — ini bukti historis kalau ada sengketa.'],
    ['ALUR Backup Bulanan', 'Setiap tanggal 1 jam 02:00 WIB sistem otomatis: (a) copy Iuran_Bike/Car jadi tab Backup_Iuran_YYYYMM_*, (b) pindahkan bukti bulan lalu ke Bukti_Archive, (c) pindahkan log >90 hari ke Log_Archive, (d) pindahkan anggota keluar >30 hari ke Arsip_Anggota, (e) rebuild Dashboard_Cache.'],
    ['PETA DATA (Sumber → Tujuan)', 'Minta Akses → Antrean → (approve) → tautan WA → Daftar → Anggota_Bike/Car + Iuran_Bike/Car (baris kosong). Upload bukti → Bukti (PENDING). Admin Approve → sel Iuran terisi nominal + baris Keuangan Pemasukan + Bukti_URL jadi hyperlink. Admin Non-aktifkan → baris Anggota pindah ke Arsip_Anggota + token dihapus. Rebuild tiap jam → Dashboard_Cache → tampil di PWA Ketua (4+2+2 kartu: bulan ini, bulan lalu, ringkasan komunitas).'],
    ['LARANGAN PENTING', '(1) JANGAN ubah nama header kolom. (2) JANGAN hapus tab. (3) JANGAN ubah ID anggota yang sudah ada. (4) JANGAN edit kolom TotalLunas / Status / BuktiID / VerifiedBy dari sheet — pakai PWA. (5) JANGAN hapus baris anggota — ubah Status jadi KELUAR via PWA. (6) JANGAN sebarkan link file ini — password anggota tampil kalau sheet masih "siapa saja dengan link".'],
    ['KEAMANAN DATA', 'Password anggota disimpan sebagai TEKS di kolom Password tab Anggota & Pengurus. Siapa pun yang buka file ini lewat link = bisa baca semua password. Kalau ingin menutup akses, File → Share → ubah ke Restricted (hanya owner + orang tertentu).'],
    ['KALAU ADA ERROR', 'Jangan panik. Jangan hapus data untuk coba "perbaiki". (1) Screenshot error yang muncul. (2) Catat waktu kejadian + tab yang terdampak. (3) Hubungi pengembang / admin teknis. Semua aksi tercatat di tab Log, mudah dilacak.'],
    ['MENU KOMANDO HUB', 'Menu di atas spreadsheet (sebelah Bantuan). Isi: (a) Buat ulang Link PWA Pengurus — perbarui formula kolom Link PWA di tab Pengurus. (b) Buat password Pengurus terpilih — generate password baru untuk 1 pengurus (pilih baris dulu). (c) Salin bookmarklet WhatsApp Web — ambil kode bookmarklet terbaru untuk admin reminder.'],
    ['FUNGSI MAINTENANCE EDITOR GAS', 'Dari editor Apps Script, pilih fungsi dari dropdown lalu ▶️ Jalankan: (a) updateReadme — isi ulang tab Readme ini. (b) migrasiIuranKeNominal — convert sel bulan TRUE/FALSE lama ke nominal rupiah + formula TotalLunas. (c) sinkronKeuangan — backfill tab Keuangan dari bukti DIVERIFIKASI yang belum tercatat. (d) rebuildDashboardCache — refresh angka dashboard Ketua manual. (e) backupAndPurgeBulanan — simulasi backup bulanan (otomatis jalan tgl 1 jam 02:00). Semua idempoten; aman diulang.']
  ];

  // Kolom fisik: A=No, B=Bagian, C=Panduan Singkat.
  // Clear baris lama dulu (A2 ke bawah), lalu tulis ulang.
  const maxClear = Math.max(sh.getLastRow(), content.length + 1);
  if (maxClear >= 2) sh.getRange(2, 1, maxClear - 1, 3).clearContent();

  const rows = content.map(function (r, i) {
    return [i + 1, r[0], r[1]];
  });
  sh.getRange(2, 1, rows.length, 3).setValues(rows);

  // Format: wrap text + vertical align top supaya panjang nyaman dibaca.
  sh.getRange(2, 1, rows.length, 3).setWrap(true).setVerticalAlignment('top');
  sh.setColumnWidth(1, 50);
  sh.setColumnWidth(2, 240);
  sh.setColumnWidth(3, 720);

  console.log('Readme diperbarui: ' + rows.length + ' baris.');
}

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
