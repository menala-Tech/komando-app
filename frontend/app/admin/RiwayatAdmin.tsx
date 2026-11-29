"use client";

import { useState } from "react";
import { callGas } from "@/lib/gas";
import { formatRupiah } from "@/lib/utils";

type RiwayatBukti = {
  buktiId: string;
  idAnggota: string;
  nama: string;
  jenis: string;
  tanggalUpload: string;
  bulan: number;
  tahun: number;
  nominal: number;
  status: string;
  verifiedBy: string;
  verifiedAt: string;
  catatan: string;
};

function csvCell(value: string | number) {
  const raw = String(value ?? "");
  const text = typeof value === "string" && /^[\s]*[=+\-@]/.test(raw) ? "'" + raw : raw;
  return `"${text.replace(/"/g, '""')}"`;
}

export default function RiwayatAdmin({ token }: { token: string }) {
  const [bulan, setBulan] = useState("");
  const [status, setStatus] = useState("DIVERIFIKASI");
  const [jenis, setJenis] = useState("Semua");
  const [search, setSearch] = useState("");
  const [rows, setRows] = useState<RiwayatBukti[] | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function load() {
    setLoading(true);
    setError("");
    setRows(null);
    const [tahun, month] = bulan ? bulan.split("-").map(Number) : [0, 0];
    try {
      const result = await callGas<RiwayatBukti[]>("getRiwayatAdmin", {
        ...(bulan ? { tahun, bulan: month - 1 } : {}),
        ...(status !== "Semua" ? { status } : {}),
        ...(jenis !== "Semua" ? { jenis } : {}),
        ...(search.trim() ? { search: search.trim() } : {}),
        limit: 2000,
      }, token);
      if (!result.ok || !Array.isArray(result.data)) {
        setError(result.error || "Riwayat bukti tidak dapat dimuat.");
      } else {
        setRows(result.data);
      }
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Riwayat bukti tidak dapat dimuat.");
    } finally {
      setLoading(false);
    }
  }

  function downloadCsv() {
    if (!rows?.length) return;
    const header = ["Tanggal unggah", "ID anggota", "Nama", "Jenis", "Periode", "Nominal", "Status", "Diverifikasi oleh", "Waktu verifikasi", "Catatan"];
    const data = rows.map((row) => [
      row.tanggalUpload, row.idAnggota, row.nama, row.jenis,
      row.bulan >= 0 ? `${row.bulan + 1}/${row.tahun}` : String(row.tahun),
      row.nominal, row.status, row.verifiedBy, row.verifiedAt, row.catatan,
    ]);
    const csv = "\uFEFF" + [header, ...data].map((line) => line.map(csvCell).join(";")).join("\r\n");
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = `riwayat-bukti${bulan ? `-${bulan}` : ""}.csv`;
    anchor.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  const totalTerverifikasi = (rows || []).reduce((sum, row) => sum + (row.status === "DIVERIFIKASI" ? row.nominal : 0), 0);

  return (
    <section className="kc-panel" aria-labelledby="riwayat-admin-heading" style={{ marginTop: 16 }}>
      <header className="ketua-panel-head">
        <div><p className="kc-kicker">Catatan pembayaran</p><h2 id="riwayat-admin-heading">Riwayat bukti</h2></div>
      </header>
      <p className="ketua-help">Daftar ini bersumber dari tab Bukti. Total hanya menjumlahkan baris berstatus DIVERIFIKASI, bukan seluruh catatan di tab Keuangan.</p>
      <div className="ketua-form admin-history-filters">
        <label>Bulan<input type="month" value={bulan} onChange={(event) => setBulan(event.target.value)} /></label>
        <label>Status<select value={status} onChange={(event) => setStatus(event.target.value)}>
          <option>Semua</option><option>PENDING</option><option>DIVERIFIKASI</option><option>DITOLAK</option>
        </select></label>
        <label>Jenis<select value={jenis} onChange={(event) => setJenis(event.target.value)}>
          <option>Semua</option><option>Bike</option><option>Car</option>
        </select></label>
        <label>Cari ID/nama<input value={search} onChange={(event) => setSearch(event.target.value)} maxLength={100} /></label>
        <button type="button" className="kc-role-button" disabled={loading} onClick={() => void load()}>{loading ? "Memuat…" : "Tampilkan"}</button>
      </div>
      {error && <p role="alert" className="kc-notice">{error}</p>}
      {rows && <>
        <p role="status">{rows.length} catatan · total terverifikasi {formatRupiah(totalTerverifikasi)}</p>
        <button type="button" className="kc-role-button" disabled={!rows.length} onClick={downloadCsv}>Unduh CSV</button>
        {!rows.length ? <p>Tidak ada bukti yang cocok dengan filter.</p> :
          <div className="admin-history-table-wrap"><table className="admin-history-table">
            <thead><tr><th>Periode</th><th>Anggota</th><th>Jenis</th><th>Nominal</th><th>Status</th><th>Tanggal</th></tr></thead>
            <tbody>{rows.map((row) => <tr key={row.buktiId}>
              <td>{row.bulan >= 0 ? `${row.bulan + 1}/${row.tahun}` : row.tahun}</td>
              <td><strong>{row.nama}</strong><br /><code>{row.idAnggota}</code></td>
              <td>{row.jenis === "Car" ? "R4 · Car" : "R2 · Bike"}</td>
              <td>{formatRupiah(row.nominal)}</td><td>{row.status}</td>
              <td>{row.tanggalUpload}</td>
            </tr>)}</tbody>
          </table></div>}
      </>}
    </section>
  );
}
