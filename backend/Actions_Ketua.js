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
  const limit = Number(payload.limit || 20);
  // TODO: hitung streak bayar sebelum tgl 5 dalam 6 bulan terakhir, sort desc
  return { ok: false, error: 'NOT_IMPLEMENTED: listAnggotaRajin_' };
}

function reviewCalon_(payload, sessionToken) {
  const sess = requireRole_(sessionToken, ['admin', 'ketua']);
  const action = payload.action; // 'accept' | 'reject'
  const requestId = payload.requestId;
  if (!requestId || !['accept', 'reject'].includes(action)) {
    return { ok: false, error: 'Parameter tidak valid' };
  }
  // TODO: update Antrean.Status → ACCEPTED/REJECTED, log, return template WA siap pakai
  return { ok: false, error: 'NOT_IMPLEMENTED: reviewCalon_' };
}

function uploadAcara_(payload, sessionToken) {
  requireRole_(sessionToken, ['ketua']); // HANYA ketua
  // TODO Phase 3: upload gambar ke Drive/Acara/, append ke tab Acara
  return { ok: false, error: 'NOT_IMPLEMENTED: uploadAcara_ (Phase 3)' };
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
  const no = Number(payload.no);
  const judul = String(payload.judul || '');
  const isi = String(payload.isi || '');
  const sh = getSheet_('Peraturan');
  withLock_(() => {
    const last = sh.getLastRow();
    if (last < 2 || no > last - 1) {
      sh.appendRow([last, judul, isi, new Date(), sess.idAnggota]);
    } else {
      sh.getRange(no + 1, 1, 1, 5).setValues([[no, judul, isi, new Date(), sess.idAnggota]]);
    }
  });
  logAudit_(sess.idAnggota, 'UPDATE_PERATURAN', 'no=' + no, { judul });
  return { ok: true };
}
