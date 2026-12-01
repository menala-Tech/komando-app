/**
 * Client untuk panggil GAS Web App via proxy /api/gas.
 * Proxy di sisi server (route.ts) supaya URL GAS tidak expose ke browser.
 */

export type GasResponse<T = unknown> = {
  ok: boolean;
  data?: T;
  error?: string;
};

export async function callGas<T = unknown>(
  action: string,
  payload: Record<string, unknown> = {},
  sessionToken?: string | null,
): Promise<GasResponse<T>> {
  const res = await fetch("/api/gas", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ action, payload, sessionToken: sessionToken ?? null }),
  });
  if (!res.ok) {
    return { ok: false, error: `HTTP_${res.status}` };
  }
  return (await res.json()) as GasResponse<T>;
}

/* Typed helpers */

export type Config = {
  namaKomunitas?: string;
  namaPendek?: string;
  mottoUtama?: string;
  namaKetua?: string;
  jabatanKetua?: string;
  nominalIuranFlat?: number;
  nominalIuranMin?: number;
  nominalIuranMaks?: number;
  noAdminUtama?: string;
  bankTujuan?: string;
  noRekening?: string;
  namaRekening?: string;
  waGrupBikeInvite?: string;
  waGrupCarInvite?: string;
  logoBersama_URL?: string;
  logoBike_URL?: string;
  logoCar_URL?: string;
  fotoKetua_URL?: string;
  templateBayarKonfirmasi?: string;
  templatePopupBelumBayar?: string;
};

export async function getConfig() {
  return callGas<Config>("getConfig");
}

export async function health() {
  return callGas<{ service: string; version: string; timestamp: string }>("health");
}

export async function login(idAnggota: string, password: string) {
  return callGas<{
    sessionToken: string;
    expiry: string;
    idAnggota: string;
    role: "anggota" | "admin" | "ketua";
    jenis: "Bike" | "Car";
  }>("login", { idAnggota, password });
}

export type Profil = {
  id: string;
  nama: string;
  jabatan?: string;
  nik: string;
  wa: string;
  alamat: string;
  tglLahir: string;
  plat: string;
  fotoSelfie_URL: string;
  status: string;
  tglGabung: string;
  hasFotoProfil: boolean;
  jenis: "Bike" | "Car";
  role: "anggota" | "admin" | "ketua";
};

export async function getProfil(sessionToken: string) {
  return callGas<Profil>("getProfil", {}, sessionToken);
}

export async function uploadFotoProfil(sessionToken: string, dataUrl: string) {
  return callGas<{ hasFotoProfil: boolean; mime: string; bytes: number }>(
    "uploadFotoProfil",
    { dataUrl },
    sessionToken,
  );
}

export async function getFotoProfil(sessionToken: string) {
  return callGas<{ hasFotoProfil: boolean; mime?: string; dataUrl: string | null }>(
    "getFotoProfil",
    {},
    sessionToken,
  );
}

export async function hapusFotoProfil(sessionToken: string) {
  return callGas<{ hasFotoProfil: boolean }>("hapusFotoProfil", {}, sessionToken);
}

/* ---- Pendaftaran calon anggota ---- */

export async function mintaAkses(nama: string, wa: string, jenis: "Bike" | "Car") {
  return callGas<{ pesan: string }>("mintaAkses", { nama, wa, jenis });
}

export type TokenDaftarInfo = {
  nama: string;
  wa: string;
  jenis: "Bike" | "Car";
  expiry: string;
};
export async function cekTokenDaftar(token: string) {
  return callGas<TokenDaftarInfo>("cekTokenDaftar", { token });
}

export type DaftarPayload = {
  token: string;
  nik: string;
  alamat: string;
  tglLahir: string;
  plat: string;
  password: string;
  fotoKtpDataUrl?: string;
  fotoSelfieDataUrl: string;
};
export async function daftar(p: DaftarPayload) {
  return callGas<{
    sessionToken: string;
    expiry: string;
    idAnggota: string;
    role: "anggota" | "admin" | "ketua";
    jenis: "Bike" | "Car";
  }>("daftar", p);
}

export async function konfirmasiAntrean(sessionToken: string, requestId: string) {
  return callGas<{
    linkDaftar: string;
    waUrl: string;
    token: string;
    expiry: string;
    nama: string;
    wa: string;
    jenis: "Bike" | "Car";
  }>("konfirmasiAntrean", { requestId }, sessionToken);
}

export async function reviewCalon(
  sessionToken: string,
  requestId: string,
  action: "reject",
) {
  return callGas<{ status: string }>("reviewCalon", { requestId, action }, sessionToken);
}

export type PeraturanRow = { no: number; judul: string; isi: string; updatedAt?: string };
export async function getPeraturan() {
  return callGas<PeraturanRow[]>("getPeraturan");
}
export async function updatePeraturan(
  sessionToken: string,
  payload: { mode: "add" | "edit"; no: number; judul: string; isi: string },
) {
  return callGas<PeraturanRow>("updatePeraturan", payload, sessionToken);
}

