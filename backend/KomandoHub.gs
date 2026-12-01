/** Menu spreadsheet. Akses aplikasi tetap ditentukan oleh login GAS. */
function onOpen(e) {
  if (!e || !e.source || e.source.getId() !== SPREADSHEET_ID) return;
  SpreadsheetApp.getUi().createMenu('KOMANDO HUB')
    .addItem('Buat ulang Link PWA Pengurus', 'buatLinkPwaPengurus')
    .addItem('Buat password Pengurus terpilih', 'buatPasswordPengurusTerpilih')
    .addItem('Salin bookmarklet WhatsApp Web', 'bukaPanduanBookmarkletKomando')
    .addToUi();
}

function buatPasswordPengurusTerpilih() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const tab = ss && ss.getActiveSheet();
  const row = tab && tab.getActiveCell().getRow();
  if (!ss || ss.getId() !== SPREADSHEET_ID || !tab || tab.getName() !== 'Pengurus' || row < 2) {
    throw new Error('Pilih satu baris data di tab Pengurus.');
  }
  const file = DriveApp.getFileById(ss.getId());
  const owner = file.getOwner();
  const actor = Session.getActiveUser().getEmail();
  if (!owner || !actor || actor.toLowerCase() !== owner.getEmail().toLowerCase()) {
    throw new Error('Hanya pemilik KOMANDO_MASTER yang bisa membuat password.');
  }
  if (file.getSharingAccess() !== DriveApp.Access.PRIVATE) {
    throw new Error('Pembuatan password memerlukan akses Drive Terbatas.');
  }
  const idColumn = kolomPengurus_(tab, 'id anggota');
  const selectedId = () => String(tab.getRange(row, idColumn).getDisplayValue()).trim().toUpperCase();
  const id = selectedId();
  if (!id || !getJabatanPengurus_(id)) throw new Error('ID atau jabatan Pengurus belum valid.');
  const ui = SpreadsheetApp.getUi();
  if (ui.alert('Ganti password ' + id + '?', 'Password lama dan seluruh sesi akun akan dinonaktifkan.',
      ui.ButtonSet.YES_NO) !== ui.Button.YES) return;
  const password = withLock_(function () {
    if (selectedId() !== id || !getJabatanPengurus_(id)) {
      throw new Error('Baris Pengurus berubah. Pilih kembali barisnya.');
    }
    const member = findAnggota_(id);
    if (!member || String(member.data[10]).trim().toUpperCase() !== 'AKTIF') {
      throw new Error('Daftarkan ID sebagai anggota aktif R2 atau R4 terlebih dahulu.');
    }
    const temporary = 'Kmd-' + randomToken_(24);
    const sessions = getSheet_('Token');
    const last = sessions.getLastRow();
    if (last > 1) {
      const ids = sessions.getRange(2, 2, last - 1, 1).getDisplayValues();
      for (let i = ids.length - 1; i >= 0; i--) {
        if (String(ids[i][0]).trim().toUpperCase() === id) sessions.deleteRow(i + 2);
      }
      renumberDisplayNo_('Token');
    }
    simpanPasswordAkun_(id, member, temporary, true);
    return temporary;
  });
  ui.alert('Password baru untuk ' + id, password + '\n\nSampaikan secara pribadi. Password hanya tampil sekali.',
    ui.ButtonSet.OK);
}

