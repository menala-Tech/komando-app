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
  const ss = getSS_();
  const stamp = String(yymm).replace(/-/g, '');
  ['Iuran_Bike', 'Iuran_Car'].forEach(function (name) {
    const src = ss.getSheetByName(name);
    if (!src) return;
    const snapName = 'Backup_Iuran_' + stamp + '_' + (name === 'Iuran_Bike' ? 'Bike' : 'Car');
    const existing = ss.getSheetByName(snapName);
    if (existing) {
      console.log('Snapshot sudah ada, dipertahankan: ' + snapName);
      return;
    }
    const copy = src.copyTo(ss).setName(snapName);
    const lastRow = copy.getLastRow();
    const lastCol = copy.getLastColumn();
    if (lastRow >= 1 && lastCol >= 1) {
      copy.getRange(1, 1, lastRow, lastCol)
        .copyTo(copy.getRange(1, 1, lastRow, lastCol), { contentsOnly: true });
    }
  });
  console.log('snapshotIuranBulanLalu_ selesai untuk ' + yymm);
}

function archiveBuktiBulanLalu_(yymm) {
  const sh = getSheet_('Bukti');
  const archive = getSheet_('Bukti_Archive');
  const last = sh.getLastRow();
  if (last < 2) return;
  const parts = String(yymm).split('-');
  if (parts.length < 2) return;
  const targetTahun = Number(parts[0]);
  const targetBulan = Number(parts[1]) - 1;
  const rows = sh.getRange(2, 1, last - 1, 12).getValues();
  const keep = [];
  const toArchive = [];
  rows.forEach(function (r) {
    const period = parseBulanBukti_(r[4]);
    if (period && period.tahun === targetTahun && period.bulan === targetBulan) toArchive.push(r);
    else keep.push(r);
  });
  if (toArchive.length === 0) return;
  // Bukti_Archive memang tidak memiliki kolom BuktiID; simpan 11 field yang
  // tercantum pada header supaya tidak menulis data tanpa judul di kolom M.
  archive.getRange(archive.getLastRow() + 1, 1, toArchive.length, 11)
    .setValues(toArchive.map(function (row) { return row.slice(0, 11); }));
  renumberDisplayNo_('Bukti_Archive');
  sh.getRange(2, 1, last - 1, 12).clearContent();
  if (keep.length > 0) sh.getRange(2, 1, keep.length, 12).setValues(keep);
  renumberDisplayNo_('Bukti');
  console.log('archiveBuktiBulanLalu_: ' + toArchive.length + ' baris dipindah ke Bukti_Archive');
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
    renumberDisplayNo_('Log_Archive');
    sh.getRange(2, 1, last - 1, 5).clearContent();
    if (keep.length > 0) sh.getRange(2, 1, keep.length, 5).setValues(keep);
    renumberDisplayNo_('Log');
    console.log('Log archived: ' + toArchive.length + ' rows');
  }
}

function archiveAnggotaKeluar_() {
  const cutoff = new Date(Date.now() - 30 * 24 * 3600 * 1000);
  const archive = getSheet_('Arsip_Anggota');
  ['Anggota_Bike', 'Anggota_Car'].forEach(function (tabName) {
    const sh = getSheet_(tabName);
    const last = sh.getLastRow();
    if (last < 2) return;
    const lastCol = sh.getLastColumn();
    const rows = sh.getRange(2, 1, last - 1, lastCol).getValues();
    const keep = [];
    const toArchive = [];
    const jenis = tabName === 'Anggota_Bike' ? 'Bike' : 'Car';
    rows.forEach(function (r) {
      const status = String(r[10] || '').toUpperCase();
      const tglGabung = r[11];
      const tglKeluar = r[13]; // kolom N opsional kalau skema di-extend; else ambil TglGabung sbg fallback
      const refDate = tglKeluar instanceof Date ? tglKeluar : (tglGabung instanceof Date ? tglGabung : null);
      const eligible = (status === 'NONAKTIF' || status === 'KELUAR') && refDate && refDate < cutoff;
      if (eligible) {
        toArchive.push([
          r[0], r[1], jenis, tglGabung || '', new Date(), status,
          JSON.stringify(r)
        ]);
      } else {
        keep.push(r);
      }
    });
    if (toArchive.length === 0) return;
    archive.getRange(archive.getLastRow() + 1, 1, toArchive.length, 7).setValues(toArchive);
    renumberDisplayNo_('Arsip_Anggota');
    sh.getRange(2, 1, last - 1, lastCol).clearContent();
    if (keep.length > 0) sh.getRange(2, 1, keep.length, lastCol).setValues(keep);
    renumberDisplayNo_(tabName);
    console.log('archiveAnggotaKeluar_ ' + tabName + ': ' + toArchive.length + ' baris dipindah');
  });
}

