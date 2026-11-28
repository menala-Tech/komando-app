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
  appendRow(row) { this.cells.push(row.slice()); return this; }
  deleteRow(row) { this.cells.splice(row - 1, 1); }
}

const monthHeaders = ["Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agt", "Sep", "Okt", "Nov", "Des"];
const schemas = {
  Config: { headers: ["Key", "Value", "Keterangan"] },
  ConfigLegacy: { headers: ["Key", "Value", "Keterangan"] },
  Pengurus: { headers: ["ID Anggota", "Jabatan"] },
  Peraturan: { headers: ["No", "Judul", "Isi", "UpdatedAt", "UpdatedBy"] },
  Bukti: { headers: ["Timestamp", "ID", "Nama", "Jenis", "Bulan", "Nominal", "Bukti_URL", "Status", "VerifiedBy", "VerifiedAt", "Catatan", "BuktiID"] },
  Iuran_Bike: { headers: ["ID", "Nama", ...monthHeaders, "TotalLunas"] },
  Iuran_Car: { headers: ["ID", "Nama", ...monthHeaders, "TotalLunas"] },
};
const mkIuran = id => [1, id, "Test", ...monthHeaders.map(() => false), 0];
const buktiRow = (no, id, jenis, bulan, buktiId) => [no, new Date("2026-11-01T00:00:00Z"), id, "Test", jenis, bulan, 50000, "https://drive.google.com/file/d/test/view", "PENDING", "", "", "", buktiId];
const sheets = new Map([
  ["Config", new MockSheet("Config", [["No", "Key", "Value", "Keterangan"], [1, "namaKomunitas", "KOMANDO", ""]])],
  ["ConfigLegacy", new MockSheet("ConfigLegacy", [["Key", "Value", "Keterangan"], ["namaKomunitas", "LEGACY", ""]])],
  ["Pengurus", new MockSheet("Pengurus", [["No", "ID Anggota", "Jabatan"], [1, "K-PENGURUS", "Ketua Umum"]])],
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
  SpreadsheetApp: { openById: () => ({ getSheetByName: name => sheets.get(name) || null }) },
  LockService: { getScriptLock: () => ({ waitLock() {}, releaseLock() {} }) },
  requireRole_: () => ({ idAnggota: "K-TEST", role: "admin" }),
  withLock_: fn => fn(),
  logAudit_: () => {},
  randomToken_: () => "test-token",
});
for (const file of ["backend/Helpers.gs", "backend/Actions_Admin.gs", "backend/Auth.gs"]) {
  vm.runInContext(fs.readFileSync(path.join(__dirname, "..", file), "utf8"), context, { filename: file });
}
context.logAudit_ = () => {};
context.verifySession_ = () => ({ idAnggota: "K-TEST", role: "admin" });

const config = context.getSheet_("Config");
assert.equal(config.getRange(2, 1).getValue(), "namaKomunitas", "skip No column on reads");
assert.equal(config.getRange(2, 2).getValue(), "KOMANDO", "read value at logical column 2");
config.appendRow(["barisBaru", "nilai", ""]);
assert.equal(sheets.get("Config").value(3, 1), 2, "append adds serial No once");
assert.equal(sheets.get("Config").value(3, 2), "barisBaru", "append shifts fields once");
assert.equal(context.getSheet_("ConfigLegacy").getRange(2, 1).getValue(), "namaKomunitas", "legacy tab without No stays compatible");
assert.equal(context.getJabatanPengurus_("K-PENGURUS"), "Ketua Umum", "Pengurus lookup skips serial No");
assert.equal(context.getSheet_("Peraturan").getRange(2, 1).getValue(), 42, "business No remains visible after serial No");
assert.deepEqual(JSON.parse(JSON.stringify(context.parseBulanBukti_("November 2026"))), { bulan: 10, tahun: 2026 });
assert.deepEqual(JSON.parse(JSON.stringify(context.parseBulanBukti_(new Date(2026, 10, 1)))), { bulan: 10, tahun: 2026 });

for (const buktiId of ["B-1", "B-2"]) {
  const result = context.verifyBukti_({ buktiId, action: "APPROVE" }, "session");
  assert.equal(result.ok, true, `valid Bike/Car proof approved: ${JSON.stringify(result)}`);
}
assert.equal(sheets.get("Iuran_Bike").value(2, 14), true, "text period routes to Bike November checkbox");
assert.equal(sheets.get("Iuran_Car").value(2, 14), true, "Date period routes to Car November checkbox");
assert.equal(sheets.get("Bukti").value(2, 9), "DIVERIFIKASI");
assert.equal(sheets.get("Bukti").value(3, 9), "DIVERIFIKASI");
const missing = context.verifyBukti_({ buktiId: "B-3", action: "APPROVE" }, "session");
assert.equal(missing.ok, false, "missing iuran member fails closed");
assert.equal(sheets.get("Bukti").value(4, 9), "PENDING", "failed routing leaves proof pending");
const invalidPeriod = context.verifyBukti_({ buktiId: "B-4", action: "APPROVE" }, "session");
assert.equal(invalidPeriod.ok, false, "unrecognized period fails closed");
assert.equal(sheets.get("Bukti").value(5, 9), "PENDING", "invalid period leaves proof pending");
assert.equal(sheets.get("Iuran_Bike").value(2, 13), false, "invalid period does not tick a month");
const duplicate = context.verifyBukti_({ buktiId: "B-1", action: "APPROVE" }, "session");
assert.equal(duplicate.ok, false, "duplicate verification is rejected");
context.verifySession_ = () => ({ idAnggota: "K-ANGGOTA", role: "anggota" });
assert.throws(() => context.verifyBukti_({ buktiId: "B-3", action: "APPROVE" }, "member-session"), /FORBIDDEN/);
assert.equal(sheets.get("Bukti").value(4, 9), "PENDING", "server rejects member role without writing");

console.log("PASS: No-column mapping, legacy mapping, Pengurus lookup, Peraturan business No, text/Date period parsing, Bike/Car routing, missing-row and invalid-period fail-closed, duplicate verify.");
