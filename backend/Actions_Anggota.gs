/**
 * Actions untuk role Anggota (termasuk calon anggota yang belum punya akun).
 * Implementasi skeleton — isi logic saat Phase 2.
 */

function mintaAkses_(payload) {
  const wa = String(payload.wa || '').replace(/[^0-9]/g, '');
  const nama = String(payload.nama || '').trim();
  const jenis = payload.jenis === 'Car' ? 'Car' : 'Bike';
  if (!wa || !nama) return { ok: false, error: 'WA dan nama wajib diisi' };
  if (wa.length < 10 || wa.length > 15) return { ok: false, error: 'Nomor WA tidak valid' };

  withLock_(function () {
    const sh = getSheet_('Antrean');
    const row = sh.getLastRow() + 1;
    sh.appendRow([
      new Date(), randomToken_(16), nama, wa, jenis, '', '', 'MENUNGGU_REVIEW'
    ]);
    // Paksa kolom WA (D) jadi plain text supaya tidak dikonversi 6.28e+13
    sh.getRange(row, 4).setNumberFormat('@').setValue(wa);
  });

  logAudit_(wa, 'MINTA_AKSES', nama, { jenis: jenis });
  return { ok: true, data: { pesan: 'Permintaan dikirim. Admin akan menghubungi via WA.' } };
}

/**
 * Cari baris Antrean dengan token tertentu. Return { row, data } atau null.
 * Schema: timestamp(A), requestId(B), nama(C), wa(D), jenis(E),
 *         tokenDaftar(F), expiry(G), status(H)
 */
function findAntreanByToken_(token) {
  const t = String(token || '').trim();
  if (!t) return null;
  const sh = getSheet_('Antrean');
  const last = sh.getLastRow();
  if (last < 2) return null;
  const vals = sh.getRange(2, 1, last - 1, 8).getValues();
  for (var i = 0; i < vals.length; i++) {
    if (String(vals[i][5]).trim() === t) {
      return { row: i + 2, data: vals[i] };
    }
  }
  return null;
}

/**
 * Cek token dari URL /daftar?token=... supaya form bisa pre-fill nama/WA/jenis
 * dan menolak token kadaluarsa/sudah dipakai sebelum user isi form panjang.
 */
function cekTokenDaftar_(payload) {
  const found = findAntreanByToken_(payload && payload.token);
  if (!found) return { ok: false, error: 'Token tidak ditemukan' };
  const r = found.data;
  const expiry = r[6] instanceof Date ? r[6] : new Date(r[6]);
  if (!expiry || isNaN(expiry.getTime())) return { ok: false, error: 'Token tidak valid' };
  if (expiry < new Date()) return { ok: false, error: 'Token kadaluarsa' };
  const status = String(r[7] || '').toUpperCase();
  if (status !== 'DIKONFIRMASI') {
    return { ok: false, error: 'Token belum dikonfirmasi admin atau sudah dipakai' };
  }
  return {
    ok: true,
    data: { nama: r[2], wa: r[3], jenis: r[4] || 'Bike', expiry: expiry.toISOString() }
  };
}

/**
 * Daftar anggota baru pakai token dari antrean.
 * Payload: { token, nik, alamat, tglLahir, plat, password,
 *            fotoKtpDataUrl, fotoSelfieDataUrl }
 * Return sessionToken + ID anggota (auto-login).
 */
