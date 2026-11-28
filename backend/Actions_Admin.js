/**
 * Actions untuk role Admin.
 */

function listAntrean_(payload, sessionToken) {
  requireRole_(sessionToken, ['admin', 'ketua']);
  const sh = getSheet_('Antrean');
  const last = sh.getLastRow();
  if (last < 2) return { ok: true, data: [] };
  const rows = sh.getRange(2, 1, last - 1, 8).getValues();
  const data = rows
    .filter(r => r[7] === 'MENUNGGU_REVIEW')
    .map(r => ({
      timestamp: r[0], requestId: r[1], nama: r[2], wa: r[3],
      jenis: r[4], status: r[7]
    }));
  return { ok: true, data };
}

/**
 * Admin konfirmasi calon di antrean: generate tokenDaftar + expiry, update status.
 * Return link form daftar + template WA ke calon.
 * Payload: { requestId }
 */
function konfirmasiAntrean_(payload, sessionToken) {
  const sess = requireRole_(sessionToken, ['admin', 'ketua']);
  const reqId = String(payload && payload.requestId || '').trim();
  if (!reqId) return { ok: false, error: 'requestId kosong' };

  const result = withLock_(function () {
    const sh = getSheet_('Antrean');
    const last = sh.getLastRow();
    if (last < 2) return { ok: false, error: 'Antrean kosong' };
    const vals = sh.getRange(2, 1, last - 1, 8).getValues();
    for (var i = 0; i < vals.length; i++) {
      if (String(vals[i][1]).trim() === reqId) {
        const row = i + 2;
        const status = String(vals[i][7] || '').toUpperCase();
        if (status !== 'MENUNGGU_REVIEW') {
          return { ok: false, error: 'Sudah diproses (status ' + status + ')' };
        }
        const token = randomToken_(24);
        const expiry = new Date(Date.now() + 7 * 24 * 3600 * 1000); // 7 hari
        sh.getRange(row, 6).setValue(token);
        sh.getRange(row, 7).setValue(expiry);
        sh.getRange(row, 8).setValue('DIKONFIRMASI');
        return {
          ok: true,
          nama: vals[i][2], wa: vals[i][3], jenis: vals[i][4] || 'Bike',
          token: token, expiry: expiry.toISOString()
        };
      }
    }
    return { ok: false, error: 'requestId tidak ditemukan' };
  });

  if (!result.ok) return { ok: false, error: result.error };

  const cfg = getConfigAll_();
  const base = String(cfg.frontendUrl || '').replace(/\/+$/, '');
  const linkDaftar = base + '/daftar?token=' + encodeURIComponent(result.token);
  const waText =
    'Halo ' + result.nama + ',\n\nPermohonan Anda untuk bergabung KOMANDO Batam sudah DIKONFIRMASI.\n\n' +
    'Silakan lengkapi pendaftaran via tautan ini (berlaku 7 hari):\n' + linkDaftar +
    '\n\nTerima kasih 🙏\nAdmin KOMANDO';
  const waUrl = 'https://wa.me/' + String(result.wa || '').replace(/[^0-9]/g, '') +
                '?text=' + encodeURIComponent(waText);

  logAudit_(sess.idAnggota, 'KONFIRMASI_ANTREAN', reqId, { jenis: result.jenis });

  return {
    ok: true,
    data: {
      linkDaftar: linkDaftar, waUrl: waUrl, token: result.token,
      expiry: result.expiry, nama: result.nama, wa: result.wa, jenis: result.jenis
    }
  };
}

function listBuktiPending_(payload, sessionToken) {
  requireRole_(sessionToken, ['admin']);
  // TODO: baca Bukti filter status PENDING
  return { ok: false, error: 'NOT_IMPLEMENTED: listBuktiPending_' };
}

function verifyBukti_(payload, sessionToken) {
  const sess = requireRole_(sessionToken, ['admin']);
  // TODO: update Bukti.Status, centang kolom bulan di Iuran_Bike/Car, log
  return { ok: false, error: 'NOT_IMPLEMENTED: verifyBukti_' };
}

function nonaktifkanAnggota_(payload, sessionToken) {
  const sess = requireRole_(sessionToken, ['admin', 'ketua']);
  // TODO: update Status, log, pindahkan ke Arsip_Anggota setelah 30 hari (via trigger)
  return { ok: false, error: 'NOT_IMPLEMENTED: nonaktifkanAnggota_' };
}

function getListBelumBayar_(payload, sessionToken) {
  requireRole_(sessionToken, ['admin', 'ketua']);
  const jenis = payload.jenis || 'Semua'; // Bike/Car/Semua
  const bulan = payload.bulan || new Date().getMonth(); // 0-11
  // TODO: cross reference Anggota x Iuran, return list dengan tunggakan bulan
  return { ok: false, error: 'NOT_IMPLEMENTED: getListBelumBayar_' };
}

function inputKeuangan_(payload, sessionToken) {
  requireRole_(sessionToken, ['admin']);
  const sh = getSheet_('Keuangan');
  withLock_(() => {
    sh.appendRow([
      new Date(),
      payload.jenis || 'Masuk',
      payload.kategori || '',
      Number(payload.nominal || 0),
      payload.keterangan || '',
      verifySession_(sessionToken).idAnggota
    ]);
  });
  return { ok: true };
}

function getRiwayatAdmin_(payload, sessionToken) {
  requireRole_(sessionToken, ['admin']);
  // TODO: baca Bukti dengan filter opsional (bulan, status, jenis, search nama/id)
  return { ok: false, error: 'NOT_IMPLEMENTED: getRiwayatAdmin_' };
}
