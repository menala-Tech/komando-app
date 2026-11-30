const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

class MockRange {
  constructor(sheet, row, col, rows = 1, cols = 1) {
    Object.assign(this, { sheet, row, col, rows, cols });
  }
  getValues() {
    return Array.from({ length: this.rows }, (_, r) =>
      Array.from({ length: this.cols }, (_, c) => this.sheet.value(this.row + r, this.col + c)),
    );
  }
  getDisplayValues() { return this.getValues().map(row => row.map(v => v instanceof Date ? v.toISOString() : String(v ?? ""))); }
  getValue() { return this.sheet.value(this.row, this.col); }
  getDisplayValue() { const v = this.getValue(); return v instanceof Date ? v.toISOString() : String(v ?? ""); }
  setValue(value) { this.sheet.put(this.row, this.col, value); return this; }
  setRichTextValue(value) { return this.setValue(value); }
  setValues(values) {
    assert.equal(values.length, this.rows, "setValues row count");
    values.forEach((row, r) => {
      assert.equal(row.length, this.cols, "setValues column count");
      row.forEach((value, c) => this.sheet.put(this.row + r, this.col + c, value));
    });
    return this;
  }
  setNumberFormat() { return this; }
  clearContent() {
    for (let r = 0; r < this.rows; r++) for (let c = 0; c < this.cols; c++) this.sheet.put(this.row + r, this.col + c, "");
    return this;
  }
}

class MockSheet {
  constructor(name, values) { this.name = name; this.cells = values.map(row => row.slice()); }
  getName() { return this.name; }
  value(row, col) { return this.cells[row - 1]?.[col - 1] ?? ""; }
  put(row, col, value) {
    while (this.cells.length < row) this.cells.push([]);
    while (this.cells[row - 1].length < col) this.cells[row - 1].push("");
    this.cells[row - 1][col - 1] = value;
  }
  getRange(row, col, rows = 1, cols = 1) { return new MockRange(this, row, col, rows, cols); }
  getLastRow() {
    for (let i = this.cells.length - 1; i >= 0; i--) if (this.cells[i].some(v => v !== "" && v != null)) return i + 1;
    return 0;
  }
  getLastColumn() { return Math.max(0, ...this.cells.map(row => row.length)); }
  getMaxRows() { return 500; }
  setFrozenRows() {}
  appendRow(row) { this.cells.push(row.slice()); return this; }
  deleteRow(row) { this.cells.splice(row - 1, 1); }
}

const monthHeaders = ["Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agt", "Sep", "Okt", "Nov", "Des"];
const memberHeaders = ["ID", "Nama", "NIK", "WA", "Jenis", "Alamat", "Email", "KTP_URL", "Selfie_URL", "Password", "Status", "TglGabung", "FotoProfil_URL"];
const memberData = (id, name, jenis) => [id, name, "", "6281234567890", jenis, "", "", "", "", "secret-test", "AKTIF", new Date("2026-01-01T00:00:00Z"), ""];
const schemas = {
  Config: { headers: ["Key", "Value", "Keterangan"] },
  ConfigLegacy: { headers: ["Key", "Value", "Keterangan"] },
  Antrean: { headers: ["Timestamp", "RequestId", "Nama", "Wa", "Jenis", "TokenDaftar", "Expiry", "Status"] },
  Pengurus: { headers: ["ID Anggota", "Jabatan"] },
  Anggota_Bike: { headers: memberHeaders },
  Anggota_Car: { headers: memberHeaders },
  Peraturan: { headers: ["No", "Judul", "Isi", "UpdatedAt", "UpdatedBy"] },
  Bukti: { headers: ["Timestamp", "ID", "Nama", "Jenis", "Bulan", "Nominal", "Bukti_URL", "Status", "VerifiedBy", "VerifiedAt", "Catatan", "BuktiID"] },
  Iuran_Bike: { headers: ["ID", "Nama", ...monthHeaders, "TotalLunas"] },
  Iuran_Car: { headers: ["ID", "Nama", ...monthHeaders, "TotalLunas"] },
};
const mkIuran = id => [1, id, "Test", ...monthHeaders.map(() => 0), 0];
const buktiRow = (no, id, jenis, bulan, buktiId) => [no, new Date("2026-11-01T00:00:00Z"), id, "Test", jenis, bulan, 50000, "https://drive.google.com/file/d/test/view", "PENDING", "", "", "", buktiId];
const sheets = new Map([
  ["Config", new MockSheet("Config", [
    ["No", "Key", "Value", "Keterangan"],
    [1, "namaKomunitas", "KOMANDO", ""],
    [2, "nominalIuranFlat", 50000, ""],
    [3, "templatePopupBelumBayar", "{bulan} {nama} {nominal}", ""],
  ])],
  ["ConfigLegacy", new MockSheet("ConfigLegacy", [["Key", "Value", "Keterangan"], ["namaKomunitas", "LEGACY", ""]])],
  ["Pengurus", new MockSheet("Pengurus", [["No", "ID Anggota", "Jabatan", "Password", "Link PWA"], [1, "K-PENGURUS", "Ketua Umum"], [2, "K-CAR", "Sekretaris"]])],
  ["Anggota_Bike", new MockSheet("Anggota_Bike", [["No", ...memberHeaders], [1, ...memberData("K-BIKE", "Test Bike", "Bike")]])],
  ["Anggota_Car", new MockSheet("Anggota_Car", [["No", ...memberHeaders], [1, ...memberData("K-CAR", "Test Car", "Car")]])],
  ["Peraturan", new MockSheet("Peraturan", [["No", "No", "Judul", "Isi", "UpdatedAt", "UpdatedBy"], [1, 42, "Judul", "Isi", "", ""]])],
  ["Bukti", new MockSheet("Bukti", [
    ["No", ...schemas.Bukti.headers],
    buktiRow(1, "K-BIKE", "Bike", "November 2026", "B-1"),
    buktiRow(2, "K-CAR", "Car", new Date(2026, 10, 1), "B-2"),
    buktiRow(3, "MISSING", "Bike", "November 2026", "B-3"),
    buktiRow(4, "K-BIKE", "Bike", "periode rusak", "B-4"),
  ])],
  ["Iuran_Bike", new MockSheet("Iuran_Bike", [["No", ...schemas.Iuran_Bike.headers], mkIuran("K-BIKE")])],
  ["Iuran_Car", new MockSheet("Iuran_Car", [["No", ...schemas.Iuran_Car.headers], mkIuran("K-CAR")])],
]);