function daftar_(payload) {
  const found = findAntreanByToken_(payload && payload.token);
  if (!found) return { ok: false, error: 'Token tidak ditemukan' };
  const r = found.data;
  const expiry = r[6] instanceof Date ? r[6] : new Date(r[6]);
  if (!expiry || isNaN(expiry.getTime()) || expiry < new Date()) {
    return { ok: false, error: 'Token kadaluarsa' };
  }
  if (String(r[7] || '').toUpperCase() !== 'DIKONFIRMASI') {
    return { ok: false, error: 'Token sudah dipakai atau belum dikonfirmasi admin' };
  }

  const nama = String(r[2] || '').trim();
  const wa = String(r[3] || '').trim();
  const jenis = String(r[4] || 'Bike');
  const tabName = jenis === 'Car' ? 'Anggota_Car' : 'Anggota_Bike';
  const iuranTab = jenis === 'Car' ? 'Iuran_Car' : 'Iuran_Bike';

  const nik = String(payload.nik || '').trim();
  const alamat = String(payload.alamat || '').trim();
  const tglLahir = String(payload.tglLahir || '').trim();
  const plat = String(payload.plat || '').trim();
  const password = typeof payload.password === 'string' ? payload.password : '';
  if (password.trim().length < 8 || password.length > 64 || password.startsWith('hmac-sha256:')) {
    return { ok: false, error: 'Masukkan password pendaftaran yang valid (8 sampai 64 karakter)' };
  }

  if (!/^\d{16}$/.test(nik)) return { ok: false, error: 'NIK harus tepat 16 digit angka' };
  if (!alamat) return { ok: false, error: 'Alamat wajib diisi' };
  if (!tglLahir) return { ok: false, error: 'Tanggal lahir wajib diisi' };
  if (!plat) return { ok: false, error: 'Plat kendaraan wajib diisi' };

  // Selfie wajib. Foto KTP hanya diproses jika dikirim.
  function uploadFotoAnggota_(dataUrl, subfolder, baseName) {
    const m = String(dataUrl || '').match(/^data:(image\/(?:png|jpeg|webp));base64,([A-Za-z0-9+/=]+)$/);
    if (!m) return { ok: false, error: 'Format foto ' + baseName + ' tidak valid' };
    const mime = m[1];
    var bytes;
    try { bytes = Utilities.base64Decode(m[2]); } catch (err) {
      return { ok: false, error: 'Foto ' + baseName + ' tidak dapat didecode' };
    }
    if (bytes.length > FOTO_PROFIL_MAX_BYTES) return { ok: false, error: 'Foto ' + baseName + ' > 5 MB' };
    if (!validateFotoBytes_(bytes, mime)) {
      return { ok: false, error: 'Isi foto ' + baseName + ' tidak cocok tipe yang diklaim' };
    }
    const ext = mime === 'image/png' ? 'png' : mime === 'image/webp' ? 'webp' : 'jpg';
    const folder = getOrCreateKomandoSubfolder_(subfolder);
    const blob = Utilities.newBlob(bytes, mime, baseName + '.' + ext);
    const file = folder.createFile(blob);
    return { ok: true, id: file.getId(), url: file.getUrl() };
  }

  const ktpUp = payload.fotoKtpDataUrl
    ? uploadFotoAnggota_(payload.fotoKtpDataUrl, 'Foto_KTP', 'ktp_' + nama.replace(/\s+/g,'_'))
    : { ok: true, url: '' };
  if (!ktpUp.ok) return { ok: false, error: ktpUp.error };
  const selfieUp = uploadFotoAnggota_(payload.fotoSelfieDataUrl, 'Foto_Selfie', 'selfie_' + nama.replace(/\s+/g,'_'));
  if (!selfieUp.ok) {
    return { ok: false, error: selfieUp.error };
  }
  function linkRich_(url, label) {
    return SpreadsheetApp.newRichTextValue().setText(label).setLinkUrl(url).build();
  }

  const result = withLock_(function () {
    const antSh = getSheet_('Antrean');
    const antLast = antSh.getLastRow();
    const antRows = antLast >= 2 ? antSh.getRange(2, 1, antLast - 1, 8).getValues() : [];
    const matching = [];
    antRows.forEach(function (row, i) {
      if (String(row[1] || '').trim() === String(r[1] || '').trim()) {
        matching.push({ row: i + 2, values: row });
      }
    });
    if (matching.length !== 1) return { ok: false, error: 'Permintaan pendaftaran tidak unik atau sudah berubah' };
    const current = matching[0];
    const currentExpiry = current.values[6] instanceof Date ? current.values[6] : new Date(current.values[6]);
    if (String(current.values[5] || '') !== String(payload.token || '') ||
        String(current.values[7] || '').toUpperCase() !== 'DIKONFIRMASI' ||
        isNaN(currentExpiry.getTime()) || currentExpiry < new Date()) {
      return { ok: false, error: 'Token sudah dipakai, berubah, atau kadaluarsa' };
    }

    const idAnggota = nextIdAnggota_();
    const now = new Date();

    // getSheet_ menggunakan kolom logis dan menambahkan No fisik saat append.
    const anggotaSh = getSheet_(tabName);
    const newRow = anggotaSh.getLastRow() + 1;
    anggotaSh.appendRow([
      idAnggota, nama, nik, wa, alamat, tglLahir, plat,
      ktpUp.url, selfieUp.url, '', 'AKTIF', now, ''
    ]);
    // Kolom NIK dan WA adalah string digit panjang; Sheet default-nya
    // auto-detect angka → bisa jadi 3.17e+15. Paksa text supaya utuh.
    anggotaSh.getRange(newRow, 3).setNumberFormat('@').setValue(nik);
    anggotaSh.getRange(newRow, 4).setNumberFormat('@').setValue(wa);
    anggotaSh.getRange(newRow, 10).setRichTextValue(SpreadsheetApp.newRichTextValue().setText(password).build());
    // Foto KTP (kol 8) & Selfie (kol 9) sebagai hyperlink clickable.
    try {
      if (ktpUp.url) anggotaSh.getRange(newRow, 8).setRichTextValue(linkRich_(ktpUp.url, '📷 KTP'));
      if (selfieUp.url) anggotaSh.getRange(newRow, 9).setRichTextValue(linkRich_(selfieUp.url, '🤳 Selfie'));
    } catch (_) {}

    // Baris kosong di tab Iuran; No fisik ditambahkan oleh helper sheet.
    try {
      const iuranSh = getSheet_(iuranTab);
      const row = [idAnggota, nama];
      for (var m = 0; m < 12; m++) row.push(0);
      row.push(0); // TotalLunas; formula di-set setelah append.
      iuranSh.appendRow(row);
      // TotalLunas = SUM(Jan:Des) selalu sinkron; A1 notation tahan terhadap
      // kolom No fisik di depan karena logicalSheet_ sudah menggeser offset.
      try {
        const newRow = iuranSh.getLastRow();
        const janA = iuranSh.getRange(newRow, 3).getA1Notation().replace(/\d+/, '');
        const desA = iuranSh.getRange(newRow, 14).getA1Notation().replace(/\d+/, '');
        // SUM saja (bukan IFERROR+SUM): locale ID pakai ';' bukan ','.
        iuranSh.getRange(newRow, 15).setFormula('=SUM(' + janA + newRow + ':' + desA + newRow + ')');
        iuranSh.getRange(newRow, 3, 1, 13).setNumberFormat('#,##0');
      } catch (_) { /* best-effort; nilai numerik tetap valid */ }
    } catch (e) { /* tab mungkin belum tersedia di env test */ }

    // Tandai Antrean selesai (status DAFTAR_SELESAI, hapus token supaya tidak bisa dipakai lagi)
    antSh.getRange(current.row, 6).setValue(''); // hapus token setelah dipakai
    antSh.getRange(current.row, 8).setValue('DAFTAR_SELESAI');

    return { ok: true, idAnggota };
  });

  if (!result.ok) {
    return { ok: false, error: result.error };
  }

  const session = createSession_(result.idAnggota, 'anggota');
  logAudit_(result.idAnggota, 'DAFTAR_OK', nama, { jenis: jenis });

  return {
    ok: true,
    data: {
      sessionToken: session.token,
      expiry: session.expiry,
      idAnggota: result.idAnggota,
      role: 'anggota',
      jenis: jenis
    }
  };
}

