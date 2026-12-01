/**
 * KOMANDO GAS Backend — Web App entry point.
 *
 * Semua request dari PWA (frontend) masuk via doPost.
 * Request body: { action: string, payload: object, sessionToken?: string }
 * Response: JSON { ok: boolean, data?: any, error?: string }
 *
 * Testing: buka Web App URL di browser → doGet menampilkan health check.
 */

const ACTION_ROUTES = {
  // Auth & Anggota
  'health': health_,
  'mintaAkses': mintaAkses_,
  'cekTokenDaftar': cekTokenDaftar_,
  'daftar': daftar_,
  'login': login_,
  'getProfil': getProfil_,
  'uploadBukti': uploadBukti_,
  'cekStatusIuran': cekStatusIuran_,
  'uploadFotoProfil': uploadFotoProfil_,
  'getFotoProfil': getFotoProfil_,
  'hapusFotoProfil': hapusFotoProfil_,
  'gantiPassword': gantiPassword_,
  'pengunduranDiri': pengunduranDiri_,
  'getRiwayatBayar': getRiwayatBayar_,
  'getConfig': getConfig_,
  'flushConfigCache': flushConfigCache_,
  'getPeraturan': getPeraturan_,
  'getAcaraAktif': getAcaraAktif_,
  'mintaPengurus': mintaPengurus_,
  'listAntreanPengurus': listAntreanPengurus_,
  'reviewPengurus': reviewPengurus_,

  // Admin
  'listAntrean': listAntrean_,
  'konfirmasiAntrean': konfirmasiAntrean_,
  'listBuktiPending': listBuktiPending_,
  'verifyBukti': verifyBukti_,
  'nonaktifkanAnggota': nonaktifkanAnggota_,
  'getListBelumBayar': getListBelumBayar_,
  'inputKeuangan': inputKeuangan_,
  'getRiwayatAdmin': getRiwayatAdmin_,
  'listAnggota': listAnggota_,
  'listPengurus': listPengurus_,

  // Ketua
  'getDashboard': getDashboard_,
  'listAnggotaRajin': listAnggotaRajin_,
  'reviewCalon': reviewCalon_,
  'uploadAcara': uploadAcara_,
  'getRiwayatKetua': getRiwayatKetua_,
  'updatePeraturan': updatePeraturan_,

  // Maintenance (admin/ketua trigger manual)
  'triggerRebuildDashboardCache': triggerRebuildDashboardCache_,
  'migrasiPasswordKePlaintext': migrasiPasswordKePlaintextAction_,
  'kunciSpreadsheet': kunciSpreadsheetAction_,
  'migrasiIuran': migrasiIuranAction_,
  'sinkronKeuangan': sinkronKeuanganAction_
};

function sinkronKeuanganAction_(payload, sessionToken) {
  const sess = requireRole_(sessionToken, ['admin', 'ketua']);
  const out = sinkronKeuanganDariBukti_();
  logAudit_(sess.idAnggota, 'SINKRON_KEUANGAN', 'manual', out);
  // Setelah sinkron, rebuild cache supaya dashboard langsung update.
  try { rebuildDashboardCache(); } catch (_) {}
  return { ok: true, data: out };
}

function migrasiIuranAction_(payload, sessionToken) {
  const sess = requireRole_(sessionToken, ['admin', 'ketua']);
  const out = migrasiIuranKeNominalCore_();
  logAudit_(sess.idAnggota, 'MIGRASI_IURAN_NOMINAL', 'manual', out);
  return { ok: true, data: out };
}

function triggerRebuildDashboardCache_(payload, sessionToken) {
  const sess = requireRole_(sessionToken, ['admin', 'ketua']);
  const start = Date.now();
  rebuildDashboardCache();
  logAudit_(sess.idAnggota, 'REBUILD_DASHBOARD_CACHE', 'manual', { ms: Date.now() - start });
  return { ok: true, data: { message: 'Dashboard cache rebuilt', ms: Date.now() - start } };
}

function migrasiPasswordKePlaintextAction_(payload, sessionToken) {
  const sess = requireRole_(sessionToken, ['admin', 'ketua']);
  const out = migrasiPasswordKePlaintext_();
  logAudit_(sess.idAnggota, 'MIGRASI_PASSWORD_PLAINTEXT', 'manual', out);
  return { ok: true, data: out };
}

function kunciSpreadsheetAction_(payload, sessionToken) {
  const sess = requireRole_(sessionToken, ['admin', 'ketua']);
  const out = kunciSpreadsheet_();
  logAudit_(sess.idAnggota, 'KUNCI_SPREADSHEET', out.id, out);
  return { ok: true, data: out };
}

const _BUILD_SIG = 'MYBUILD-01DES-V23-NONAKTIF-CABUT-SESI';

function doPost(e) {
  try {
    const body = JSON.parse(e.postData.contents);
    const action = body.action;
    const handler = ACTION_ROUTES[action];

    if (!handler) {
      return jsonOut_({ ok: false, error: 'UNKNOWN_ACTION: ' + action });
    }

    const result = handler(body.payload || {}, body.sessionToken || null);
    return jsonOut_(result);
  } catch (err) {
    logError_('doPost', err);
    return jsonOut_({ ok: false, error: String(err) });
  }
}

function doGet(e) {
  // Health check / placeholder page
  const html = '<h2>KOMANDO GAS Backend</h2>' +
               '<p>Status: <b>live</b></p>' +
               '<p>Timestamp: ' + new Date().toISOString() + '</p>' +
               '<p>Gunakan POST request untuk memanggil action.</p>';
  return HtmlService.createHtmlOutput(html);
}

function jsonOut_(obj) {
  return ContentService
    .createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}

function health_() {
  return {
    ok: true,
    data: {
      service: 'KOMANDO_GAS_BACKEND',
      version: '1.0.0',
      build: _BUILD_SIG,
      timestamp: new Date().toISOString()
    }
  };
}
