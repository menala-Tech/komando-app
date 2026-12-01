/**
 * Actions untuk role Ketua.
 */

function getDashboard_(payload, sessionToken) {
  requireRole_(sessionToken, ['admin', 'ketua']);
  // Baca dari Dashboard_Cache yang di-refresh via trigger harian
  const sh = getSheet_('Dashboard_Cache');
  const last = sh.getLastRow();
  if (last < 2) {
    return { ok: true, data: { message: 'Cache belum di-build. Jalankan rebuildDashboardCache() dari editor.' } };
  }
  const rows = sh.getRange(2, 1, last - 1, 2).getValues();
  const data = {};
  for (const r of rows) data[r[0]] = r[1];
  return { ok: true, data };
}

function listAnggotaRajin_(payload, sessionToken) {
  requireRole_(sessionToken, ['admin', 'ketua']);
  const limit = Math.min(Number(payload && payload.limit || 20), 100);
  const now = new Date();
  const bulanIni = now.getMonth();
  const tahunIni = now.getFullYear();

  const bulanRange = [];
  for (var k = 0; k < 6; k++) {
    const d = new Date(tahunIni, bulanIni - k, 1);
    bulanRange.push({ bulan: d.getMonth(), tahun: d.getFullYear() });
  }

  const out = [];
  ['Bike', 'Car'].forEach(function (jenis) {
    const tabA = jenis === 'Bike' ? 'Anggota_Bike' : 'Anggota_Car';
    const tabI = jenis === 'Bike' ? 'Iuran_Bike' : 'Iuran_Car';
    const shA = getSheet_(tabA);
    const shI = getSheet_(tabI);
    const lastA = shA.getLastRow();
    const lastI = shI.getLastRow();
    if (lastA < 2 || lastI < 2) return;

    const anggotaRows = shA.getRange(2, 1, lastA - 1, 13).getValues();
    const iuranIds = shI.getRange(2, 1, lastI - 1, 1).getValues().flat();
    const monthCols = Array.from({ length: 12 }, function (_, i) { return getBulanCol_(shI, i); });
    const grid = shI.getRange(2, 1, lastI - 1, shI.getLastColumn()).getValues();

    anggotaRows.forEach(function (r) {
      if (String(r[10] || '').toUpperCase() !== 'AKTIF') return;
      const id = String(r[0] || '').toUpperCase();
      const idxI = iuranIds.findIndex(function (x) { return String(x).toUpperCase() === id; });
      if (idxI < 0) return;
      var lunas = 0;
      bulanRange.forEach(function (b) {
        // Grid hanya memuat status tahun berjalan; bulan di tahun lalu tidak dihitung.
        if (b.tahun !== tahunIni) return;
        const cell = grid[idxI][monthCols[b.bulan] - 1];
        if (Number(cell || 0) > 0 || cell === true) lunas++;
      });
      out.push({
        idAnggota: id,
        nama: String(r[1] || ''),
        jenis: jenis,
        lunas6Bulan: lunas,
        periode: bulanRange.length
      });
    });
  });

  out.sort(function (a, b) { return b.lunas6Bulan - a.lunas6Bulan; });
  return { ok: true, data: out.slice(0, limit) };
}

function reviewCalon_(payload, sessionToken) {
  const sess = requireRole_(sessionToken, ['admin', 'ketua']);
  const action = String(payload && payload.action || '').toLowerCase();
  const requestId = String(payload && payload.requestId || '').trim();
  if (!requestId || action !== 'reject') {
    return { ok: false, error: 'Parameter tidak valid' };
  }
  const result = withLock_(function () {
    const sh = getSheet_('Antrean');
    const last = sh.getLastRow();
    if (last < 2) return { ok: false, error: 'Antrean kosong' };
    const rows = sh.getRange(2, 1, last - 1, 8).getValues();
    const matches = [];
    rows.forEach(function (r, i) {
      if (String(r[1] || '').trim() === requestId) matches.push({ row: i + 2, values: r });
    });
    if (matches.length !== 1) {
      return { ok: false, error: matches.length ? 'requestId ganda; tidak ada perubahan' : 'requestId tidak ditemukan' };
    }
    const found = matches[0];
    if (String(found.values[7] || '').toUpperCase() !== 'MENUNGGU_REVIEW') {
      return { ok: false, error: 'Sudah diproses (status ' + String(found.values[7] || '') + ')' };
    }
    sh.getRange(found.row, 6, 1, 2).clearContent();
    sh.getRange(found.row, 8).setValue('DITOLAK');
    return { ok: true, nama: String(found.values[2] || '') };
  });
  if (!result.ok) return { ok: false, error: result.error };
  logAudit_(sess.idAnggota, 'TOLAK_CALON', requestId, { nama: result.nama });
  return { ok: true, data: { status: 'DITOLAK' } };
}