function getProfil_(payload, sessionToken) {
  const sess = requireRole_(sessionToken, ['anggota', 'admin', 'ketua']);
  const found = findAnggota_(sess.idAnggota);
  if (!found) return { ok: false, error: 'Anggota tidak ditemukan' };
  const d = found.data;
  // Schema: ID, Nama, NIK, WA, Alamat, TglLahir, Plat, FotoKTP_URL, FotoSelfie_URL, PasswordHash, Status, TglGabung, FotoProfil_URL
  const jenis = found.tabName === 'Anggota_Bike' ? 'Bike' : 'Car';
  // fotoProfil tidak lagi dipapar sebagai URL publik; klien ambil bytes via getFotoProfil.
  const hasFotoProfil = !!String(d[12] || '').trim();
  return {
    ok: true,
    data: {
      id: d[0],
      nama: d[1],
      jabatan: getJabatanPengurus_(sess.idAnggota),
      nik: maskNik_(d[2]),
      wa: maskPhone_(d[3]),
      alamat: d[4] || '',
      tglLahir: fmtDate_(d[5]),
      plat: d[6] || '',
      fotoSelfie_URL: d[8] || '',
      status: d[10] || 'AKTIF',
      tglGabung: fmtDate_(d[11]),
      hasFotoProfil,
      jenis,
      role: sess.role
    }
  };
}

