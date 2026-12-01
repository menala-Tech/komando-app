const TAB_ANTREAN_PENGURUS = 'Antrean_Pengurus';
const JABATAN_PENGURUS = [
  'Ketua Umum', 'Wakil Ketua', 'Sekretaris', 'Bendahara', 'Koordinator R2',
  'Koordinator R4', 'Pengurus', 'Kasatgas', 'Wakasatgas', 'Satgas'
];

// Skema logis Antrean_Pengurus: [0=Waktu, 1=ID, 2=Nama, 3=Jabatan,
// 4=Status, 5=Ditinjau Oleh]. dataAntreanPengurus_ membaca 6 kolom
// supaya kompatibel dengan baris lama 5-kolom (Nama akan kosong).
function dataAntreanPengurus_(tab) {
  if (!tab) return [];
  const count = tab.getLastRow() - 1;
  if (count <= 0) return [];
  const width = Math.max(5, Math.min(6, tab.getLastColumn()));
  return tab.getRange(2, 1, count, width).getValues().map(function (row) {
    // Pad baris lama supaya posisi logis status/reviewer tetap benar
    // meskipun kolom Nama belum ditambah owner.
    if (width === 5) return [row[0], row[1], '', row[2], row[3], row[4]];
    return row;
  });
}

function mintaPengurus_(payload, sessionToken) {
  const sess = requireRole_(sessionToken, ['anggota', 'admin', 'ketua']);
  const jabatan = String(payload && payload.jabatan || '').trim();
  if (JABATAN_PENGURUS.indexOf(jabatan) < 0) return { ok: false, error: 'Pilih jabatan yang tersedia.' };
  return withLock_(function () {
    const id = sess.idAnggota;
    const anggota = findAnggota_(id);
    if (!anggota || String(anggota.data[10]).trim().toUpperCase() !== 'AKTIF') {
      return { ok: false, error: 'Pendaftaran Pengurus hanya untuk anggota aktif.' };
    }
    const ss = getSS_();
    let tab = ss.getSheetByName(TAB_ANTREAN_PENGURUS);
    if (getJabatanPengurus_(id) || dataAntreanPengurus_(tab).some(function (row) {
      return row[1] === id && row[4] === 'MENUNGGU_REVIEW';
    })) {
      return { ok: false, error: 'ID ini sudah tercatat sebagai Pengurus atau sedang menunggu review.' };
    }
    if (!tab) {
      tab = ss.insertSheet(TAB_ANTREAN_PENGURUS);
      tab.appendRow(['Waktu', 'ID Anggota', 'Nama', 'Jabatan', 'Status', 'Ditinjau Oleh']);
      tab.setFrozenRows(1);
    }
    const nama = String(anggota.data[1] || '');
    // Tulis 6 kolom bila header sudah mengandung Nama; else fallback
    // 5 kolom supaya tidak melebarkan sheet produksi sampai owner
    // menambahkan header Nama sendiri.
    if (tab.getLastColumn() >= 6) {
      tab.appendRow([new Date(), id, nama, jabatan, 'MENUNGGU_REVIEW', '']);
    } else {
      tab.appendRow([new Date(), id, jabatan, 'MENUNGGU_REVIEW', '']);
    }
    return { ok: true };
  });
}

function listAntreanPengurus_(payload, sessionToken) {
  requireRole_(sessionToken, ['admin', 'ketua']);
  const tab = getSS_().getSheetByName(TAB_ANTREAN_PENGURUS);
  return { ok: true, data: dataAntreanPengurus_(tab)
    .filter(function (row) { return row[4] === 'MENUNGGU_REVIEW'; })
    .map(function (row) {
      var nama = String(row[2] || '').trim();
      if (!nama) {
        // Fallback lookup untuk baris lama tanpa kolom Nama.
        var member = findAnggota_(row[1]);
        if (member) nama = String(member.data[1] || '');
      }
      return { idAnggota: row[1], nama: nama, jabatan: row[3] };
    }) };
}

