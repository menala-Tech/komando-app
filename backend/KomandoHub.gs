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
  const source = 'javascript:(' + komandoWhatsAppBookmarklet_.toString().replace(/\r?\n\s*/g, ' ') + ')()';
  const escaped = source.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const html = HtmlService.createHtmlOutput(
    '<p>Buat bookmark baru bernama Komando Hub. Tempel kode ini ke kolom URL bookmark.</p>' +
    '<textarea readonly rows="6" style="width:97%" onclick="this.select()">' + escaped + '</textarea>' +
    '<p>Jalankan dari WhatsApp Web. Periksa draf dan penerimanya sebelum menekan Kirim.</p>'
  ).setWidth(520).setHeight(260);
  SpreadsheetApp.getUi().showModalDialog(html, 'Komando Hub · WhatsApp Web');
}

function komandoWhatsAppBookmarklet_() {
  if (location.origin !== 'https://web.whatsapp.com') {
    window.open('https://web.whatsapp.com/', '_blank', 'noopener,noreferrer');
    return;
  }
  const existing = document.getElementById('komando-wa-draft');
  if (existing) { existing.showModal(); return; }
  const dialog = document.createElement('dialog');
  dialog.id = 'komando-wa-draft';
  dialog.setAttribute('aria-labelledby', 'komando-wa-title');
  Object.assign(dialog.style, {
    color: '#172c25', background: '#fff', padding: '20px',
    width: 'min(92vw, 420px)', border: '1px solid #a0b8a8', borderRadius: '12px'
  });
  const title = document.createElement('h2');
  title.id = 'komando-wa-title';
  title.textContent = 'Komando Hub · Draf WhatsApp';
  const instructions = document.createElement('p');
  instructions.textContent = 'Tempel draf pengingat. Untuk grup R2 atau R4, salin draf lalu pilih grup di WhatsApp.';
  const draft = document.createElement('textarea');
  draft.rows = 6;
  draft.setAttribute('aria-label', 'Draf pengingat');
  draft.style.width = '100%';
  const phone = document.createElement('input');
  phone.type = 'tel';
  phone.placeholder = 'Nomor individu, awali 62';
  phone.setAttribute('aria-label', 'Nomor individu');
  const status = document.createElement('p');
  status.setAttribute('role', 'status');
  function button(label, action) {
    const element = document.createElement('button');
    element.type = 'button';
    element.textContent = label;
    element.style.margin = '4px';
    element.addEventListener('click', action);
    return element;
  }
  const copy = button('Salin draf grup', async () => {
    if (!draft.value.trim()) { status.textContent = 'Isi draf terlebih dahulu.'; return; }
    draft.select();
    try {
      await navigator.clipboard.writeText(draft.value);
      status.textContent = 'Draf disalin. Pilih grup lalu tempel pesan.';
    } catch (_) {
      status.textContent = 'Tekan Ctrl+C untuk menyalin teks yang dipilih.';
    }
  });
  const open = button('Buka draf individu', () => {
    const number = phone.value.replace(/[\s+()-]/g, '');
    if (!/^62\d{8,13}$/.test(number) || !draft.value.trim()) {
      status.textContent = 'Isi nomor dengan awalan 62 dan lengkapi draf.';
      return;
    }
    const url = new URL('/send', location.origin);
    url.searchParams.set('phone', number);
    url.searchParams.set('text', draft.value);
    window.open(url.href, '_blank', 'noopener,noreferrer');
  });
  dialog.append(title, instructions, draft, phone, copy, open,
    button('Tutup', () => dialog.close()), status);
  dialog.addEventListener('close', () => dialog.remove());
  document.body.append(dialog);
  dialog.showModal();
}