/**
 * Konstanta validasi foto profil.
 * Catatan: Apps Script ContentService membatasi respons ~50MB; file 5MB yang
 * di-base64 encode jadi ~6.7MB — masih aman.
 */
var FOTO_PROFIL_MAX_BYTES = 5 * 1024 * 1024;
var FOTO_PROFIL_MIMES = ['image/png', 'image/webp', 'image/jpeg'];
var FOTO_PROFIL_MIME_SIG = {
  'image/png':  [0x89, 0x50, 0x4E, 0x47],
  'image/jpeg': [0xFF, 0xD8, 0xFF],
  'image/webp': null // dicek via container RIFF+WEBP
};

function validateFotoBytes_(bytes, mime) {
  // Utilities.base64Decode mengembalikan Byte[] bertanda (-128..127);
  // normalisasi ke 0..255 lewat & 0xFF sebelum cocokkan magic bytes.
  function b(i) { return bytes[i] & 0xFF; }
  if (mime === 'image/png') {
    return bytes.length >= 8 &&
      b(0) === 0x89 && b(1) === 0x50 && b(2) === 0x4E && b(3) === 0x47;
  }
  if (mime === 'image/jpeg') {
    return bytes.length >= 3 && b(0) === 0xFF && b(1) === 0xD8 && b(2) === 0xFF;
  }
  if (mime === 'image/webp') {
    return bytes.length >= 12 &&
      b(0) === 0x52 && b(1) === 0x49 && b(2) === 0x46 && b(3) === 0x46 &&
      b(8) === 0x57 && b(9) === 0x45 && b(10) === 0x42 && b(11) === 0x50;
  }
  return false;
}

/**
 * Upload foto profil pribadi anggota.
 * Payload: { dataUrl: "data:image/...;base64,...." }
 * Identitas DARI SESI, bukan klien. Anggota hanya boleh menulis foto dirinya.
 * File disimpan di Drive Komando/Foto_Profil/, tidak diubah izin menjadi publik,
 * hanya ID yang disimpan di sheet.
 */
function uploadFotoProfil_(payload, sessionToken) {
  const sess = requireRole_(sessionToken, ['anggota', 'admin', 'ketua']);
  const idAnggota = sess.idAnggota; // ABAIKAN payload.idAnggota
  const dataUrl = String(payload && payload.dataUrl || '');
  const m = dataUrl.match(/^data:(image\/(?:png|jpeg|webp));base64,([A-Za-z0-9+/=]+)$/);
  if (!m) return { ok: false, error: 'Format dataUrl tidak valid' };
  const mime = m[1];
  if (FOTO_PROFIL_MIMES.indexOf(mime) === -1) {
    return { ok: false, error: 'Tipe tidak didukung (PNG/JPEG/WebP saja)' };
  }
  var bytes;
  try {
    bytes = Utilities.base64Decode(m[2]);
  } catch (err) {
    return { ok: false, error: 'base64 tidak dapat didecode' };
  }
  if (bytes.length > FOTO_PROFIL_MAX_BYTES) {
    return { ok: false, error: 'Ukuran melebihi 5 MB' };
  }
  if (!validateFotoBytes_(bytes, mime)) {
    return { ok: false, error: 'Isi file tidak cocok dengan tipe yang diklaim' };
  }

  const found = findAnggota_(idAnggota);
  if (!found) return { ok: false, error: 'Anggota tidak ditemukan' };

  const ext = mime === 'image/png' ? 'png' : mime === 'image/webp' ? 'webp' : 'jpg';
  const filename = idAnggota + '.' + ext;
  const blob = Utilities.newBlob(bytes, mime, filename);

  const result = withLock_(function () {
    const folder = getOrCreateKomandoSubfolder_('Foto_Profil');
    // File lama dipertahankan di Drive; hanya tautan aktif yang diganti.
    const sh = getSheet_(found.tabName);
    const file = folder.createFile(blob).setName(filename);
    const url = file.getUrl();
    try {
      sh.getRange(found.row, 13).setRichTextValue(
        SpreadsheetApp.newRichTextValue().setText('🖼️ Foto profil').setLinkUrl(url).build()
      );
    } catch (_) {
      sh.getRange(found.row, 13).setValue(url);
    }
    return { id: file.getId(), mime: mime, bytes: bytes.length };
  });

  logAudit_(idAnggota, 'UPLOAD_FOTO_PROFIL', result.id, { bytes: result.bytes, mime: result.mime });
  return { ok: true, data: { hasFotoProfil: true, mime: result.mime, bytes: result.bytes } };
}