const context = vm.createContext({
  console,
  Date,
  Math,
  Number,
  String,
  Array,
  Object,
  JSON,
  Proxy,
  SPREADSHEET_ID: "TEST",
  SHEET_SCHEMAS: schemas,
  SpreadsheetApp: { openById: () => ({
    getSheetByName: name => sheets.get(name) || null,
    insertSheet(name) { const sheet = new MockSheet(name, []); sheets.set(name, sheet); return sheet; },
  }) },
  CacheService: { getScriptCache: () => ({
    get: key => contextCache.get(key) || null,
    put: (key, value) => contextCache.set(key, value),
    remove: key => contextCache.delete(key),
  }) },
  LockService: { getScriptLock: () => ({ waitLock() {}, releaseLock() {} }) },
  requireRole_: () => ({ idAnggota: "K-TEST", role: "admin" }),
  withLock_: fn => fn(),
  logAudit_: () => {},
  randomToken_: () => "test-token",
});
const contextCache = new Map();
for (const file of ["backend/Helpers.gs", "backend/Config.gs", "backend/Actions_Admin.gs", "backend/Auth.gs", "backend/Actions_Anggota.gs", "backend/KomandoHub.gs", "backend/Actions_Pengurus.gs"]) {
  vm.runInContext(fs.readFileSync(path.join(__dirname, "..", file), "utf8"), context, { filename: file });
}
context.logAudit_ = () => {};
context.createSession_ = () => ({ token: "test-session", expiry: new Date() });
const testLogin = context.login_({ idAnggota: "K-BIKE", password: "secret-test" });
assert.equal(testLogin.ok, true);
assert.equal(testLogin.data.role, "anggota");
assert.equal(testLogin.data.jenis, "Bike");
assert.equal(context.login_({ idAnggota: "K-BIKE", password: "wrong" }).ok, false);
const stagingConfig = context.getConfigAll_();
stagingConfig.whitelistAdmin = "K-CAR";
context.getConfigAll_ = () => stagingConfig;
context.hashPassword_ = (value) => require("node:crypto").createHmac("sha256", "fixture-only")
  .update(value).digest("base64");
const issued = require("node:crypto").randomBytes(12).toString("hex");
let sharingAccess = "anyone";
context.DriveApp = { Access: { PRIVATE: "private" }, getFileById: () => ({
  getSharingAccess: () => sharingAccess,
}) };
context.SpreadsheetApp.newRichTextValue = () => ({
  setText(text) { this.text = text; return this; },
  setLinkUrl() { return this; },
  build() { return this.text; },
});
assert.throws(() => context.simpanPasswordAkun_("K-CAR", context.findAnggota_("K-CAR"), issued, true), /Terbatas/);
assert.equal(sheets.get("Pengurus").value(3, 4), "");
assert.equal(sheets.get("Anggota_Car").value(2, 11), "secret-test");
sharingAccess = "private";
context.simpanPasswordAkun_("K-CAR", context.findAnggota_("K-CAR"), issued, true);
assert.equal(sheets.get("Pengurus").value(3, 4), issued);
assert.equal(sheets.get("Anggota_Car").value(2, 11), issued);
assert.equal(context.login_({ idAnggota: "K-CAR", password: issued }).data.role, "admin");
assert.equal(context.login_({ idAnggota: "K-CAR", password: "secret-test" }).ok, false);
assert.equal(context.login_({ idAnggota: "K-CAR", password: "wrong" }).ok, false);
sheets.get("Anggota_Car").put(2, 11, "hmac-sha256:" + context.hashPassword_(issued));
assert.equal(context.login_({ idAnggota: "K-CAR", password: issued }).data.role, "admin");
assert.equal(context.login_({ idAnggota: "K-BIKE", password: "secret-test" }).data.role, "anggota");
let currentSession = { idAnggota: "K-TEST", role: "admin" };
context.verifySession_ = () => currentSession;

