/**
 * Auth — session token management.
 * Session disimpan di tab `Token` (kolom: token, idAnggota, role, expiry, createdAt).
 * TTL 7 hari. Dibaca via verifySession_ di setiap action yang butuh login.
 */

const SESSION_TTL_DAYS = 7;

function createSession_(idAnggota, role) {
  const token = randomToken_(40);
  const expiry = new Date(Date.now() + SESSION_TTL_DAYS * 24 * 3600 * 1000);
  withLock_(() => {
    const sh = getSheet_('Token');
    sh.appendRow([token, idAnggota, role, expiry, new Date()]);
  });
  return { token, expiry: expiry.toISOString() };
}

function verifySession_(sessionToken) {
  if (!sessionToken) return null;
  const sh = getSheet_('Token');
  const last = sh.getLastRow();
  if (last < 2) return null;
  const data = sh.getRange(2, 1, last - 1, 5).getValues();
  for (const row of data) {
    if (row[0] === sessionToken) {
      const expiry = new Date(row[3]);
      if (expiry < new Date()) return null;
      return { idAnggota: row[1], role: row[2], expiry };
    }
  }
  return null;
}

function requireRole_(sessionToken, allowedRoles) {
  const sess = verifySession_(sessionToken);
  if (!sess) throw new Error('UNAUTHORIZED: session tidak valid atau kadaluarsa');
  if (allowedRoles && allowedRoles.indexOf(sess.role) === -1) {
    throw new Error('FORBIDDEN: role ' + sess.role + ' tidak diizinkan');
  }
  return sess;
}

function revokeSession_(sessionToken) {
  const sh = getSheet_('Token');
  const last = sh.getLastRow();
  if (last < 2) return;
  const data = sh.getRange(2, 1, last - 1, 1).getValues();
  for (let i = 0; i < data.length; i++) {
    if (data[i][0] === sessionToken) {
      sh.deleteRow(i + 2);
      return;
    }
  }
}

/**
 * Login action: terima idAnggota + password → return sessionToken.
 */
function login_(payload) {
  const idAnggota = String(payload.idAnggota || '').trim().toUpperCase();
  const password = String(payload.password || '');
  if (!idAnggota || !password) return { ok: false, error: 'ID atau password kosong' };

  // Cari di Anggota_Bike dulu, lalu Anggota_Car
  const tabs = ['Anggota_Bike', 'Anggota_Car'];
  let found = null;
  let role = null;

  for (const tabName of tabs) {
    const sh = getSheet_(tabName);
    const last = sh.getLastRow();
    if (last < 2) continue;
    const idCol = 1; // kolom A = ID
    const ids = sh.getRange(2, idCol, last - 1, 1).getValues().flat();
    const rowIdx = ids.findIndex(x => String(x).toUpperCase() === idAnggota);
    if (rowIdx >= 0) {
      const rowData = sh.getRange(rowIdx + 2, 1, 1, sh.getLastColumn()).getValues()[0];
      found = { tabName, row: rowIdx + 2, data: rowData };
      role = 'anggota';
      break;
    }
  }

  if (!found) return { ok: false, error: 'ID anggota tidak ditemukan' };

  // Cek status (kolom tertentu; disesuaikan saat implementasi penuh)
  // Asumsi: PasswordHash di kolom J (index 9), Status di kolom K (index 10)
  const passwordHashCol = 9;
  const statusCol = 10;
  const storedHash = found.data[passwordHashCol];
  const status = found.data[statusCol];

  if (status && String(status).toUpperCase() !== 'AKTIF') {
    return { ok: false, error: 'Akun ' + status + '. Hubungi admin.' };
  }

  if (hashPassword_(password) !== storedHash) {
    logAudit_(idAnggota, 'LOGIN_FAILED', 'wrong_password', null);
    return { ok: false, error: 'Password salah' };
  }

  // Cek apakah admin/ketua (dari tab Config atau whitelist)
  const cfg = getConfigAll_();
  const adminIds = String(cfg.whitelistAdmin || '').split(',').map(s => s.trim()).filter(Boolean);
  const ketuaIds = String(cfg.whitelistKetua || '').split(',').map(s => s.trim()).filter(Boolean);
  if (ketuaIds.indexOf(idAnggota) >= 0) role = 'ketua';
  else if (adminIds.indexOf(idAnggota) >= 0) role = 'admin';

  const session = createSession_(idAnggota, role);
  logAudit_(idAnggota, 'LOGIN_OK', role, null);

  return {
    ok: true,
    data: {
      sessionToken: session.token,
      expiry: session.expiry,
      idAnggota,
      role,
      jenis: found.tabName === 'Anggota_Bike' ? 'Bike' : 'Car'
    }
  };
}