/**
 * Ambil foto profil milik sendiri sebagai data URL base64.
 * Admin/ketua boleh ambil foto anggota lain dengan payload.idAnggota.
 * Tidak pernah mengembalikan URL Drive publik.
 */
function getFotoProfil_(payload, sessionToken) {
  const sess = requireRole_(sessionToken, ['anggota', 'admin', 'ketua']);
  var targetId = sess.idAnggota;
  const requested = String(payload && payload.idAnggota || '').toUpperCase();
  if (requested && requested !== sess.idAnggota.toUpperCase()) {
    if (sess.role === 'admin' || sess.role === 'ketua') {
      targetId = requested;
    } else {
      return { ok: false, error: 'FORBIDDEN: tidak boleh baca foto anggota lain' };
    }
  }
  const found = findAnggota_(targetId);
  if (!found) return { ok: false, error: 'Anggota tidak ditemukan' };
  const fileId = driveFileId_(found.data[12]);
  if (!fileId) return { ok: true, data: { hasFotoProfil: false, dataUrl: null } };
  var file;
  try {
    file = DriveApp.getFileById(fileId);
  } catch (err) {
    return { ok: false, error: 'File foto tidak dapat diambil' };
  }
  const blob = file.getBlob();
  const mime = blob.getContentType();
  if (FOTO_PROFIL_MIMES.indexOf(mime) === -1) {
    return { ok: false, error: 'Tipe file di Drive tidak didukung' };
  }
  const b64 = Utilities.base64Encode(blob.getBytes());
  return {
    ok: true,
    data: {
      hasFotoProfil: true,
      mime: mime,
      dataUrl: 'data:' + mime + ';base64,' + b64
    }
  };
}

/**
 * Hapus foto profil milik sendiri dari Drive + kolom sheet.
 */
function hapusFotoProfil_(payload, sessionToken) {
  const sess = requireRole_(sessionToken, ['anggota', 'admin', 'ketua']);
  const idAnggota = sess.idAnggota;
  const found = findAnggota_(idAnggota);
  if (!found) return { ok: false, error: 'Anggota tidak ditemukan' };
  withLock_(function () {
    const sh = getSheet_(found.tabName);
    // Hanya hapus referensi; file Drive lama tetap dipertahankan.
    sh.getRange(found.row, 13).setValue('');
  });
  logAudit_(idAnggota, 'HAPUS_FOTO_PROFIL', '', null);
  return { ok: true, data: { hasFotoProfil: false } };
}

/**
 * Upload bukti bayar iuran. Identitas dari sesi, bukan klien.
 * Payload: { bulan (0..11), tahun, nominal, catatan?, dataUrl }
 * File disimpan privat di Drive Komando/Bukti_Bayar/YYYY-MM/. URL viewer penuh
 * dicatat untuk referensi; status awal PENDING.
 */
