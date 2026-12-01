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
        buktiUrl: String(r[6] || ''),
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
        const nama = String(vals[i][2] || '');
        const buktiUrl = String(vals[i][6] || '');
        // Pastikan target iuran ada sebelum bukti berubah status. Jangan
        // mengonfirmasi pembayaran bila centang Bike/Car tidak bisa ditulis.
        if (action === 'APPROVE') {
          const iuranTab = jenis === 'Car' ? 'Iuran_Car' : 'Iuran_Bike';
          const iuranSh = getSheet_(iuranTab);
          const ilast = iuranSh.getLastRow();
          if (ilast < 2) return { ok: false, error: 'Tab iuran belum memiliki anggota; bukti tetap PENDING' };
          const ids = iuranSh.getRange(2, 1, ilast - 1, 1).getValues().flat();
          const idx = ids.findIndex(function (x) {
            return String(x).toUpperCase() === idAnggota.toUpperCase();
          });
          if (idx < 0) return { ok: false, error: 'ID tidak ditemukan di ' + iuranTab + '; bukti tetap PENDING' };
          let bulanCol;
          try { bulanCol = getBulanCol_(iuranSh, bIdx); }
          catch (err) { return { ok: false, error: 'Kolom iuran tidak siap; bukti tetap PENDING' }; }
          // Nominal iuran = nominal bukti (vals[i][5]) agar sheet mencerminkan
          // jumlah uang yang benar-benar diverifikasi, bukan sekadar TRUE.
          const nominalBukti = Number(vals[i][5] || getConfigValue_('nominalIuranFlat') || 50000);
          iuranSh.getRange(idx + 2, bulanCol).setValue(nominalBukti);
          iuranSh.getRange(idx + 2, bulanCol).setNumberFormat('#,##0');

          // Sinkron ke tab Keuangan sebagai Pemasukan kategori Iuran.
          // Guard idempoten: cari BuktiID di kolom Keterangan supaya satu
          // bukti tidak dicatat dua kali meski action dipanggil ulang.
          try {
            const buktiId = String(vals[i][11] || '');
            const marker = 'BuktiID:' + buktiId;
            const keuSh = getSheet_('Keuangan');
            const keuLast = keuSh.getLastRow();
            let already = false;
            if (keuLast >= 2 && buktiId) {
              const ketCol = keuSh.getRange(2, 5, keuLast - 1, 1).getValues().flat();
              already = ketCol.some(function (v) { return String(v || '').indexOf(marker) >= 0; });
            }
            if (!already) {
              const keterangan = 'Iuran ' + jenis + ' ' + BULAN_ID[bIdx] + ' ' + period.tahun +
                ' — ' + nama + ' (' + idAnggota + ') [' + marker + ']';
              keuSh.appendRow([new Date(), 'Masuk', 'Iuran', nominalBukti, keterangan, sess.idAnggota]);
            }
          } catch (errKeu) { logError_('verifyBukti_ sync keuangan', errKeu); }
        }

        sh.getRange(row, 8).setValue(newStatus);
        sh.getRange(row, 9).setValue(sess.idAnggota);
        sh.getRange(row, 10).setValue(new Date());
        if (alasan) sh.getRange(row, 11).setValue(alasan);

        // Jadikan sel Bukti_URL hyperlink supaya admin bisa klik langsung.
        if (buktiUrl) {
          try {
            sh.getRange(row, 7).setRichTextValue(
              SpreadsheetApp.newRichTextValue().setText('📎 Lihat bukti').setLinkUrl(buktiUrl).build()
            );
          } catch (_) {}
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
  const id = String(payload && payload.idAnggota || '').trim().toUpperCase();
  const alasan = String(payload && payload.alasan || '').trim();
  const statusBaru = String(payload && payload.status || 'NONAKTIF').toUpperCase();
  if (!id) return { ok: false, error: 'idAnggota kosong' };
  if (statusBaru !== 'NONAKTIF' && statusBaru !== 'KELUAR' && statusBaru !== 'AKTIF') {
    return { ok: false, error: 'status harus AKTIF/NONAKTIF/KELUAR' };
  }
  // Admin tidak boleh menonaktifkan dirinya sendiri (anti kunci diri).
  if (id === sess.idAnggota && statusBaru !== 'AKTIF') {
    return { ok: false, error: 'Tidak bisa menonaktifkan akun yang sedang login.' };
  }

  const result = withLock_(function () {
    const found = findAnggota_(id);
    if (!found) return { ok: false, error: 'Anggota tidak ditemukan' };
    const sh = getSheet_(found.tabName);
    sh.getRange(found.row, 11).setValue(statusBaru); // kolom logis 11 = Status

    // Revoke semua sesi aktif milik anggota tsb supaya PWA langsung
    // menolak request berikutnya meski token belum kadaluarsa 7 hari.
    var sesiDicabut = 0;
    if (statusBaru !== 'AKTIF') {
      try {
        const shTok = getSheet_('Token');
        const lastT = shTok.getLastRow();
        if (lastT >= 2) {
          const rows = shTok.getRange(2, 1, lastT - 1, 5).getValues();
          for (var i = rows.length - 1; i >= 0; i--) {
            if (String(rows[i][1]).toUpperCase() === id) {
              shTok.deleteRow(i + 2);
              sesiDicabut++;
            }
          }
          if (sesiDicabut > 0) renumberDisplayNo_('Token');
        }
      } catch (errT) { logError_('nonaktifkanAnggota revoke', errT); }
    }

    return { ok: true, tabName: found.tabName, nama: found.data[1], sesiDicabut: sesiDicabut };
  });
  if (!result.ok) return result;

  logAudit_(sess.idAnggota, 'SET_STATUS_ANGGOTA', id, {
    status: statusBaru, alasan: alasan, tab: result.tabName, sesiDicabut: result.sesiDicabut
  });
  return { ok: true, data: { idAnggota: id, status: statusBaru, nama: result.nama, sesiDicabut: result.sesiDicabut } };
}