export type AcaraAktif = {
  judul: string;
  gambarUrl: string;
  tglMulai: string;
  tglSelesai: string;
  uploadedBy: string;
};
export async function getAcaraAktif() {
  return callGas<AcaraAktif | null>("getAcaraAktif");
}
export async function uploadAcara(
  sessionToken: string,
  payload: { judul: string; tglMulai: string; tglSelesai: string; gambarDataUrl: string },
) {
  return callGas<{ judul: string; gambarUrl: string; tglMulai: string; tglSelesai: string }>(
    "uploadAcara", payload, sessionToken,
  );
}

/* ---- Iuran: upload bukti, cek riwayat, admin verify ---- */

export type UploadBuktiPayload = {
  bulan: number; // 0..11
  tahun: number;
  nominal: number;
  catatan?: string;
  dataUrl: string; // base64 JPEG/PNG/WebP
};
export async function uploadBukti(sessionToken: string, p: UploadBuktiPayload) {
  return callGas<{ buktiId: string; status: string }>("uploadBukti", p, sessionToken);
}

export type RiwayatBayarRow = {
  buktiId: string;
  tanggalUpload: string;
  bulan: number;
  tahun: number;
  nominal: number;
  catatan: string;
  status: "PENDING" | "DIVERIFIKASI" | "DITOLAK";
  verifiedAt?: string;
  verifiedBy?: string;
};
export async function getRiwayatBayar(sessionToken: string) {
  return callGas<RiwayatBayarRow[]>("getRiwayatBayar", {}, sessionToken);
}

export type BuktiPendingRow = RiwayatBayarRow & {
  buktiUrl?: string;
  idAnggota: string;
  nama: string;
  jenis: "Bike" | "Car";
};
export async function listBuktiPending(sessionToken: string) {
  return callGas<BuktiPendingRow[]>("listBuktiPending", {}, sessionToken);
}

export async function verifyBukti(
  sessionToken: string,
  buktiId: string,
  action: "APPROVE" | "REJECT",
  alasan?: string,
) {
  return callGas<{ status: string }>(
    "verifyBukti",
    { buktiId, action, alasan: alasan || "" },
    sessionToken,
  );
}

export type MonthStatus = {
  bulan: string;
  bulanFull: string;
  index: number;
  paid: boolean;
  current: boolean;
  future: boolean;
};

export type StatusIuran = {
  tahun: number;
  currentMonthIdx: number;
  currentMonthLabel: string;
  perluReminder: boolean;
  months: MonthStatus[];
  bulanLunas: number;
  nominalIuran: number;
  totalLunas: number;
  popupTemplate: string;
};

export async function cekStatusIuran(sessionToken: string) {
  return callGas<StatusIuran>("cekStatusIuran", {}, sessionToken);
}

/* ---- Ganti Password & Pengunduran Diri ---- */

export async function gantiPassword(
  sessionToken: string,
  oldPassword: string,
  newPassword: string,
) {
  return callGas<{ message: string }>("gantiPassword", { oldPassword, newPassword }, sessionToken);
}

export async function pengunduranDiri(sessionToken: string, alasan: string) {
  return callGas<{ status: string; waUrl: string }>("pengunduranDiri", { alasan }, sessionToken);
}

/* ---- Direktori Anggota & Pengurus (admin|ketua) ---- */

export type AnggotaRow = {
  idAnggota: string;
  nama: string;
  nik: string;
  wa: string;
  plat: string;
  status: string;
  tglGabung: string;
  jenis: "Bike" | "Car";
  jabatan: string;
  arsip?: boolean;
};

export async function listAnggota(
  sessionToken: string,
  filter?: { jenis?: "Bike" | "Car" | "Semua"; status?: "AKTIF" | "NONAKTIF" | "KELUAR" | "Semua" },
) {
  return callGas<AnggotaRow[]>("listAnggota", filter || {}, sessionToken);
}

export type PengurusRow = { idAnggota: string; nama: string; jabatan: string };

export async function listPengurus(sessionToken: string) {
  return callGas<PengurusRow[]>("listPengurus", {}, sessionToken);
}

export async function nonaktifkanAnggota(
  sessionToken: string,
  payload: { idAnggota: string; status: "AKTIF" | "NONAKTIF" | "KELUAR"; alasan?: string },
) {
  return callGas<{ idAnggota: string; status: string; nama: string; sesiDicabut: number; diArsip?: boolean; dariArsip?: boolean }>(
    "nonaktifkanAnggota",
    payload,
    sessionToken,
  );
}

/* ---- Dashboard (admin|ketua) ---- */

export type DashboardCache = {
  generatedAt?: string;
  periode?: string;
  anggotaAktifTotal?: number;
  anggotaAktifBike?: number;
  anggotaAktifCar?: number;
  anggotaNonaktifTotal?: number;
  anggotaKeluarTotal?: number;
  lunasBulanIni?: number;
  belumBayarBulanIni?: number;
  nominalIuranFlat?: number;
  potensiBelumBulanIni?: number;
  pemasukanBulan?: number;
  pengeluaranBulan?: number;
  saldoBulan?: number;
  pemasukanTotalKeuangan?: number;
  // Bulan lalu
  periodeBulanLalu?: string;
  lunasBulanLalu?: number;
  belumBayarBulanLalu?: number;
  potensiBelumBulanLalu?: number;
  pemasukanBulanLalu?: number;
  pengeluaranBulanLalu?: number;
  saldoBulanLalu?: number;
  message?: string;
};

export async function getDashboard(sessionToken: string) {
  return callGas<DashboardCache>("getDashboard", {}, sessionToken);
}