function uploadBukti_(payload, sessionToken) {
  const sess = requireRole_(sessionToken, ['anggota', 'admin', 'ketua']);
  const bulan = Number(payload.bulan);
  const tahun = Number(payload.tahun);
  const nominal = Number(payload.nominal || 0);
  if (isNaN(bulan) || bulan < 0 || bulan > 11) return { ok: false, error: 'Bulan tidak valid' };
  if (isNaN(tahun) || tahun < 2020 || tahun > 2100) return { ok: false, error: 'Tahun tidak valid' };
  if (!nominal || nominal <= 0) return { ok: false, error: 'Nominal wajib diisi' };
  // Range nominal diatur Config (default 20.000 - nominalIuranFlat). Admin
  // bisa longgarkan/ketatkan tanpa redeploy.
  const nominalFlat = Number(getConfigValue_('nominalIuranFlat') || 50000);
  const nominalMin = Number(getConfigValue_('nominalIuranMin') || 20000);
  const nominalMaks = Number(getConfigValue_('nominalIuranMaks') || nominalFlat);
  if (nominal < nominalMin) return { ok: false, error: 'Nominal minimal Rp ' + nominalMin.toLocaleString('id-ID') };
  if (nominal > nominalMaks) return { ok: false, error: 'Nominal maksimal Rp ' + nominalMaks.toLocaleString('id-ID') };

  const dataUrl = String(payload.dataUrl || '');
  const m = dataUrl.match(/^data:(image\/(?:png|jpeg|webp));base64,([A-Za-z0-9+/=]+)$/);
  if (!m) return { ok: false, error: 'Format bukti tidak valid' };
  const mime = m[1];
  var bytes;
  try { bytes = Utilities.base64Decode(m[2]); } catch (err) {
    return { ok: false, error: 'base64 tidak dapat didecode' };
  }
  if (bytes.length > FOTO_PROFIL_MAX_BYTES) return { ok: false, error: 'Ukuran bukti > 5 MB' };
  if (!validateFotoBytes_(bytes, mime)) {
    return { ok: false, error: 'Isi file bukti tidak cocok tipe yang diklaim' };
  }

  const found = findAnggota_(sess.idAnggota);
  if (!found) return { ok: false, error: 'Anggota tidak ditemukan' };

  const ext = mime === 'image/png' ? 'png' : mime === 'image/webp' ? 'webp' : 'jpg';
  const yymm = Utilities.formatDate(new Date(), 'Asia/Jakarta', 'yyyy-MM');
  const filename = sess.idAnggota + '_' + BULAN_ID_SHORT[bulan] + tahun + '.' + ext;
  const blob = Utilities.newBlob(bytes, mime, filename);

  const result = withLock_(function () {
    const folder = getOrCreateKomandoSubfolder_('Bukti_Bayar/' + yymm);
    const file = folder.createFile(blob);
    const fileUrl = file.getUrl();

    const buktiId = randomToken_(16);
    const jenis = found.tabName === 'Anggota_Bike' ? 'Bike' : 'Car';
    const sh = getSheet_('Bukti');
    const row = sh.getLastRow() + 1;
    const bulanLabel = BULAN_ID[bulan] + ' ' + tahun;
    sh.appendRow([
      new Date(), sess.idAnggota, found.data[1], jenis,
      bulanLabel, nominal, fileUrl, 'PENDING', '', '',
      String(payload.catatan || ''), buktiId
    ]);
    // Kolom E (Bulan) perlu dipaksa teks: Sheet auto-convert "November 2026" → Date.
    sh.getRange(row, 5).setNumberFormat('@').setValue(bulanLabel);
    // Bukti_URL (kolom G) sebagai hyperlink clickable, bukan teks biasa.
    try {
      sh.getRange(row, 7).setRichTextValue(
        SpreadsheetApp.newRichTextValue().setText('📎 Lihat bukti').setLinkUrl(fileUrl).build()
      );
    } catch (_) {}
    return { buktiId: buktiId, fileId: file.getId() };
  });

  logAudit_(sess.idAnggota, 'UPLOAD_BUKTI', result.buktiId, { bulan: bulan, tahun: tahun, nominal: nominal });
  return { ok: true, data: { buktiId: result.buktiId, status: 'PENDING' } };
}

