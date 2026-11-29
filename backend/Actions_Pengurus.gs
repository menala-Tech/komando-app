const TAB_ANTREAN_PENGURUS = 'Antrean_Pengurus';
const JABATAN_PENGURUS = [
  'Ketua Umum', 'Wakil Ketua', 'Sekretaris', 'Bendahara', 'Koordinator R2',
  'Koordinator R4', 'Pengurus', 'Kasatgas', 'Wakasatgas', 'Satgas'
];

function dataAntreanPengurus_(tab) {
  const count = tab ? tab.getLastRow() - 1 : 0;
  return count > 0 ? tab.getRange(2, 1, count, 5).getValues() : [];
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
    if (getJabatanPengurus_(id) || dataAntreanPengurus_(tab).some(row =>
      row[1] === id && row[3] === 'MENUNGGU_REVIEW')) {
      return { ok: false, error: 'ID ini sudah tercatat sebagai Pengurus atau sedang menunggu review.' };
    }
    if (!tab) {
      tab = ss.insertSheet(TAB_ANTREAN_PENGURUS);
      tab.appendRow(['Waktu', 'ID Anggota', 'Jabatan', 'Status', 'Ditinjau Oleh']);
      tab.setFrozenRows(1);
    }
    tab.appendRow([new Date(), id, jabatan, 'MENUNGGU_REVIEW', '']);
    return { ok: true };
  });
}

function listAntreanPengurus_(payload, sessionToken) {
  requireRole_(sessionToken, ['admin', 'ketua']);
  const tab = getSS_().getSheetByName(TAB_ANTREAN_PENGURUS);
  return { ok: true, data: dataAntreanPengurus_(tab)
    .filter(row => row[3] === 'MENUNGGU_REVIEW')
    .map(row => ({ idAnggota: row[1], jabatan: row[2] })) };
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
      .map((values, index) => ({ values, row: index + 2 }))
      .filter(item => item.values[1] === id && item.values[3] === 'MENUNGGU_REVIEW');
    if (pending.length !== 1) return { ok: false, error: 'Permintaan sudah diproses atau tidak unik.' };
    const request = pending[0];
    const jabatan = request.values[2];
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
      const matching = rows.filter(row => String(row[0]).trim().toUpperCase() === id);
      if (matching.length && (matching.length !== 1 || matching[0][1] !== jabatan)) {
        return { ok: false, error: 'ID sudah tercatat di Pengurus dengan data berbeda.' };
      }
      if (!matching.length) {
        const empty = rows.findIndex(row => !row[0] && !row[1]);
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
    antrean.getRange(request.row, 4, 1, 2).setValues([[status, sess.idAnggota]]);
    return { ok: true, data: { status, link } };
  });
}
