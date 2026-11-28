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

/**
 * Daftar bukti PENDING untuk admin review.
 */
function listBuktiPending_(payload, sessionToken) {
  requireRole_(sessionToken, ['admin', 'ketua']);
  const sh = getSheet_('Bukti');
  const last = sh.getLastRow();
  if (last < 2) return { ok: true, data: [] };
  const vals = sh.getRange(2, 1, last - 1, 12).getValues();
  const data = vals
    .filter(function (r) { return String(r[7] || '').toUpperCase() === 'PENDING'; })
    .map(function (r) {
      const period = parseBulanBukti_(r[4]);
      return {
        buktiId: String(r[11] || ''),
        idAnggota: String(r[1] || ''),
        nama: String(r[2] || ''),
        jenis: String(r[3] || 'Bike'),
        tanggalUpload: r[0] instanceof Date ? r[0].toISOString() : String(r[0]),
        bulan: period ? period.bulan : -1,
        tahun: period ? period.tahun : 0,
        nominal: Number(r[5] || 0),
        catatan: String(r[10] || ''),
        status: 'PENDING'
      };
    })
    .sort(function (a, b) { return a.tanggalUpload < b.tanggalUpload ? 1 : -1; });
  return { ok: true, data: data };
}

/**
 * Admin verifikasi bukti: APPROVE (centang bulan di Iuran) atau REJECT.
 * Payload: { buktiId, action: 'APPROVE' | 'REJECT', alasan }
 */
function verifyBukti_(payload, sessionToken) {
  const sess = requireRole_(sessionToken, ['admin', 'ketua']);
  const buktiId = String(payload && payload.buktiId || '').trim();
  const action = String(payload && payload.action || '').toUpperCase();
  const alasan = String(payload && payload.alasan || '');
  if (!buktiId) return { ok: false, error: 'buktiId kosong' };
  if (action !== 'APPROVE' && action !== 'REJECT') return { ok: false, error: 'action tidak valid' };

  const result = withLock_(function () {
    const sh = getSheet_('Bukti');
    const last = sh.getLastRow();
    if (last < 2) return { ok: false, error: 'Bukti kosong' };
    const vals = sh.getRange(2, 1, last - 1, 12).getValues();
    for (var i = 0; i < vals.length; i++) {
      if (String(vals[i][11]).trim() === buktiId) {
        const row = i + 2;
        const current = String(vals[i][7] || '').toUpperCase();
        if (current !== 'PENDING') {
          return { ok: false, error: 'Sudah diproses (status ' + current + ')' };
        }
        const idAnggota = String(vals[i][1]);
        const jenis = String(vals[i][3]);
        const period = parseBulanBukti_(vals[i][4]);
        if (action === 'APPROVE' && !period) {
          return { ok: false, error: 'Periode bukti tidak dikenali; status tidak diubah' };
        }
        const bIdx = period ? period.bulan : -1;

        const newStatus = action === 'APPROVE' ? 'DIVERIFIKASI' : 'DITOLAK';
        sh.getRange(row, 8).setValue(newStatus);
        sh.getRange(row, 9).setValue(sess.idAnggota);
        sh.getRange(row, 10).setValue(new Date());
        if (alasan) sh.getRange(row, 11).setValue(alasan);

        // Centang kolom bulan di tab Iuran_Bike/Car saat APPROVE
        if (action === 'APPROVE' && bIdx >= 0) {
          const iuranTab = jenis === 'Car' ? 'Iuran_Car' : 'Iuran_Bike';
          try {
            const iuranSh = getSheet_(iuranTab);
            const ilast = iuranSh.getLastRow();
            if (ilast >= 2) {
              const ids = iuranSh.getRange(2, 1, ilast - 1, 1).getValues().flat();
              const idx = ids.findIndex(function (x) {
                return String(x).toUpperCase() === idAnggota.toUpperCase();
              });
              if (idx >= 0) {
                // Kolom C..N = Jan..Des (bIdx + 3)
                iuranSh.getRange(idx + 2, bIdx + 3).setValue(true);
              }
            }
          } catch (err) { /* iuran tab mungkin belum ada */ }
        }

        return { ok: true, status: newStatus, idAnggota: idAnggota, bulanIdx: bIdx };
      }
    }
    return { ok: false, error: 'Bukti tidak ditemukan' };
  });

  if (!result.ok) return { ok: false, error: result.error };
  logAudit_(sess.idAnggota, 'VERIFY_BUKTI', buktiId, {
    action: action, target: result.idAnggota, bulan: result.bulanIdx
  });
  return { ok: true, data: { status: result.status } };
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
