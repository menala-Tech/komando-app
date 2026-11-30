// Staging lokal. Seluruh akun, antrean, dan bukti di sini adalah fixture.
const { spawn } = require("node:child_process");
const { randomUUID } = require("node:crypto");
const fs = require("node:fs");
const http = require("node:http");
const path = require("node:path");

const root = path.resolve(__dirname, "..");
const frontend = path.join(root, "frontend");
const host = "127.0.0.1";
const pwaUrl = `http://${host}:3043`;
const apiPort = 3044;
const adminId = "K-9912-0001";
const demoPassword = "KomandoUji3043";
const sessions = new Map();
const candidate = { requestId: "QA-CALON-1", nama: "Calon Simulasi R2", wa: "", jenis: "Bike" };
const proofs = [
  { buktiId: "QA-R2", idAnggota: "K-9912-0002", nama: "Anggota Simulasi R2", jenis: "Bike" },
  { buktiId: "QA-R4", idAnggota: "K-9912-0003", nama: "Anggota Simulasi R4", jenis: "Car" },
].map((proof) => ({
  ...proof, bulan: 10, tahun: 2026, nominal: 50000,
  catatan: "Data fiktif staging lokal", status: "PENDING",
}));
const pengurusQueue = [
  { idAnggota: "K-9912-0002", jabatan: "Satgas" },
  { idAnggota: "K-9912-0003", jabatan: "Wakasatgas" },
];
const belumBayar = [
  { idAnggota: "K-9912-0002", nama: "Anggota Simulasi R2", jenis: "Bike" },
  { idAnggota: "K-9912-0003", nama: "Anggota Simulasi R4", jenis: "Car" },
];

const ok = (data) => ({ ok: true, data });
const fail = (error) => ({ ok: false, error });

function handle({ action, payload = {}, sessionToken }) {
  if (action === "getConfig") return ok({ namaKomunitas: "KOMANDO BATAM · STAGING LOKAL" });
  if (action === "health") return ok({ service: "KOMANDO_STAGING_LOCAL" });
  if (action === "login") {
    if (payload.idAnggota !== adminId || payload.password !== demoPassword) return fail("ID atau password uji salah.");
    const token = randomUUID();
    sessions.set(token, { candidatePending: true, proofs: proofs.map((proof) => ({ ...proof })) });
    return ok({ idAnggota: adminId, sessionToken: token, role: "admin", jenis: "Bike" });
  }
  const session = sessions.get(sessionToken);
  if (!session) return fail("Sesi admin uji tidak valid.");
  if (action === "listAntrean") return ok(session.candidatePending ? [candidate] : []);
  if (action === "listBuktiPending") return ok(session.proofs.filter((proof) => proof.status === "PENDING"));
  if (action === "konfirmasiAntrean") {
    if (!session.candidatePending || payload.requestId !== candidate.requestId) return fail("Calon sudah diproses.");
    session.candidatePending = false;
    return ok({ nama: candidate.nama, linkDaftar: `${pwaUrl}/login`, waUrl: `${pwaUrl}/login` });
  }
  if (action === "verifyBukti") {
    const proof = session.proofs.find((item) => item.buktiId === payload.buktiId && item.status === "PENDING");
    if (!proof || !["APPROVE", "REJECT"].includes(payload.action)) return fail("Bukti tidak dapat diproses.");
    if (payload.action === "REJECT" && !String(payload.alasan || "").trim()) return fail("Isi alasan penolakan.");
    proof.status = payload.action === "APPROVE" ? "DIVERIFIKASI" : "DITOLAK";
    return ok({ status: proof.status });
  }
  if (action === "listAntreanPengurus") {
    session.pengurus = session.pengurus || pengurusQueue.map((row) => ({ ...row }));
    return ok(session.pengurus);
  }
  if (action === "reviewPengurus") {
    session.pengurus = session.pengurus || pengurusQueue.map((row) => ({ ...row }));
    const idx = session.pengurus.findIndex((row) => row.idAnggota === payload.idAnggota);
    if (idx < 0 || !["approve", "reject"].includes(payload.action)) return fail("Permintaan sudah diproses.");
    const [row] = session.pengurus.splice(idx, 1);
    const status = payload.action === "approve" ? "DISETUJUI" : "DITOLAK";
    const link = payload.action === "approve" ? `${pwaUrl}/login?tujuan=pengurus` : "";
    return ok({ status, link, jabatan: row.jabatan });
  }
  if (action === "getListBelumBayar") {
    const jenis = payload.jenis || "Semua";
    const rows = belumBayar.filter((row) => jenis === "Semua" || row.jenis === jenis);
    return ok({ rows });
  }
  if (action === "getRiwayatAdmin") {
    const all = session.proofs.filter((p) => p.status !== "PENDING").map((p, i) => ({
      buktiId: p.buktiId, idAnggota: p.idAnggota, nama: p.nama, jenis: p.jenis,
      tanggalUpload: "2026-11-01", bulan: p.bulan, tahun: p.tahun, nominal: p.nominal,
      status: p.status, verifiedBy: adminId, verifiedAt: "2026-11-02",
      catatan: p.catatan || "",
    }));
    const filtered = all
      .filter((row) => !payload.status || row.status === payload.status)
      .filter((row) => !payload.jenis || row.jenis === payload.jenis)
      .filter((row) => payload.tahun == null || row.tahun === payload.tahun)
      .filter((row) => payload.bulan == null || row.bulan === payload.bulan);
    return ok(filtered);
  }
  return fail("Fitur ini tidak tersedia di staging admin lokal.");
}

