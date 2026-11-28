/**
 * Backup & Purge — dijalankan otomatis tanggal 1 pukul 02:00 WIB via trigger.
 * Pola mirip D:\MENALA\CODEX\Workspace\CLAUDE.md Bagian 13 (backup bulanan 4 file).
 *
 * Prinsip mutlak:
 * - Tab proteksi (Config, Peraturan, Anggota status AKTIF, Keuangan, Token) TIDAK DISENTUH
 * - Cutoff: hanya baris dengan tanggal < firstOfMonth yang boleh dipurge
 * - Fail-safe: upload Drive HARUS sukses sebelum purge/arsip
 * - Idempoten: marker PropertiesService cegah double-run
 */

function backupAndPurgeBulanan() {
  const now = new Date();
  const yymm = Utilities.formatDate(now, 'Asia/Jakarta', 'yyyy-MM');
  const prevDate = new Date(now.getFullYear(), now.getMonth() - 1, 1);
  const prevYYMM = Utilities.formatDate(prevDate, 'Asia/Jakarta', 'yyyy-MM');

  const markerKey = 'backup_done_' + yymm;
  const props = PropertiesService.getScriptProperties();
  if (props.getProperty(markerKey)) {
    console.log('Backup bulan ' + yymm + ' sudah dijalankan. Skip.');
    return;
  }

  try {
    // 1. Snapshot tab Iuran bulan lalu → Drive XLSX + tab Backup_Iuran_YYMM
    snapshotIuranBulanLalu_(prevYYMM);

    // 2. ZIP semua bukti bulan lalu → upload Drive, lalu pindahkan baris ke Bukti_Archive
    archiveBuktiBulanLalu_(prevYYMM);

    // 3. Log >90 hari pindah ke Log_Archive
    archiveLogLama_();

    // 4. Anggota status NONAKTIF/KELUAR >30 hari pindah ke Arsip_Anggota
    archiveAnggotaKeluar_();

    // 5. Rebuild Dashboard_Cache untuk bulan baru
    rebuildDashboardCache();

    props.setProperty(markerKey, new Date().toISOString());
    logAudit_('system', 'BACKUP_PURGE_OK', yymm, null);
    console.log('Backup bulan ' + yymm + ' SUKSES.');
  } catch (err) {
    logError_('backupAndPurgeBulanan', err);
    throw err; // propagate supaya trigger retry
  }
}

function snapshotIuranBulanLalu_(yymm) {
  // TODO Phase 4: copy sheet Iuran_Bike & Iuran_Car ke tab Backup_Iuran_YYMM
  //              + export XLSX ke Drive folder Backup_Iuran/YYMM/
  console.log('TODO snapshotIuranBulanLalu_', yymm);
}

function archiveBuktiBulanLalu_(yymm) {
  // TODO Phase 4
  console.log('TODO archiveBuktiBulanLalu_', yymm);
}

function archiveLogLama_() {
  const sh = getSheet_('Log');
  const archive = getSheet_('Log_Archive');
  const cutoff = new Date(Date.now() - 90 * 24 * 3600 * 1000);
  const last = sh.getLastRow();
  if (last < 2) return;
  const rows = sh.getRange(2, 1, last - 1, 5).getValues();
  const keep = [];
  const toArchive = [];
  for (const r of rows) {
    if (r[0] instanceof Date && r[0] < cutoff) toArchive.push(r);
    else keep.push(r);
  }
  if (toArchive.length > 0) {
    archive.getRange(archive.getLastRow() + 1, 1, toArchive.length, 5).setValues(toArchive);
    sh.getRange(2, 1, last - 1, 5).clearContent();
    if (keep.length > 0) sh.getRange(2, 1, keep.length, 5).setValues(keep);
    console.log('Log archived: ' + toArchive.length + ' rows');
  }
}

function archiveAnggotaKeluar_() {
  // TODO Phase 4: pindah anggota status NONAKTIF/KELUAR >30 hari ke Arsip_Anggota
  console.log('TODO archiveAnggotaKeluar_');
}

function rebuildDashboardCache() {
  // TODO: hitung stat agregat dan isi tab Dashboard_Cache
  console.log('TODO rebuildDashboardCache');
}