function cekStatusIuran_(payload, sessionToken) {
  const sess = requireRole_(sessionToken, ['anggota', 'admin', 'ketua']);
  const found = findAnggota_(sess.idAnggota);
  if (!found) return { ok: false, error: 'Anggota tidak ditemukan' };

  const jenis = found.tabName === 'Anggota_Bike' ? 'Bike' : 'Car';
  const iuranTab = 'Iuran_' + jenis;
  const sh = getSheet_(iuranTab);

  // Tab iuran dibaca melalui tampilan logis tanpa kolom No.
  const last = sh.getLastRow();
  let iuranRow = null;
  if (last >= 2) {
    const ids = sh.getRange(2, 1, last - 1, 1).getValues().flat();
    const idx = ids.findIndex((x) => String(x).toUpperCase() === String(sess.idAnggota).toUpperCase());
    if (idx >= 0) {
      iuranRow = sh.getRange(idx + 2, 1, 1, sh.getLastColumn()).getValues()[0];
    }
  }

  const now = new Date();
  const currentMonth = now.getMonth(); // 0=Jan
  const currentYear = now.getFullYear();
  const months = [];
  for (let i = 0; i < 12; i++) {
    const monthCol = getBulanCol_(sh, i);
    const val = iuranRow ? iuranRow[monthCol - 1] : null;
    // Pasca-migrasi 30 Nov 2026 sel bulan berisi nominal (rupiah).
    // Nilai legacy TRUE/FALSE tetap dibaca sebagai paid/unpaid agar
    // periode transisi tidak membuat anggota kehilangan status lunas.
    const nominalBulan = Number(val || 0);
    const paid = nominalBulan > 0 || val === true || String(val).toUpperCase() === 'TRUE';
    months.push({
      bulan: BULAN_ID_SHORT[i],
      bulanFull: BULAN_ID[i],
      index: i,
      paid,
      nominal: nominalBulan,
      current: i === currentMonth,
      future: i > currentMonth
    });
  }

  const nominalIuran = Number(getConfigValue_('nominalIuranFlat') || 50000);
  const bulanLunas = months.filter((m) => m.paid).length;
  const totalLunasReal = months.reduce((sum, m) => sum + m.nominal, 0);
  const perluReminder = !months[currentMonth].paid;
  const config = getConfigAll_();
  const popupTemplate = (config.templatePopupBelumBayar || '')
    .replace(/{nama}/g, String(sess.idAnggota))
    .replace(/{bulan}/g, BULAN_ID[currentMonth] + ' ' + currentYear)
    .replace(/{nominal}/g, Number(nominalIuran).toLocaleString('id-ID'));

  return {
    ok: true,
    data: {
      tahun: currentYear,
      currentMonthIdx: currentMonth,
      currentMonthLabel: BULAN_ID[currentMonth],
      perluReminder,
      months,
      bulanLunas,
      nominalIuran,
      // totalLunas = jumlah nominal sel bulan yang diisi (post-migrasi); fallback
      // ke bulanLunas*nominal untuk baris lama yang belum dimigrasi (masih TRUE).
      totalLunas: totalLunasReal > 0 ? totalLunasReal : bulanLunas * nominalIuran,
      popupTemplate
    }
  };
}

function gantiPassword_(payload, sessionToken) {
  const sess = requireRole_(sessionToken, ['anggota', 'admin', 'ketua']);
  const oldPw = String(payload && payload.oldPassword || '');
  const newPw = String(payload && payload.newPassword || '');
  if (!oldPw || !newPw) return { ok: false, error: 'oldPassword/newPassword kosong' };
  if (newPw.length < 6) return { ok: false, error: 'Password baru minimal 6 karakter' };

  const result = withLock_(function () {
    const found = findAnggota_(sess.idAnggota);
    if (!found) return { ok: false, error: 'Anggota tidak ditemukan' };
    const storedPw = String(found.data[9] || '');
    if (!matchesAccountPassword_(oldPw, storedPw)) {
      return { ok: false, error: 'Password lama salah' };
    }
    simpanPasswordAkun_(sess.idAnggota, found, newPw, false);
    return { ok: true };
  });
  if (!result.ok) return result;

  // Revoke semua sesi lain milik user ini (kecuali session yang sedang dipakai)
  try {
    const shTok = getSheet_('Token');
    const lastT = shTok.getLastRow();
    if (lastT >= 2) {
      const rows = shTok.getRange(2, 1, lastT - 1, 5).getValues();
      for (var i = rows.length - 1; i >= 0; i--) {
        if (String(rows[i][1]).toUpperCase() === String(sess.idAnggota).toUpperCase()
            && rows[i][0] !== sessionToken) {
          shTok.deleteRow(i + 2);
          renumberDisplayNo_('Token');
        }
      }
    }
  } catch (err) { logError_('gantiPassword_ revoke', err); }

  logAudit_(sess.idAnggota, 'GANTI_PASSWORD', sess.idAnggota, null);
  return { ok: true, data: { message: 'Password berhasil diganti' } };
}