const server = http.createServer(async (request, response) => {
  response.setHeader("Content-Type", "application/json; charset=utf-8");
  if (request.method !== "POST" || request.url !== "/gas") {
    response.writeHead(404).end(JSON.stringify(fail("Endpoint staging tidak ditemukan.")));
    return;
  }
  try {
    let body = "";
    for await (const chunk of request) {
      body += chunk;
      if (body.length > 32768) throw new Error("Body terlalu besar.");
    }
    response.end(JSON.stringify(handle(JSON.parse(body))));
  } catch {
    response.writeHead(400).end(JSON.stringify(fail("Permintaan staging tidak valid.")));
  }
});

const nextBin = path.join(frontend, "node_modules", "next", "dist", "bin", "next");
if (!fs.existsSync(nextBin)) throw new Error("Jalankan npm ci di frontend terlebih dahulu.");
const stagingRoot = path.join(root, ".next");
fs.mkdirSync(stagingRoot, { recursive: true });
const staging = fs.mkdtempSync(path.join(stagingRoot, "admin-staging-"));
for (const entry of ["app", "lib", "public", "package.json", "next.config.ts", "tsconfig.json"]) {
  fs.cpSync(path.join(frontend, entry), path.join(staging, entry), { recursive: true });
}
fs.symlinkSync(path.join(frontend, "node_modules"), path.join(staging, "node_modules"), "junction");

let next;
server.on("error", (error) => {
  console.error("API staging gagal dibuka:", error.message);
  process.exitCode = 1;
});
server.listen(apiPort, host, () => {
  console.log(`Staging admin: ${pwaUrl}/login · ID: ${adminId}`);
  next = spawn(process.execPath, [nextBin, "dev", "--webpack", "--hostname", host, "--port", "3043"], {
    cwd: staging,
    stdio: "inherit",
    env: { ...process.env, GAS_WEB_APP_URL: `http://${host}:${apiPort}/gas` },
  });
  next.once("exit", (code) => { server.close(); process.exitCode = code ?? 0; });
  next.once("error", (error) => { console.error(error.message); server.close(); process.exitCode = 1; });
});
for (const signal of ["SIGINT", "SIGTERM"]) {
  process.once(signal, () => { next?.kill(); server.close(); });
}