function uploadAcara_(payload, sessionToken) {
  const sess = requireRole_(sessionToken, ['ketua']); // HANYA ketua
  const judul = String(payload && payload.judul || '').trim();
  const mulaiRaw = String(payload && payload.tglMulai || '').trim();
  const selesaiRaw = String(payload && payload.tglSelesai || '').trim();
  const dataUrl = String(payload && payload.gambarDataUrl || '');
  if (!judul || judul.length > 160) return { ok: false, error: 'Judul wajib diisi (maksimal 160 karakter)' };
  const mulai = new Date(mulaiRaw + 'T00:00:00');
  const selesai = new Date(selesaiRaw + 'T23:59:59');
  if (!mulaiRaw || !selesaiRaw || isNaN(mulai.getTime()) || isNaN(selesai.getTime()) || selesai < mulai) {
    return { ok: false, error: 'Rentang tanggal acara tidak valid' };
  }
  const match = dataUrl.match(/^data:(image\/(?:png|jpeg|webp));base64,([A-Za-z0-9+/=]+)$/);
  if (!match) return { ok: false, error: 'Gambar wajib berupa PNG, JPEG, atau WebP' };
  let bytes;
  try { bytes = Utilities.base64Decode(match[2]); } catch (err) {
    return { ok: false, error: 'Gambar tidak dapat dibaca' };
  }
  if (!bytes.length || bytes.length > 5 * 1024 * 1024) return { ok: false, error: 'Ukuran gambar harus di bawah 5 MB' };
  if (!validateFotoBytes_(bytes, match[1])) return { ok: false, error: 'Isi gambar tidak cocok dengan formatnya' };

  const ext = match[1] === 'image/png' ? 'png' : match[1] === 'image/webp' ? 'webp' : 'jpg';
  const rootId = getConfigValue_('driveKomandoFolderId');
  if (!rootId) return { ok: false, error: 'Folder Acara belum dikonfigurasi' };
  let folder = DriveApp.getFolderById(rootId);
  const folderNames = ['Acara'];
  for (let i = 0; i < folderNames.length; i++) {
    const folders = folder.getFoldersByName(folderNames[i]);
    if (!folders.hasNext()) return { ok: false, error: 'Folder Acara belum tersedia; tidak dibuat otomatis' };
    folder = folders.next();
  }
  const stamp = Utilities.formatDate(new Date(), 'Asia/Jakarta', 'yyyyMMdd_HHmmss');
  const file = folder.createFile(Utilities.newBlob(bytes, match[1], 'acara_' + stamp + '.' + ext));
  // Sharing Drive sengaja tidak diubah; akses file mengikuti izin folder.
  const gambarUrl = file.getUrl();
  const sh = getSheet_('Acara');
  const result = withLock_(function () {
    sh.appendRow([judul, gambarUrl, mulai, selesai, sess.idAnggota, true]);
    const row = sh.getLastRow();
    // GambarURL (kol 2) jadi hyperlink supaya admin bisa buka poster langsung.
    try {
      sh.getRange(row, 2).setRichTextValue(
        SpreadsheetApp.newRichTextValue().setText('🖼️ Lihat poster').setLinkUrl(gambarUrl).build()
      );
    } catch (_) {}
    return { judul: judul, gambarUrl: gambarUrl, tglMulai: mulai.toISOString(), tglSelesai: selesai.toISOString() };
  });
  logAudit_(sess.idAnggota, 'UPLOAD_ACARA', judul, { tglMulai: mulaiRaw, tglSelesai: selesaiRaw });
  return { ok: true, data: result };
}