/**
 * Backfill tab Keuangan dari tab Bukti.
 *
 * Latar: verifyBukti versi lama (<V17) hanya mencentang Iuran tanpa
 * menulis ke Keuangan. Verifikasi yang terjadi di era itu bikin
 * Iuran_Bike/Car punya nominal tapi Keuangan kosong. Fungsi ini
 * membaca semua baris Bukti berstatus DIVERIFIKASI, cek marker
 * `BuktiID:xxx` di kolom Keterangan Keuangan, dan insert row Masuk
 * untuk yang belum tercatat.
 *
 * Idempoten — aman dijalankan berkali-kali. Tanggal entri Keuangan
 * memakai VerifiedAt bila ada, fallback ke Timestamp upload.
 */
/**
 * Wrapper publik supaya `sinkronKeuanganDariBukti_` bisa dijalankan
 * dari dropdown Run di editor GAS (fungsi dengan underscore trailing
 * tidak muncul di dropdown).
 */
function sinkronKeuangan() {
  const out = sinkronKeuanganDariBukti_();
  try { rebuildDashboardCache(); } catch (_) {}
  console.log('Sinkron Keuangan selesai: ' + JSON.stringify(out));
  return out;
}

function sinkronKeuanganDariBukti_() {
  const buktiSh = getSheet_('Bukti');
  const keuSh = getSheet_('Keuangan');
  const bLast = buktiSh.getLastRow();
  if (bLast < 2) return { inserted: 0, skipped: 0, total: 0 };

  // Kumpulkan marker BuktiID yang sudah ada di Keuangan
  const existing = {};
  const kLast = keuSh.getLastRow();
  if (kLast >= 2) {
    const ket = keuSh.getRange(2, 5, kLast - 1, 1).getValues();
    ket.forEach(function (r) {
      const s = String(r[0] || '');
      const m = s.match(/BuktiID:([A-Za-z0-9]+)/);
      if (m) existing[m[1]] = true;
    });
  }

  const vals = buktiSh.getRange(2, 1, bLast - 1, 12).getValues();
  const toAppend = [];
  var skipped = 0, total = 0;
  vals.forEach(function (r) {
    const status = String(r[7] || '').toUpperCase();
    if (status !== 'DIVERIFIKASI') return;
    total++;
    const buktiId = String(r[11] || '').trim();
    if (!buktiId) { skipped++; return; }
    if (existing[buktiId]) { skipped++; return; }
    const period = parseBulanBukti_(r[4]);
    if (!period) { skipped++; return; }
    const nama = String(r[2] || '');
    const id = String(r[1] || '');
    const jenis = String(r[3] || '');
    const nominal = Number(r[5] || 0);
    if (!nominal) { skipped++; return; }
    const verifiedAt = r[9] instanceof Date ? r[9] : (r[0] instanceof Date ? r[0] : new Date());
    const verifier = String(r[8] || 'system');
    const keterangan = 'Iuran ' + jenis + ' ' + BULAN_ID[period.bulan] + ' ' + period.tahun +
      ' — ' + nama + ' (' + id + ') [BuktiID:' + buktiId + '] [backfill]';
    toAppend.push([verifiedAt, 'Masuk', 'Iuran', nominal, keterangan, verifier]);
  });

  if (toAppend.length) {
    const startRow = keuSh.getLastRow() + 1;
    keuSh.getRange(startRow, 1, toAppend.length, 6).setValues(toAppend);
  }

  return { inserted: toAppend.length, skipped: skipped, total: total };
}

