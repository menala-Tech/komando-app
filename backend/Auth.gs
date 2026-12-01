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
      const idAnggota = row[1];
      const role = row[2];
      // Guard status: kalau akun sudah NONAKTIF/KELUAR, cabut sesi
      // walau token belum kadaluarsa. Lookup findAnggota_ sekali per
      // request — cukup ringan untuk skala Komando.
      try {
        const found = findAnggota_(idAnggota);
        if (!found) return null;
        const status = String(found.data[10] || '').toUpperCase();
        if (status && status !== 'AKTIF') {
          // Hapus token supaya tidak bisa dipakai lagi tanpa login ulang.
          try { revokeSession_(sessionToken); } catch (_) {}
          return null;
        }
      } catch (_) { /* best-effort; jangan kunci akses kalau lookup gagal */ }
      return { idAnggota: idAnggota, role: role, expiry: expiry };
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
      renumberDisplayNo_('Token');
      return;
    }
  }
}

/**
 * Login action: terima idAnggota + password → return sessionToken.
 */
const ISSUED_PASSWORD_PREFIX = 'hmac-sha256:';

function matchesAccountPassword_(password, stored) {
  if (!stored) return false;
  if (!stored.startsWith(ISSUED_PASSWORD_PREFIX)) return password === stored;
  // Akun yang mungkin sudah menerima password dari GAS @28 tetap bisa masuk.
  const expected = ISSUED_PASSWORD_PREFIX + hashPassword_(password);
  if (stored.length !== expected.length) return false;
  let difference = 0;
  for (let i = 0; i < expected.length; i++) difference |= stored.charCodeAt(i) ^ expected.charCodeAt(i);
  return difference === 0;
}

function login_(payload) {
  const idAnggota = String(payload.idAnggota || '').trim().toUpperCase();
  const password = String(payload.password || '');
  if (!idAnggota || !password) return { ok: false, error: 'ID atau password kosong' };

  // Pakai findAnggota_ supaya skema "No" col A yang ditambah owner tetap aman.
  const found = findAnggota_(idAnggota);
  if (!found) return { ok: false, error: 'ID anggota tidak ditemukan' };
  let role = 'anggota';

  // data array sudah skip col A (No), jadi indeks: 0=ID, 1=Nama, ...,
  // 8=FotoSelfie_URL, 9=Password, 10=Status, 11=TglGabung, 12=FotoProfil_URL.
  const storedPw = String(found.data[9] || '');
  const status = found.data[10];

  if (status && String(status).toUpperCase() !== 'AKTIF') {
    return { ok: false, error: 'Akun ' + status + '. Hubungi admin.' };
  }

  if (!matchesAccountPassword_(password, storedPw)) {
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