function getRiwayatKetua_(payload, sessionToken) {
  requireRole_(sessionToken, ['ketua']);
  const bulan = String(payload && payload.bulan || '');
  if (!/^20\d{2}-(0[1-9]|1[0-2])$/.test(bulan)) {
    return { ok: false, error: 'Bulan tidak valid.' };
  }
  const sh = getSheet_('Keuangan');
  const last = sh.getLastRow();
  const rows = last > 1 ? sh.getRange(2, 1, last - 1, 5).getValues() : [];
  const transaksi = [];
  let pemasukan = 0;
  let pengeluaran = 0;
  let dilewati = 0;
  for (const [rawDate, rawType, kategori, rawNominal, keterangan] of rows) {
    if ([rawDate, rawType, kategori, rawNominal, keterangan].every(v => v === '' || v == null)) continue;
    const tanggal = String(fmtDate_(rawDate)).trim();
    if (!/^20\d{2}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/.test(tanggal)) {
      dilewati++;
      continue;
    }
    if (!tanggal.startsWith(bulan + '-')) continue;
    const type = String(rawType).trim().toLowerCase();
    const jenis = ['masuk', 'pemasukan'].includes(type) ? 'Masuk'
      : ['keluar', 'pengeluaran'].includes(type) ? 'Keluar' : '';
    const nominal = typeof rawNominal === 'number' ? rawNominal : Number(String(rawNominal).trim());
    if (!jenis || !Number.isSafeInteger(nominal) || nominal <= 0) {
      dilewati++;
      continue;
    }
    if (jenis === 'Masuk') pemasukan += nominal;
    else pengeluaran += nominal;
    transaksi.push({ tanggal, jenis, nominal, kategori: String(kategori || ''), keterangan: String(keterangan || '') });
  }
  transaksi.sort((a, b) => b.tanggal.localeCompare(a.tanggal));
  return { ok: true, data: { bulan, pemasukan, pengeluaran, saldoBulan: pemasukan - pengeluaran, transaksi, dilewati } };
}

function updatePeraturan_(payload, sessionToken) {
  const sess = requireRole_(sessionToken, ['ketua', 'admin']);
  const mode = String(payload && payload.mode || '').toLowerCase();
  const no = Number(payload && payload.no);
  const judul = String(payload.judul || '');
  const isi = String(payload.isi || '');
  if (!['add', 'edit'].includes(mode)) return { ok: false, error: 'Mode tambah/edit tidak valid' };
  if (!Number.isSafeInteger(no) || no < 1) return { ok: false, error: 'Nomor peraturan harus bilangan bulat positif' };
  if (!judul.trim() || judul.trim().length > 160) return { ok: false, error: 'Judul wajib diisi (maksimal 160 karakter)' };
  if (!isi.trim() || isi.trim().length > 20000) return { ok: false, error: 'Isi wajib diisi (maksimal 20.000 karakter)' };
  const sh = getSheet_('Peraturan');
  const result = withLock_(() => {
    const last = sh.getLastRow();
    const rows = last < 2 ? [] : sh.getRange(2, 1, last - 1, 5).getValues();
    const matches = [];
    rows.forEach((r, i) => { if (Number(r[0]) === no) matches.push(i + 2); });
    if (matches.length > 1) return { ok: false, error: 'Nomor peraturan ganda; tidak ada perubahan' };
    if (mode === 'edit' && matches.length !== 1) return { ok: false, error: 'Nomor peraturan tidak ditemukan' };
    if (mode === 'add' && matches.length) return { ok: false, error: 'Nomor sudah dipakai' };
    if (mode === 'add') {
      const maxNo = rows.reduce((max, r) => Math.max(max, Number(r[0]) || 0), 0);
      if (no !== maxNo + 1) return { ok: false, error: 'Nomor baru harus ' + (maxNo + 1) };
      sh.appendRow([no, judul.trim(), isi.trim(), new Date(), sess.idAnggota]);
    } else {
      sh.getRange(matches[0], 1, 1, 5).setValues([[no, judul.trim(), isi.trim(), new Date(), sess.idAnggota]]);
    }
    return { ok: true, data: { no: no, judul: judul.trim(), isi: isi.trim(), updatedAt: new Date().toISOString() } };
  });
  if (!result.ok) return result;
  logAudit_(sess.idAnggota, 'UPDATE_PERATURAN', 'no=' + no, { judul });
  return result;
}