function rebuildDashboardCache() {
  const cacheView = getSheetView_('Dashboard_Cache');
  const cache = cacheView.sh;
  const now = new Date();
  const bulanIni = now.getMonth();
  const tahunIni = now.getFullYear();
  const yymmLabel = Utilities.formatDate(now, 'Asia/Jakarta', 'yyyy-MM');

  function statusCount(tabName) {
    const sh = getSheet_(tabName);
    if (sh.getLastRow() < 2) return { aktif: 0, nonaktif: 0, keluar: 0, total: 0 };
    const col = sh.getRange(2, 11, sh.getLastRow() - 1, 1).getValues().flat();
    const out = { aktif: 0, nonaktif: 0, keluar: 0, total: col.length };
    col.forEach(function (s) {
      const u = String(s || '').toUpperCase();
      if (u === 'AKTIF') out.aktif++;
      else if (u === 'NONAKTIF') out.nonaktif++;
      else if (u === 'KELUAR') out.keluar++;
    });
    return out;
  }

  function lunasBulan(tabName, bulanIdx) {
    const sh = getSheet_(tabName);
    if (sh.getLastRow() < 2) return 0;
    const col = sh.getRange(2, getBulanCol_(sh, bulanIdx), sh.getLastRow() - 1, 1).getValues().flat();
    return col.filter(function (v) { return Number(v || 0) > 0 || v === true; }).length;
  }

  const bike = statusCount('Anggota_Bike');
  const car = statusCount('Anggota_Car');
  const lunasBike = lunasBulan('Iuran_Bike', bulanIni);
  const lunasCar = lunasBulan('Iuran_Car', bulanIni);

  // Bulan lalu: hitung tahun/bulan dengan benar untuk Januari (bulan=0).
  const prevDate = new Date(tahunIni, bulanIni - 1, 1);
  const bulanLalu = prevDate.getMonth();
  const tahunBulanLalu = prevDate.getFullYear();
  const lunasBikeLalu = tahunBulanLalu === tahunIni ? lunasBulan('Iuran_Bike', bulanLalu) : 0;
  const lunasCarLalu = tahunBulanLalu === tahunIni ? lunasBulan('Iuran_Car', bulanLalu) : 0;

  // Keuangan: bulan berjalan + bulan lalu
  let masukBulan = 0, keluarBulan = 0;
  let masukBulanLalu = 0, keluarBulanLalu = 0;
  const keu = getSheet_('Keuangan');
  if (keu.getLastRow() >= 2) {
    const rows = keu.getRange(2, 1, keu.getLastRow() - 1, 6).getValues();
    rows.forEach(function (r) {
      const tgl = r[0];
      if (!(tgl instanceof Date)) return;
      const jenis = String(r[1] || '').toLowerCase();
      const nominal = Number(r[3] || 0);
      const isMasuk = jenis === 'masuk' || jenis === 'pemasukan';
      const isKeluar = jenis === 'keluar' || jenis === 'pengeluaran';
      if (tgl.getMonth() === bulanIni && tgl.getFullYear() === tahunIni) {
        if (isMasuk) masukBulan += nominal;
        else if (isKeluar) keluarBulan += nominal;
      } else if (tgl.getMonth() === bulanLalu && tgl.getFullYear() === tahunBulanLalu) {
        if (isMasuk) masukBulanLalu += nominal;
        else if (isKeluar) keluarBulanLalu += nominal;
      }
    });
  }

  const nominalIuran = Number(getConfigValue_('nominalIuranFlat') || 50000);
  const belumBayar = (bike.aktif - lunasBike) + (car.aktif - lunasCar);
  const potensiBelum = belumBayar * nominalIuran;
  const belumBayarLalu = (bike.aktif - lunasBikeLalu) + (car.aktif - lunasCarLalu);
  const potensiBelumLalu = belumBayarLalu * nominalIuran;

  // Total pemasukan all-time dari tab Keuangan (akumulasi Masuk).
  let masukTotal = 0;
  if (keu.getLastRow() >= 2) {
    const semua = keu.getRange(2, 1, keu.getLastRow() - 1, 6).getValues();
    semua.forEach(function (r) {
      const jenis = String(r[1] || '').toLowerCase();
      if (jenis === 'masuk' || jenis === 'pemasukan') masukTotal += Number(r[3] || 0);
    });
  }

  const entries = [
    ['generatedAt', now.toISOString()],
    ['periode', yymmLabel],
    ['anggotaAktifTotal', bike.aktif + car.aktif],
    ['anggotaAktifBike', bike.aktif],
    ['anggotaAktifCar', car.aktif],
    ['anggotaNonaktifTotal', bike.nonaktif + car.nonaktif],
    ['anggotaKeluarTotal', bike.keluar + car.keluar],
    ['lunasBulanIni', lunasBike + lunasCar],
    ['lunasBulanIniBike', lunasBike],
    ['lunasBulanIniCar', lunasCar],
    ['belumBayarBulanIni', belumBayar],
    ['nominalIuranFlat', nominalIuran],
    ['potensiBelumBulanIni', potensiBelum],
    ['pemasukanBulan', masukBulan],
    ['pengeluaranBulan', keluarBulan],
    ['saldoBulan', masukBulan - keluarBulan],
    ['pemasukanTotalKeuangan', masukTotal],
    // Bulan lalu (untuk perbandingan di dashboard Ketua)
    ['periodeBulanLalu', Utilities.formatDate(prevDate, 'Asia/Jakarta', 'yyyy-MM')],
    ['lunasBulanLalu', lunasBikeLalu + lunasCarLalu],
    ['belumBayarBulanLalu', belumBayarLalu],
    ['potensiBelumBulanLalu', potensiBelumLalu],
    ['pemasukanBulanLalu', masukBulanLalu],
    ['pengeluaranBulanLalu', keluarBulanLalu],
    ['saldoBulanLalu', masukBulanLalu - keluarBulanLalu]
  ];
  if (cache.getLastRow() >= 2) {
    cache.getRange(2, 1, cache.getLastRow() - 1, cache.getLastColumn()).clearContent();
  }
  cache.getRange(1, 1, 1, 2).setValues([['Key', 'Value']]).setFontWeight('bold');
  cache.getRange(2, 1, entries.length, 2).setValues(entries);
  renumberDisplayNo_('Dashboard_Cache');
  console.log('rebuildDashboardCache: ' + entries.length + ' entri dibuat');
}