const config = context.getSheet_("Config");
assert.equal(config.getRange(2, 1).getValue(), "namaKomunitas", "skip No column on reads");
assert.equal(config.getRange(2, 2).getValue(), "KOMANDO", "read value at logical column 2");
config.appendRow(["barisBaru", "nilai", ""]);
assert.equal(sheets.get("Config").value(5, 1), 4, "append adds serial No once");
assert.equal(sheets.get("Config").value(5, 2), "barisBaru", "append shifts fields once");
assert.equal(context.getSheet_("ConfigLegacy").getRange(2, 1).getValue(), "namaKomunitas", "legacy tab without No stays compatible");
assert.equal(context.getJabatanPengurus_("K-PENGURUS"), "Ketua Umum", "Pengurus lookup skips serial No");
assert.equal(context.getSheet_("Peraturan").getRange(2, 1).getValue(), 42, "business No remains visible after serial No");
assert.deepEqual(JSON.parse(JSON.stringify(context.parseBulanBukti_("November 2026"))), { bulan: 10, tahun: 2026 });
assert.deepEqual(JSON.parse(JSON.stringify(context.parseBulanBukti_(new Date(2026, 10, 1)))), { bulan: 10, tahun: 2026 });

for (const buktiId of ["B-1", "B-2"]) {
  const result = context.verifyBukti_({ buktiId, action: "APPROVE" }, "session");
  assert.equal(result.ok, true, `valid Bike/Car proof approved: ${JSON.stringify(result)}`);
}
assert.equal(sheets.get("Iuran_Bike").value(2, 14), 50000, "text period routes Bike November nominal rupiah");
assert.equal(sheets.get("Iuran_Car").value(2, 14), 50000, "Date period routes Car November nominal rupiah");
assert.equal(sheets.get("Bukti").value(2, 9), "DIVERIFIKASI");
assert.equal(sheets.get("Bukti").value(3, 9), "DIVERIFIKASI");
const missing = context.verifyBukti_({ buktiId: "B-3", action: "APPROVE" }, "session");
assert.equal(missing.ok, false, "missing iuran member fails closed");
assert.equal(sheets.get("Bukti").value(4, 9), "PENDING", "failed routing leaves proof pending");
const invalidPeriod = context.verifyBukti_({ buktiId: "B-4", action: "APPROVE" }, "session");
assert.equal(invalidPeriod.ok, false, "unrecognized period fails closed");
assert.equal(sheets.get("Bukti").value(5, 9), "PENDING", "invalid period leaves proof pending");
assert.equal(sheets.get("Iuran_Bike").value(2, 13), 0, "invalid period does not tick a month");
const duplicate = context.verifyBukti_({ buktiId: "B-1", action: "APPROVE" }, "session");
assert.equal(duplicate.ok, false, "duplicate verification is rejected");
currentSession = { idAnggota: "K-ANGGOTA", role: "anggota" };
assert.throws(() => context.verifyBukti_({ buktiId: "B-3", action: "APPROVE" }, "member-session"), /FORBIDDEN/);
assert.equal(sheets.get("Bukti").value(4, 9), "PENDING", "server rejects member role without writing");