function pengunduranDiri_(payload, sessionToken) {
  const sess = requireRole_(sessionToken, ['anggota']);
  const alasan = String(payload && payload.alasan || '').trim();
  if (!alasan) return { ok: false, error: 'Alasan wajib diisi' };

  const result = withLock_(function () {
    const found = findAnggota_(sess.idAnggota);
    if (!found) return { ok: false, error: 'Anggota tidak ditemukan' };
    const sh = getSheet_(found.tabName);
    // Kolom logis 11 = Status; helper menyesuaikan No fisik.
    sh.getRange(found.row, 11).setValue('KELUAR');
    return { ok: true, nama: found.data[1], wa: found.data[3] };
  });
  if (!result.ok) return result;

  // Siapkan WA link ke admin utama
  const cfg = getConfigAll_();
  const noAdmin = String(cfg.noAdminUtama || '').replace(/[^0-9]/g, '');
  const waText = 'Halo Admin KOMANDO,\n\nSaya ' + result.nama + ' (' + sess.idAnggota + ') ' +
    'mengajukan pengunduran diri.\n\nAlasan: ' + alasan + '\n\nTerima kasih 🙏';
  const waUrl = noAdmin
    ? ('https://wa.me/' + noAdmin + '?text=' + encodeURIComponent(waText))
    : '';

  revokeSession_(sessionToken);
  logAudit_(sess.idAnggota, 'PENGUNDURAN_DIRI', sess.idAnggota, { alasan: alasan });
  return { ok: true, data: { status: 'KELUAR', waUrl: waUrl } };
}

/**
 * Riwayat bayar milik sendiri. Identitas dari sesi.
 * Return list sorted desc by timestamp.
 */
function getRiwayatBayar_(payload, sessionToken) {
  const sess = requireRole_(sessionToken, ['anggota', 'admin', 'ketua']);
  const sh = getSheet_('Bukti');
  const last = sh.getLastRow();
  if (last < 2) return { ok: true, data: [] };
  const vals = sh.getRange(2, 1, last - 1, 12).getValues();
  const idUp = String(sess.idAnggota).toUpperCase();
  const data = vals
    .filter(function (r) { return String(r[1]).toUpperCase() === idUp; })
    .map(function (r) {
      const period = parseBulanBukti_(r[4]);
      return {
        buktiId: String(r[11] || ''),
        tanggalUpload: r[0] instanceof Date ? r[0].toISOString() : String(r[0]),
        bulan: period ? period.bulan : -1,
        tahun: period ? period.tahun : 0,
        nominal: Number(r[5] || 0),
        catatan: String(r[10] || ''),
        status: String(r[7] || 'PENDING'),
        verifiedBy: String(r[8] || '') || undefined,
        verifiedAt: r[9] instanceof Date ? r[9].toISOString() : (r[9] ? String(r[9]) : undefined)
      };
    })
    .sort(function (a, b) { return a.tanggalUpload < b.tanggalUpload ? 1 : -1; });
  return { ok: true, data: data };
}

function getPeraturan_(payload, sessionToken) {
  const sh = getSheet_('Peraturan');
  const last = sh.getLastRow();
  if (last < 2) return { ok: true, data: [] };
  const rows = sh.getRange(2, 1, last - 1, 4).getValues();
  const data = rows.map(r => ({ no: r[0], judul: r[1], isi: r[2], updatedAt: r[3] }));
  return { ok: true, data };
}

function getAcaraAktif_() {
  const sh = getSheet_('Acara');
  const last = sh.getLastRow();
  if (last < 2) return { ok: true, data: null };
  const rows = sh.getRange(2, 1, last - 1, 6).getValues();
  const now = new Date();
  for (const r of rows) {
    const [judul, gambarUrl, tglMulai, tglSelesai, uploadedBy, aktif] = r;
    if (!aktif) continue;
    if (new Date(tglMulai) <= now && now <= new Date(tglSelesai)) {
      return { ok: true, data: { judul, gambarUrl, tglMulai, tglSelesai, uploadedBy } };
    }
  }
  return { ok: true, data: null };
}