// Jalankan di dalam Script Lock. Login tetap membaca password dari tab Anggota.
function simpanPasswordAkun_(id, member, password, perluPengurus) {
  const tab = getSS_().getSheetByName('Pengurus');
  const wantedId = String(id).trim().toUpperCase();
  const rows = [];
  if (tab && tab.getLastRow() > 1) {
    const idColumn = kolomPengurus_(tab, 'id anggota');
    const values = tab.getRange(2, idColumn, tab.getLastRow() - 1, 1).getDisplayValues();
    values.forEach((value, index) => {
      if (String(value[0]).trim().toUpperCase() === wantedId) rows.push(index + 2);
    });
  }
  if (rows.length > 1 || (perluPengurus && rows.length !== 1)) {
    throw new Error('ID harus tercatat tepat satu kali di tab Pengurus.');
  }
  let pengurusCell = null;
  if (rows.length === 1) {
    if (DriveApp.getFileById(SPREADSHEET_ID).getSharingAccess() !== DriveApp.Access.PRIVATE) {
      throw new Error('Atur akses KOMANDO_MASTER ke Terbatas untuk mengganti password pengurus.');
    }
    pengurusCell = tab.getRange(rows[0], kolomPengurus_(tab, 'password'));
  }
  const memberCell = getSheet_(member.tabName).getRange(member.row, 10);
  const textValue = (value) => SpreadsheetApp.newRichTextValue().setText(String(value)).build();
  memberCell.setRichTextValue(textValue(password));
  if (!pengurusCell) return;
  try {
    pengurusCell.setRichTextValue(textValue(password));
  } catch (err) {
    const previous = String(member.data[9] || '');
    if (previous) memberCell.setRichTextValue(textValue(previous));
    else memberCell.clearContent();
    throw err;
  }
}

function buatLinkPwaPengurus() {
  const ui = SpreadsheetApp.getUi();
  const spreadsheet = SpreadsheetApp.getActiveSpreadsheet();
  if (!spreadsheet || spreadsheet.getId() !== SPREADSHEET_ID) {
    throw new Error('Buka KOMANDO_MASTER untuk menjalankan menu ini.');
  }
  const tab = spreadsheet.getSheetByName('Pengurus');
  if (!tab) throw new Error('Tab Pengurus tidak ditemukan.');
  const base = String(getConfigValue_('frontendUrl') || '').trim().replace(/\/+$/, '');
  if (!/^https:\/\/[a-z0-9.-]+(?::[0-9]+)?$/i.test(base)) {
    throw new Error('Isi frontendUrl di Config dengan alamat HTTPS PWA.');
  }
  const id = kolomPengurus_(tab, 'id anggota');
  const jabatan = kolomPengurus_(tab, 'jabatan');
  const link = kolomPengurus_(tab, 'link pwa');
  const count = tab.getMaxRows() - 1;
  if (count < 1) throw new Error('Tab Pengurus perlu baris data.');
  const formula = '=IF(OR(RC' + id + '="",RC' + jabatan +
    '=""),"",HYPERLINK("' + base + '/login?tujuan=pengurus","Masuk · "&RC' + id + '))';
  tab.getRange(2, link, count, 1).setFormulasR1C1(
    Array.from({ length: count }, () => [formula])
  );
  ui.alert('Link PWA Pengurus diperbarui.');
}

function kolomPengurus_(tab, label) {
  const headers = tab.getRange(1, 1, 1, tab.getLastColumn()).getDisplayValues()[0];
  const matches = headers.reduce((found, header, index) =>
    String(header).trim().toLowerCase() === label ? found.concat(index + 1) : found, []);
  if (matches.length !== 1) throw new Error('Header Pengurus harus unik: ' + label);
  return matches[0];
}

function bukaPanduanBookmarkletKomando() {
  const proxyUrl = String(getConfigValue_('frontendUrl') || 'https://komando-batam.vercel.app').replace(/\/+$/, '') + '/api/gas';
  const fn = komandoWhatsAppBookmarklet_.toString()
    .replace('__KOMANDO_PROXY_URL__', proxyUrl)
    .replace(/\r?\n\s*/g, ' ');
  const source = 'javascript:(' + fn + ')()';
  const escaped = source.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const html = HtmlService.createHtmlOutput(
    '<p>Buat bookmark baru bernama <b>KOMANDO Hub</b>. Tempel kode ini ke kolom URL bookmark.</p>' +
    '<textarea readonly rows="6" style="width:97%" onclick="this.select()">' + escaped + '</textarea>' +
    '<p>Jalankan dari <b>web.whatsapp.com</b>. Pertama kali: login dengan ID &amp; password akun KOMANDO (admin/ketua). Token 7 hari disimpan di perangkat ini.</p>'
  ).setWidth(560).setHeight(300);
  SpreadsheetApp.getUi().showModalDialog(html, 'KOMANDO Hub · WhatsApp Web');
}