currentSession = { idAnggota: "K-BIKE", role: "anggota" };
const history = context.getRiwayatBayar_({}, "bike-session");
const novemberProof = history.data.find(row => row.buktiId === "B-1");
assert.equal(novemberProof.bulan, 10, "history maps text period to November index");
assert.equal(novemberProof.tahun, 2026);
const dues = context.cekStatusIuran_({}, "bike-session");
assert.equal(dues.data.months[10].paid, true, "dues reads Bike November checkbox");
assert.equal(dues.data.bulanLunas, 1, "paid count excludes unverified proof rows");
assert.equal(dues.data.totalLunas, 50000, "paid total excludes pending proof rows");
currentSession = { idAnggota: "K-CAR", role: "anggota" };
const carHistory = context.getRiwayatBayar_({}, "car-session");
assert.equal(carHistory.data.find(row => row.buktiId === "B-2").bulan, 10, "history maps Date period to November index");
const carDues = context.cekStatusIuran_({}, "car-session");
assert.equal(carDues.data.months[10].paid, true, "dues reads Car November checkbox");
const forbiddenArrears = () => context.getListBelumBayar_({ bulan: 10 }, "member-session");
currentSession = { idAnggota: "K-CAR", role: "anggota" };
assert.throws(forbiddenArrears, /FORBIDDEN/, "member role cannot read all members' arrears");
sheets.get("Iuran_Car").put(2, 14, 0);
currentSession = { idAnggota: "K-ADMIN", role: "admin" };
const arrears = context.getListBelumBayar_({ bulan: 10 }, "admin-session");
assert.deepEqual(JSON.parse(JSON.stringify(arrears.data.rows.map(row => row.idAnggota))), ["K-CAR"], "unpaid list routes by Bike/Car nominal > 0");

const signupId = "K-9912-0042";
const signupToken = "fixture-signup";
const signupPassword = "00001234";
const uploadedFolders = [];
const antreanSignup = new MockSheet("Antrean", [
  ["No", ...schemas.Antrean.headers],
  [1, new Date(), "fixture-req", "Calon fiktif", "620000000000", "Car", signupToken, new Date(Date.now() + 60_000), "DIKONFIRMASI"],
]);
sheets.set("Antrean", antreanSignup);
context.nextIdAnggota_ = () => signupId;
context.Utilities = { base64Decode: () => [1, 2, 3], newBlob: () => ({}) };
context.validateFotoBytes_ = () => true;
context.getOrCreateKomandoSubfolder_ = (name) => {
  uploadedFolders.push(name);
  return { createFile: () => ({ getId: () => "fixture", getUrl: () => "https://example.invalid/fixture" }) };
};
const signup = {
  token: signupToken, nik: "0000000000000000", alamat: "Alamat simulasi", tglLahir: "1990-01-01",
  plat: "DEMO", password: signupPassword, fotoSelfieDataUrl: "data:image/png;base64,AAAA",
};
assert.equal(context.daftar_({ ...signup, password: "short" }).ok, false);
assert.equal(uploadedFolders.length, 0, "bad password must be rejected before uploads");
const created = context.daftar_(signup);
assert.equal(created.ok, true);
assert.equal(created.data.jenis, "Car");
assert.deepEqual(uploadedFolders, ["Foto_Selfie"], "KTP is optional on the server");
assert.equal(context.findAnggota_(signupId).data[9], signupPassword, "preserve a numeric-looking password exactly");
assert.equal(context.login_({ idAnggota: signupId, password: signupPassword }).ok, true);
assert.equal(context.daftar_(signup).ok, false, "registration token consumed");

currentSession = { idAnggota: signupId, role: "anggota" };
assert.equal(context.mintaPengurus_({ jabatan: "Satgas" }, "fixture").ok, true);
assert.equal(context.mintaPengurus_({ jabatan: "Satgas" }, "fixture").ok, false);
assert.throws(() => context.listAntreanPengurus_({}, "fixture"), /FORBIDDEN/);
assert.throws(() => context.reviewPengurus_({ idAnggota: signupId, action: "approve" }, "fixture"), /FORBIDDEN/);
stagingConfig.frontendUrl = "https://example.invalid";
currentSession = { idAnggota: "K-ADMIN", role: "admin" };
assert.equal(context.listAntreanPengurus_({}, "fixture").data.length, 1);
assert.equal(context.reviewPengurus_({ idAnggota: signupId, action: "approve" }, "fixture").data.link,
  "https://example.invalid/login?tujuan=pengurus");
assert.equal(context.getJabatanPengurus_(signupId), "Satgas");
assert.equal(context.reviewPengurus_({ idAnggota: signupId, action: "approve" }, "fixture").ok, false);
assert.equal(context.login_({ idAnggota: signupId, password: signupPassword }).data.role, "anggota");

// Keputusan Owner 30 Nov 2026 (revisi): kolom bulan menyimpan nominal
// rupiah (bukan checkbox) dan TotalLunas = SUM(Jan:Des). Daftar baru
// menuliskan 12 nol + TotalLunas placeholder.
assert.equal(sheets.get("Iuran_Bike").getLastColumn(), 16, "Iuran_Bike: No + ID + Nama + 12 bulan + TotalLunas");
assert.equal(sheets.get("Iuran_Car").getLastColumn(), 16, "Iuran_Car: No + ID + Nama + 12 bulan + TotalLunas");
console.log("PASS: skema No, iuran nominal rupiah per bulan + TotalLunas, verify menulis nominal bukti, daftar tanpa KTP, password sesuai input, token sekali pakai, review Pengurus tanpa perubahan role.");