function reviewPengurus_(payload, sessionToken) {
  const sess = requireRole_(sessionToken, ['admin', 'ketua']);
  const id = String(payload && payload.idAnggota || '').trim().toUpperCase();
  const action = String(payload && payload.action || '');
  if (!/^K-\d{4}-\d{4}$/.test(id) || !['approve', 'reject'].includes(action)) {
    return { ok: false, error: 'ID atau aksi tidak valid.' };
  }
  if (id === sess.idAnggota) return { ok: false, error: 'Permintaan sendiri harus ditinjau pengurus lain.' };
  return withLock_(function () {
    const ss = getSS_();
    const antrean = ss.getSheetByName(TAB_ANTREAN_PENGURUS);
    const pending = dataAntreanPengurus_(antrean)
      .map(function (values, index) { return { values: values, row: index + 2 }; })
      .filter(function (item) {
        return item.values[1] === id && item.values[4] === 'MENUNGGU_REVIEW';
      });
    if (pending.length !== 1) return { ok: false, error: 'Permintaan sudah diproses atau tidak unik.' };
    const request = pending[0];
    const jabatan = request.values[3];
    let link = '';
    if (action === 'approve') {
      const member = findAnggota_(id);
      if (!member || String(member.data[10]).trim().toUpperCase() !== 'AKTIF' ||
          JABATAN_PENGURUS.indexOf(jabatan) < 0) {
        return { ok: false, error: 'Anggota aktif atau jabatan valid tidak ditemukan.' };
      }
      const base = String(getConfigValue_('frontendUrl') || '').trim().replace(/\/+$/, '');
      if (!/^https:\/\/[a-z0-9.-]+(?::[0-9]+)?$/i.test(base)) return { ok: false, error: 'Isi frontendUrl di Config.' };
      link = base + '/login?tujuan=pengurus';
      const tab = ss.getSheetByName('Pengurus');
      if (!tab) return { ok: false, error: 'Tab Pengurus tidak ditemukan.' };
      const idColumn = kolomPengurus_(tab, 'id anggota');
      const jobColumn = kolomPengurus_(tab, 'jabatan');
      const linkColumn = kolomPengurus_(tab, 'link pwa');
      if (jobColumn !== idColumn + 1) return { ok: false, error: 'Kolom Jabatan harus setelah ID Anggota.' };
      const last = Math.max(1, tab.getLastRow());
      const rows = last > 1 ? tab.getRange(2, idColumn, last - 1, 2).getDisplayValues() : [];
      const matching = rows.filter(function (row) { return String(row[0]).trim().toUpperCase() === id; });
      if (matching.length && (matching.length !== 1 || matching[0][1] !== jabatan)) {
        return { ok: false, error: 'ID sudah tercatat di Pengurus dengan data berbeda.' };
      }
      if (!matching.length) {
        const empty = rows.findIndex(function (row) { return !row[0] && !row[1]; });
        const index = empty < 0 ? last + 1 : empty + 2;
        if (index > tab.getMaxRows()) tab.insertRowAfter(tab.getMaxRows());
        tab.getRange(index, linkColumn).setRichTextValue(
          SpreadsheetApp.newRichTextValue().setText('Masuk · ' + id).setLinkUrl(link).build()
        );
        if (hasNumberColumn_(tab)) tab.getRange(index, 1).setValue(index - 1);
        tab.getRange(index, idColumn, 1, 2).setValues([[id, jabatan]]);
      }
    }
    const status = action === 'approve' ? 'DISETUJUI' : 'DITOLAK';
    // Status dan Ditinjau Oleh ada di kolom logis 5 & 6 setelah Nama disisipkan;
    // sheet lama 5-kolom tetap ditulis ke kolom 4 & 5.
    const statusCol = antrean.getLastColumn() >= 6 ? 5 : 4;
    antrean.getRange(request.row, statusCol, 1, 2).setValues([[status, sess.idAnggota]]);
    return { ok: true, data: { status: status, link: link } };
  });
}