function komandoWhatsAppBookmarklet_() {
  if (location.origin !== 'https://web.whatsapp.com') {
    window.open('https://web.whatsapp.com/', '_blank', 'noopener,noreferrer');
    return;
  }
  var existing = document.getElementById('komando-hub');
  if (existing) { existing.style.display = 'block'; return; }

  var PROXY_URL = '__KOMANDO_PROXY_URL__';
  var BULAN_ID = ['Januari','Februari','Maret','April','Mei','Juni','Juli','Agustus','September','Oktober','November','Desember'];
  var state = {
    token: localStorage.getItem('komando_hub_token') || '',
    role: localStorage.getItem('komando_hub_role') || '',
    idAnggota: localStorage.getItem('komando_hub_id') || '',
    config: null,
    rows: { Bike: null, Car: null },
    selected: { Bike: {}, Car: {} },
    activeTab: 'r2',
    individuMode: 'dm'
  };

  function callApi(action, payload, token) {
    return fetch(PROXY_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: action, payload: payload || {}, sessionToken: token || null })
    }).then(function (r) { return r.json(); });
  }

  function fmtRp(n) { return 'Rp ' + Number(n || 0).toLocaleString('id-ID'); }
  function esc(s) { return String(s == null ? '' : s); }
  function substitute(tpl, map) {
    return String(tpl || '').replace(/\{(\w+)\}/g, function (_, k) {
      return map[k] != null ? String(map[k]) : '{' + k + '}';
    });
  }

  function setStyle(el, props) { Object.assign(el.style, props); }
  function makeEl(tag, props, styles) {
    var el = document.createElement(tag);
    if (props) for (var k in props) el[k] = props[k];
    if (styles) setStyle(el, styles);
    return el;
  }

  var panel = makeEl('div', { id: 'komando-hub' }, {
    position: 'fixed', top: '70px', left: '20px', zIndex: 2147483647,
    width: 'min(92vw, 420px)', background: '#ffffff', color: '#172c25',
    borderRadius: '12px', boxShadow: '0 10px 30px rgba(0,0,0,.25)',
    border: '1px solid #c9d7cf', fontFamily: 'system-ui, sans-serif',
    fontSize: '14px', overflow: 'hidden'
  });

  var header = makeEl('div', null, {
    display: 'flex', alignItems: 'center', justifyContent: 'space-between',
    padding: '10px 14px', color: '#fff', fontWeight: '600',
    background: 'linear-gradient(90deg, #d7263d 0%, #a01729 100%)'
  });
  var titleText = makeEl('span', { textContent: 'KOMANDO Hub · Draf WA' });
  var controls = makeEl('div');
  function headerBtn(label, aria) {
    return makeEl('button', { type: 'button', textContent: label, ariaLabel: aria }, {
      background: '#fff', color: '#d7263d', border: '0',
      width: '26px', height: '26px', borderRadius: '6px',
      marginLeft: '6px', cursor: 'pointer', fontSize: '16px', fontWeight: '700'
    });
  }
  var minBtn = headerBtn('−', 'Minimize');
  var closeBtn = headerBtn('×', 'Tutup');
  controls.append(minBtn, closeBtn);
  header.append(titleText, controls);

  var tabs = makeEl('div', null, {
    display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '4px',
    padding: '8px', background: '#f5f7f6'
  });
  function tab(label, key) {
    var t = makeEl('button', { type: 'button', textContent: label }, {
      padding: '8px 4px', border: '1px solid #c9d7cf', borderRadius: '8px',
      background: '#fff', cursor: 'pointer', fontSize: '12px', fontWeight: '600'
    });
    t.dataset.key = key;
    return t;
  }
  var tR2 = tab('Grup R2', 'r2');
  var tR4 = tab('Grup R4', 'r4');
  var tIndiv = tab('Individu', 'indiv');
  tabs.append(tR2, tR4, tIndiv);

  var body = makeEl('div', null, { padding: '12px', display: 'grid', gap: '10px', maxHeight: '60vh', overflowY: 'auto' });
  var status = makeEl('p', { role: 'status' }, { margin: '0', fontSize: '12px', color: '#4a5a52', minHeight: '16px' });

  var footer = makeEl('div', null, {
    display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px',
    padding: '10px', borderTop: '1px solid #e1ebe5', background: '#fafbfb'
  });
  var fMinimize = makeEl('button', { type: 'button', textContent: '− Minimize Panel' }, {
    padding: '8px', border: '1px solid #c9d7cf', borderRadius: '8px',
    background: '#fff', cursor: 'pointer', fontSize: '12px', fontWeight: '600'
  });
  var fClose = makeEl('button', { type: 'button', textContent: '× Tutup Panel' }, {
    padding: '8px', border: '1px solid #f5c6cb', borderRadius: '8px',
    background: '#fff2f2', cursor: 'pointer', fontSize: '12px', fontWeight: '600', color: '#d7263d'
  });
  footer.append(fMinimize, fClose);

  panel.append(header, tabs, body, footer);
  document.body.append(panel);

  function clearBody() { while (body.firstChild) body.removeChild(body.firstChild); }
  function setStatus(msg, bad) { status.textContent = msg || ''; status.style.color = bad ? '#d7263d' : '#4a5a52'; }
  function btnPrimary(label) {
    return makeEl('button', { type: 'button', textContent: label }, {
      padding: '10px', border: '0', borderRadius: '8px', color: '#fff',
      fontWeight: '700', cursor: 'pointer', fontSize: '13px',
      background: 'linear-gradient(90deg, #1f5cff 0%, #0d3fcc 100%)'
    });
  }
  function btnGhost(label) {
    return makeEl('button', { type: 'button', textContent: label }, {
      padding: '8px', border: '1px solid #c9d7cf', borderRadius: '8px',
      background: '#fff', cursor: 'pointer', fontSize: '12px', fontWeight: '600'
    });
  }
  function fieldInput(type, placeholder) {
    return makeEl('input', { type: type, placeholder: placeholder, autocomplete: 'off' }, {
      padding: '9px', border: '1px solid #c9d7cf', borderRadius: '8px', fontSize: '13px', width: '100%', boxSizing: 'border-box'
    });
  }

  function renderLogin(message) {
    clearBody();
    tabs.style.display = 'none';
    var lbl1 = makeEl('label', { textContent: 'ID Anggota (admin/ketua)' }, { display: 'grid', gap: '4px', fontSize: '12px' });
    var idIn = fieldInput('text', 'K-2611-0003');
    idIn.value = state.idAnggota || '';
    lbl1.appendChild(idIn);
    var lbl2 = makeEl('label', { textContent: 'Password' }, { display: 'grid', gap: '4px', fontSize: '12px' });
    var pwIn = fieldInput('password', '');
    lbl2.appendChild(pwIn);
    var btn = btnPrimary('Masuk');
    var note = makeEl('p', { textContent: 'Login sekali, berlaku 7 hari di perangkat ini.' }, { fontSize: '11px', color: '#4a5a52', margin: '0' });
    body.append(lbl1, lbl2, btn, note, status);
    if (message) setStatus(message, true);
    btn.addEventListener('click', function () {
      var id = idIn.value.trim().toUpperCase();
      var pw = pwIn.value;
      if (!id || !pw) { setStatus('ID dan password wajib diisi.', true); return; }
      setStatus('Memproses login...');
      btn.disabled = true;
      callApi('login', { idAnggota: id, password: pw }).then(function (r) {
        btn.disabled = false;
        if (!r.ok || !r.data) { setStatus(r.error || 'Login gagal.', true); return; }
        if (r.data.role !== 'admin' && r.data.role !== 'ketua') {
          setStatus('Akun ini bukan admin/ketua. Panel butuh role tsb.', true);
          return;
        }
        state.token = r.data.sessionToken;
        state.role = r.data.role;
        state.idAnggota = r.data.idAnggota;
        localStorage.setItem('komando_hub_token', state.token);
        localStorage.setItem('komando_hub_role', state.role);
        localStorage.setItem('komando_hub_id', state.idAnggota);
        setStatus('');
        bootstrap();
      }, function (e) { btn.disabled = false; setStatus('Error jaringan: ' + e, true); });
    });
  }

  function forgetToken() {
    state.token = ''; state.role = ''; state.idAnggota = '';
    localStorage.removeItem('komando_hub_token');
    localStorage.removeItem('komando_hub_role');
    localStorage.removeItem('komando_hub_id');
    renderLogin('Token dihapus. Silakan login ulang.');
  }

  function refreshList(jenis, cb) {
    setStatus('Memuat daftar ' + jenis + '...');
    callApi('getListBelumBayar', { jenis: jenis }, state.token).then(function (r) {
      if (!r.ok) {
        if (String(r.error || '').indexOf('UNAUTHORIZED') >= 0) { forgetToken(); return; }
        setStatus(r.error || 'Gagal fetch.', true);
        return;
      }
      state.rows[jenis] = (r.data && r.data.rows) || [];
      // reset pilihan yang sudah tidak ada
      var keep = {};
      state.rows[jenis].forEach(function (row) {
        if (state.selected[jenis][row.idAnggota]) keep[row.idAnggota] = true;
      });
      state.selected[jenis] = keep;
      setStatus(state.rows[jenis].length + ' anggota belum bayar bulan ' + BULAN_ID[new Date().getMonth()] + '.');
      if (cb) cb();
    });
  }

  function ensureConfig(cb) {
    if (state.config) { cb(); return; }
    callApi('getConfig', {}).then(function (r) {
      state.config = (r && r.ok && r.data) || {};
      cb();
    });
  }

  function buildTable(jenis, rows, onRowAction) {
    var wrap = makeEl('div', null, { maxHeight: '35vh', overflowY: 'auto', border: '1px solid #e1ebe5', borderRadius: '8px' });
    var tbl = makeEl('table', null, { width: '100%', borderCollapse: 'collapse', fontSize: '12px' });
    var thead = makeEl('thead');
    var trh = makeEl('tr');
    var cbAll = makeEl('input', { type: 'checkbox' });
    var thCb = makeEl('th'); thCb.appendChild(cbAll);
    ['Nama', 'WA', 'Tunggak'].forEach(function (h) {
      var th = makeEl('th', { textContent: h }, { textAlign: 'left', padding: '6px', background: '#f5f7f6', fontSize: '11px' });
      trh.appendChild(th);
    });
    setStyle(thCb, { padding: '6px', background: '#f5f7f6', width: '24px' });
    trh.insertBefore(thCb, trh.firstChild);
    if (onRowAction) {
      var thAct = makeEl('th', { textContent: 'DM' }, { padding: '6px', background: '#f5f7f6', fontSize: '11px', width: '48px' });
      trh.appendChild(thAct);
    }
    thead.appendChild(trh);
    tbl.appendChild(thead);
    var tbody = makeEl('tbody');
    var checkboxes = [];
    rows.forEach(function (row) {
      var tr = makeEl('tr');
      var tunggak = Number(row.tunggakanBulan || 1);
      var merah = tunggak >= 2;
      if (merah) tr.style.background = '#fff1f2';
      var cbTd = makeEl('td', null, { padding: '6px', borderTop: '1px solid #eef2f0' });
      var cb = makeEl('input', { type: 'checkbox' });
      cb.checked = !!state.selected[jenis][row.idAnggota];
      cb.addEventListener('change', function () {
        if (cb.checked) state.selected[jenis][row.idAnggota] = row;
        else delete state.selected[jenis][row.idAnggota];
      });
      cbTd.appendChild(cb);
      checkboxes.push(cb);
      tr.appendChild(cbTd);
      var tdNama = makeEl('td', null, { padding: '6px', borderTop: '1px solid #eef2f0', color: merah ? '#a01729' : '#172c25', fontWeight: merah ? '600' : '400' });
      tdNama.textContent = row.nama + ' (' + row.idAnggota + ')';
      tr.appendChild(tdNama);
      var tdWa = makeEl('td', { textContent: row.wa }, { padding: '6px', borderTop: '1px solid #eef2f0', fontFamily: 'monospace' });
      tr.appendChild(tdWa);
      var tdT = makeEl('td', { textContent: tunggak + 'b' }, { padding: '6px', borderTop: '1px solid #eef2f0', textAlign: 'center', color: merah ? '#d7263d' : '#4a5a52', fontWeight: merah ? '700' : '400' });
      tr.appendChild(tdT);
      if (onRowAction) {
        var tdAct = makeEl('td', null, { padding: '4px', borderTop: '1px solid #eef2f0' });
        var dm = makeEl('button', { type: 'button', textContent: 'DM' }, {
          padding: '4px 8px', border: '1px solid #25d366', borderRadius: '6px', background: '#eafff4', color: '#0b7a37', cursor: 'pointer', fontSize: '11px', fontWeight: '700'
        });
        dm.addEventListener('click', function () { onRowAction(row); });
        tdAct.appendChild(dm);
        tr.appendChild(tdAct);
      }
      tbody.appendChild(tr);
    });
    tbl.appendChild(tbody);
    wrap.appendChild(tbl);
    cbAll.addEventListener('change', function () {
      checkboxes.forEach(function (cb, i) {
        cb.checked = cbAll.checked;
        var row = rows[i];
        if (cb.checked) state.selected[jenis][row.idAnggota] = row;
        else delete state.selected[jenis][row.idAnggota];
      });
    });
    return wrap;
  }

  function buildTemplateMap(cfg, jenis, selectedRows, waAnggota) {
    const now = new Date();
    const bulan = BULAN_ID[now.getMonth()];
    const nominal = Number(cfg.nominalIuranFlat || 50000).toLocaleString('id-ID');
    const listAnggota = selectedRows.map(function (r, i) {
      return (i + 1) + '. ' + r.nama + ' (' + r.idAnggota + ')';
    }).join('\n');
    return {
      bulan: bulan,
      tglLimit: '', jumlahBelum: selectedRows.length,
      listAnggota: listAnggota,
      bankTujuan: cfg.bankTujuan || '',
      noRekening: cfg.noRekening || '',
      namaRekening: cfg.namaRekening || '',
      linkPWA: cfg.frontendUrl || 'https://komando-batam.vercel.app',
      nominal: nominal,
      nama: selectedRows[0] ? selectedRows[0].nama : '',
      id: selectedRows[0] ? selectedRows[0].idAnggota : '',
      wa: waAnggota || ''
    };
  }

  function renderGrupTab(jenis) {
    clearBody();
    tabs.style.display = 'grid';
    var rows = state.rows[jenis];
    if (!rows) { body.append(status); refreshList(jenis, function () { renderGrupTab(jenis); }); return; }
    if (!rows.length) {
      var ok = makeEl('p', { textContent: '✨ Semua anggota ' + jenis + ' aktif sudah bayar bulan ini.' }, { margin: '0', fontSize: '13px' });
      var reload = btnGhost('Muat ulang');
      reload.addEventListener('click', function () { refreshList(jenis, function () { renderGrupTab(jenis); }); });
      body.append(ok, reload, status);
      return;
    }
    var info = makeEl('p', null, { margin: '0', fontSize: '12px', color: '#4a5a52' });
    info.innerHTML = '<b>' + rows.length + '</b> anggota belum bayar. Baris <span style="color:#d7263d;font-weight:700">merah</span> = tunggakan ≥2 bulan.';
    var table = buildTable(jenis, rows);
    var actions = makeEl('div', null, { display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '6px' });
    var selAll = btnGhost('Pilih semua');
    var selNunggak = btnGhost('Pilih yg ≥2 bln');
    actions.append(selAll, selNunggak);
    var genBtn = btnPrimary('📋 Salin draf grup ' + (jenis === 'Bike' ? 'R2' : 'R4'));
    var reload = btnGhost('↻ Muat ulang');
    body.append(info, actions, table, genBtn, reload, status);
    selAll.addEventListener('click', function () {
      rows.forEach(function (r) { state.selected[jenis][r.idAnggota] = r; });
      renderGrupTab(jenis);
    });
    selNunggak.addEventListener('click', function () {
      state.selected[jenis] = {};
      rows.forEach(function (r) { if (Number(r.tunggakanBulan || 1) >= 2) state.selected[jenis][r.idAnggota] = r; });
      renderGrupTab(jenis);
    });
    reload.addEventListener('click', function () { refreshList(jenis, function () { renderGrupTab(jenis); }); });
    genBtn.addEventListener('click', function () {
      ensureConfig(function () {
        var picked = Object.keys(state.selected[jenis]).map(function (k) { return state.selected[jenis][k]; });
        if (!picked.length) { setStatus('Pilih minimal 1 anggota.', true); return; }
        var tplKey = jenis === 'Bike' ? 'templateGrupBike' : 'templateGrupCar';
        var text = substitute(state.config[tplKey] || '{listAnggota}', buildTemplateMap(state.config, jenis, picked));
        (navigator.clipboard && navigator.clipboard.writeText
          ? navigator.clipboard.writeText(text) : Promise.reject()
        ).then(function () {
          setStatus('Draf (' + picked.length + ' nama) disalin. Pilih grup ' + (jenis === 'Bike' ? 'R2' : 'R4') + ' lalu Ctrl+V.');
        }, function () {
          var ta = makeEl('textarea', null, { position: 'fixed', top: '-1000px' });
          ta.value = text; document.body.appendChild(ta); ta.select();
          try { document.execCommand('copy'); setStatus('Draf disalin (fallback).'); } catch (_) { setStatus('Clipboard diblok. Pilih tab lain & coba lagi.', true); }
          document.body.removeChild(ta);
        });
      });
    });
  }

  function dmAnggota(jenis, row) {
    ensureConfig(function () {
      var tplKey = jenis === 'Bike' ? 'templateIndividuBike' : 'templateIndividuCar';
      var text = substitute(state.config[tplKey] || 'Halo {nama}, iuran {bulan} (ID: {id}) belum tercatat.', buildTemplateMap(state.config, jenis, [row], row.wa));
      var number = String(row.wa || '').replace(/[^0-9]/g, '');
      if (!/^62\d{8,13}$/.test(number)) {
        if (/^0\d{8,13}$/.test(number)) number = '62' + number.slice(1);
      }
      if (!/^62\d{8,13}$/.test(number)) { setStatus('Nomor WA anggota tidak valid: ' + row.wa, true); return; }
      var url = new URL('/send', location.origin);
      url.searchParams.set('phone', number);
      url.searchParams.set('text', text);
      window.open(url.href, '_blank', 'noopener,noreferrer');
    });
  }

  function renderIndividuTab() {
    clearBody();
    tabs.style.display = 'grid';
    // mode switcher
    var modeBar = makeEl('div', null, { display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '6px', padding: '4px', background: '#f5f7f6', borderRadius: '8px' });
    var mDm = btnGhost('Buka DM (wa.me)');
    var mMan = btnGhost('Pilih kontak di WA');
    [mDm, mMan].forEach(function (b, i) {
      var key = i === 0 ? 'dm' : 'manual';
      b.style.background = state.individuMode === key ? '#d7263d' : '#fff';
      b.style.color = state.individuMode === key ? '#fff' : '#172c25';
      b.style.borderColor = state.individuMode === key ? '#d7263d' : '#c9d7cf';
      b.addEventListener('click', function () { state.individuMode = key; renderIndividuTab(); });
    });
    modeBar.append(mDm, mMan);
    body.append(modeBar);

    var picker = makeEl('div', null, { display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '6px' });
    var toR2 = btnGhost('Dari R2');
    var toR4 = btnGhost('Dari R4');
    picker.append(toR2, toR4);
    body.append(picker);

    function showJenis(jenis) {
      var rows = state.rows[jenis];
      if (!rows) { refreshList(jenis, function () { renderIndividuTab(); showJenis(jenis); }); return; }
      if (!rows.length) { setStatus('Tidak ada anggota ' + jenis + ' yang belum bayar.'); return; }

      var subBody = makeEl('div', null, { display: 'grid', gap: '8px' });
      if (state.individuMode === 'dm') {
        var info = makeEl('p', { textContent: 'Klik tombol DM di baris anggota untuk buka wa.me dengan draf terisi.' }, { margin: '0', fontSize: '12px', color: '#4a5a52' });
        var tbl = buildTable(jenis, rows, function (row) { dmAnggota(jenis, row); });
        subBody.append(info, tbl);
      } else {
        var info2 = makeEl('p', { textContent: 'Centang 1 anggota, salin draf, lalu PILIH KONTAK sendiri di WhatsApp Web dan Ctrl+V.' }, { margin: '0', fontSize: '12px', color: '#4a5a52' });
        var tbl2 = buildTable(jenis, rows);
        var salin = btnPrimary('📋 Salin draf individu');
        salin.addEventListener('click', function () {
          var picked = Object.keys(state.selected[jenis]).map(function (k) { return state.selected[jenis][k]; });
          if (picked.length !== 1) { setStatus('Centang tepat 1 anggota.', true); return; }
          ensureConfig(function () {
            var tplKey = jenis === 'Bike' ? 'templateIndividuBike' : 'templateIndividuCar';
            var text = substitute(state.config[tplKey] || 'Halo {nama}, iuran {bulan} (ID: {id}) belum tercatat.', buildTemplateMap(state.config, jenis, picked, picked[0].wa));
            (navigator.clipboard && navigator.clipboard.writeText
              ? navigator.clipboard.writeText(text) : Promise.reject()
            ).then(function () {
              setStatus('Draf untuk ' + picked[0].nama + ' disalin. Pilih kontak di WA & Ctrl+V.');
            }, function () { setStatus('Clipboard diblok.', true); });
          });
        });
        subBody.append(info2, tbl2, salin);
      }
      // bersihkan sub-body lama (keep modeBar + picker + status)
      while (body.childNodes.length > 2) body.removeChild(body.lastChild);
      body.append(subBody, status);
    }
    toR2.addEventListener('click', function () { showJenis('Bike'); });
    toR4.addEventListener('click', function () { showJenis('Car'); });
    body.append(status);
  }

  function applyTab(key) {
    state.activeTab = key;
    [tR2, tR4, tIndiv].forEach(function (b) {
      var on = b.dataset.key === key;
      b.style.background = on ? '#d7263d' : '#fff';
      b.style.color = on ? '#fff' : '#172c25';
      b.style.borderColor = on ? '#d7263d' : '#c9d7cf';
    });
    if (key === 'r2') renderGrupTab('Bike');
    else if (key === 'r4') renderGrupTab('Car');
    else renderIndividuTab();
  }
  tR2.addEventListener('click', function () { applyTab('r2'); });
  tR4.addEventListener('click', function () { applyTab('r4'); });
  tIndiv.addEventListener('click', function () { applyTab('indiv'); });

  function bootstrap() {
    tabs.style.display = 'grid';
    ensureConfig(function () { applyTab('r2'); });
  }

  if (state.token) bootstrap();
  else renderLogin();

  var minimized = false;
  function toggleMin() {
    minimized = !minimized;
    tabs.style.display = minimized ? 'none' : (state.token ? 'grid' : 'none');
    body.style.display = minimized ? 'none' : 'grid';
    footer.style.display = minimized ? 'none' : 'grid';
  }
  minBtn.addEventListener('click', toggleMin);
  fMinimize.addEventListener('click', toggleMin);

  function closePanel() { panel.remove(); }
  closeBtn.addEventListener('click', closePanel);
  fClose.addEventListener('click', closePanel);
}