function getListBelumBayar_(payload, sessionToken) {
  requireRole_(sessionToken, ['admin', 'ketua']);
  const jenisFilter = String(payload && payload.jenis || 'Semua');
  const bulanNow = new Date().getMonth();
  const bulanRaw = payload && payload.bulan;
  const bulan = (bulanRaw === 0 || bulanRaw) ? Number(bulanRaw) : bulanNow;
  if (!(bulan >= 0 && bulan <= 11)) return { ok: false, error: 'bulan di luar 0..11' };

  const result = [];
  ['Bike', 'Car'].forEach(function (jenis) {
    if (jenisFilter !== 'Semua' && jenisFilter !== jenis) return;
    const tabAnggota = jenis === 'Bike' ? 'Anggota_Bike' : 'Anggota_Car';
    const tabIuran = jenis === 'Bike' ? 'Iuran_Bike' : 'Iuran_Car';
    const shA = getSheet_(tabAnggota);
    const shI = getSheet_(tabIuran);
    const lastA = shA.getLastRow();
    if (lastA < 2) return;

    // Baca semua kolom bulan sekaligus untuk hitung status target + tunggakan
    // kumulatif Jan..bulan target (aktif dihitung "nunggak" bila belum lunas).
    const lunasMap = {};
    const tunggakMap = {};
    const lastI = shI.getLastRow();
    if (lastI >= 2) {
      const ids = shI.getRange(2, 1, lastI - 1, 1).getValues().flat();
      const monthCols = [];
      for (var m = 0; m <= bulan; m++) monthCols.push(getBulanCol_(shI, m));
      const minCol = Math.min.apply(null, monthCols);
      const maxCol = Math.max.apply(null, monthCols);
      const grid = shI.getRange(2, minCol, lastI - 1, maxCol - minCol + 1).getValues();
      for (var i = 0; i < ids.length; i++) {
        const idKey = String(ids[i]).toUpperCase();
        var tunggak = 0;
        for (var mm = 0; mm <= bulan; mm++) {
          const val = grid[i][monthCols[mm] - minCol];
          const lunas = Number(val || 0) > 0 || val === true;
          if (mm === bulan) lunasMap[idKey] = lunas;
          if (!lunas) tunggak++;
        }
        tunggakMap[idKey] = tunggak;
      }
    }

    const rows = shA.getRange(2, 1, lastA - 1, 13).getValues();
    rows.forEach(function (r) {
      const status = String(r[10] || '').toUpperCase();
      if (status !== 'AKTIF') return;
      const id = String(r[0] || '').toUpperCase();
      if (lunasMap[id]) return;
      result.push({
        idAnggota: id, nama: String(r[1] || ''), wa: String(r[3] || ''),
        jenis: jenis, bulan: bulan,
        tunggakanBulan: Number(tunggakMap[id] || 1)
      });
    });
  });

  return { ok: true, data: { bulan: bulan, jumlah: result.length, rows: result } };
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

function listAnggota_(payload, sessionToken) {
  requireRole_(sessionToken, ['admin', 'ketua']);
  const jenisFilter = String(payload && payload.jenis || 'Semua');
  const statusFilter = String(payload && payload.status || 'AKTIF').toUpperCase();
  const out = [];
  ['Bike', 'Car'].forEach(function (jenis) {
    if (jenisFilter !== 'Semua' && jenisFilter !== jenis) return;
    const tab = jenis === 'Bike' ? 'Anggota_Bike' : 'Anggota_Car';
    const sh = getSheet_(tab);
    const last = sh.getLastRow();
    if (last < 2) return;
    const rows = sh.getRange(2, 1, last - 1, 13).getValues();
    rows.forEach(function (r) {
      const status = String(r[10] || '').toUpperCase();
      if (statusFilter !== 'SEMUA' && status !== statusFilter) return;
      const id = String(r[0] || '').trim();
      if (!id) return;
      out.push({
        idAnggota: id,
        nama: String(r[1] || ''),
        nik: maskNik_(String(r[2] || '')),
        wa: String(r[3] || ''),
        plat: String(r[6] || ''),
        status: status,
        tglGabung: fmtDate_(r[11]),
        jenis: jenis,
        jabatan: getJabatanPengurus_(id)
      });
    });
  });
  // Sort: Bike dulu, lalu nama a-z
  out.sort(function (a, b) {
    if (a.jenis !== b.jenis) return a.jenis < b.jenis ? -1 : 1;
    return String(a.nama).localeCompare(String(b.nama), 'id');
  });
  return { ok: true, data: out };
}

function listPengurus_(payload, sessionToken) {
  requireRole_(sessionToken, ['admin', 'ketua']);
  const tab = getSS_().getSheetByName('Pengurus');
  if (!tab) return { ok: true, data: [] };
  const last = tab.getLastRow();
  if (last < 2) return { ok: true, data: [] };
  const idCol = kolomPengurus_(tab, 'id anggota');
  const jabCol = kolomPengurus_(tab, 'jabatan');
  var namaCol = 0;
  try { namaCol = kolomPengurus_(tab, 'nama'); } catch (_) {}
  const width = Math.max(idCol, jabCol, namaCol);
  const rows = tab.getRange(2, 1, last - 1, width).getDisplayValues();
  const out = [];
  rows.forEach(function (r) {
    const id = String(r[idCol - 1] || '').trim().toUpperCase();
    if (!id) return;
    const jabatan = String(r[jabCol - 1] || '').trim();
    var nama = namaCol ? String(r[namaCol - 1] || '').trim() : '';
    if (!nama) {
      const m = findAnggota_(id);
      if (m) nama = String(m.data[1] || '');
    }
    out.push({ idAnggota: id, nama: nama, jabatan: jabatan });
  });
  out.sort(function (a, b) { return String(a.nama).localeCompare(String(b.nama), 'id'); });
  return { ok: true, data: out };
}

function getRiwayatAdmin_(payload, sessionToken) {
  requireRole_(sessionToken, ['admin']);
  const filter = payload || {};
  const bulanF = (filter.bulan === 0 || filter.bulan) ? Number(filter.bulan) : null;
  const tahunF = filter.tahun ? Number(filter.tahun) : null;
  const statusF = filter.status ? String(filter.status).toUpperCase() : null;
  const jenisF = filter.jenis ? String(filter.jenis) : null;
  const searchF = filter.search ? String(filter.search).toLowerCase() : null;
  const limit = Math.min(Number(filter.limit || 500), 2000);

  const sh = getSheet_('Bukti');
  const last = sh.getLastRow();
  if (last < 2) return { ok: true, data: [] };
  const vals = sh.getRange(2, 1, last - 1, 12).getValues();
  const out = [];
  for (var i = vals.length - 1; i >= 0; i--) {
    const r = vals[i];
    const period = parseBulanBukti_(r[4]);
    const status = String(r[7] || '').toUpperCase();
    const jenis = String(r[3] || '');
    const id = String(r[1] || '');
    const nama = String(r[2] || '');
    if (bulanF !== null && (!period || period.bulan !== bulanF)) continue;
    if (tahunF !== null && (!period || period.tahun !== tahunF)) continue;
    if (statusF && status !== statusF) continue;
    if (jenisF && jenis !== jenisF) continue;
    if (searchF) {
      const hay = (id + ' ' + nama).toLowerCase();
      if (hay.indexOf(searchF) < 0) continue;
    }
    out.push({
      buktiId: String(r[11] || ''),
      idAnggota: id, nama: nama, jenis: jenis,
      tanggalUpload: r[0] instanceof Date ? r[0].toISOString() : String(r[0]),
      bulan: period ? period.bulan : -1,
      tahun: period ? period.tahun : 0,
      nominal: Number(r[5] || 0),
      buktiUrl: String(r[6] || ''),
      status: status,
      verifiedBy: String(r[8] || ''),
      verifiedAt: r[9] instanceof Date ? r[9].toISOString() : String(r[9] || ''),
      catatan: String(r[10] || '')
    });
    if (out.length >= limit) break;
  }
  return { ok: true, data: out };
}
