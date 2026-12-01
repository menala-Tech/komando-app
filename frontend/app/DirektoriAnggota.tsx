"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { listAnggota, nonaktifkanAnggota, type AnggotaRow } from "@/lib/gas";

type Jenis = "Bike" | "Car" | "Semua";
type Status = "AKTIF" | "NONAKTIF" | "KELUAR" | "Semua";

export default function DirektoriAnggota({ token }: { token: string }) {
  const [rows, setRows] = useState<AnggotaRow[] | null>(null);
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const [q, setQ] = useState("");
  const [jenis, setJenis] = useState<Jenis>("Semua");
  const [status, setStatus] = useState<Status>("AKTIF");

  const [busyId, setBusyId] = useState<string | null>(null);
  const [notice, setNotice] = useState<string>("");

  const load = useCallback(async () => {
    setBusy(true); setErr(""); setRows(null);
    const r = await listAnggota(token, { jenis, status });
    setBusy(false);
    if (!r.ok || !r.data) { setErr(r.error || "Gagal memuat"); setRows([]); return; }
    setRows(r.data);
  }, [token, jenis, status]);

  async function ubahStatus(row: AnggotaRow, next: "NONAKTIF" | "KELUAR" | "AKTIF") {
    const labelAksi = next === "AKTIF" ? "mengaktifkan kembali" : next === "KELUAR" ? "mengeluarkan" : "menonaktifkan";
    const needAlasan = next !== "AKTIF";
    let alasan = "";
    if (needAlasan) {
      const a = window.prompt(`Alasan ${labelAksi} ${row.nama} (${row.idAnggota}):`, "");
      if (a == null) return; // cancel
      alasan = a.trim();
      if (alasan.length < 5) { alert("Alasan minimal 5 karakter."); return; }
    } else {
      if (!window.confirm(`Aktifkan kembali ${row.nama} (${row.idAnggota})?`)) return;
    }
    setBusyId(row.idAnggota); setNotice("");
    const r = await nonaktifkanAnggota(token, { idAnggota: row.idAnggota, status: next, alasan });
    setBusyId(null);
    if (!r.ok || !r.data) { setNotice(`❌ ${r.error || "Gagal ubah status"}`); return; }
    const sesi = r.data.sesiDicabut || 0;
    const info = r.data.diArsip ? " · dipindah ke Arsip" : r.data.dariArsip ? " · dikembalikan dari Arsip" : "";
    setNotice(`✅ ${r.data.nama} → ${r.data.status}${sesi ? ` · ${sesi} sesi PWA dicabut` : ""}${info}.`);
    await load();
  }

  useEffect(() => { void load(); }, [load]);

  const filtered = useMemo(() => {
    if (!rows) return [];
    const needle = q.trim().toLowerCase();
    if (!needle) return rows;
    return rows.filter((r) =>
      r.nama.toLowerCase().includes(needle) ||
      r.idAnggota.toLowerCase().includes(needle) ||
      r.wa.includes(needle) ||
      r.plat.toLowerCase().includes(needle),
    );
  }, [rows, q]);

  return (
    <section className="kc-panel ketua-panel">
      <h2>Direktori Anggota</h2>
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 2fr", gap: 8, marginBottom: 10 }}>
        <select value={jenis} onChange={(e) => setJenis(e.target.value as Jenis)} className="kc-field">
          <option value="Semua">Semua jenis</option>
          <option value="Bike">R2 Bike</option>
          <option value="Car">R4 Car</option>
        </select>
        <select value={status} onChange={(e) => setStatus(e.target.value as Status)} className="kc-field">
          <option value="AKTIF">AKTIF</option>
          <option value="NONAKTIF">NONAKTIF</option>
          <option value="KELUAR">KELUAR</option>
          <option value="Semua">Semua status</option>
        </select>
        <input
          type="search"
          placeholder="Cari nama / ID / WA / plat"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          className="kc-field"
        />
      </div>

      {err && <p role="alert" style={{ color: "var(--bad)" }}>{err}</p>}
      {notice && <p role="status" style={{ fontSize: 12, padding: 8, borderRadius: 8, background: "var(--surface)" }}>{notice}</p>}
      {busy && <p role="status">Memuat…</p>}
      {!busy && rows && (
        <p style={{ fontSize: 12, color: "var(--muted)", margin: "4px 0 10px" }}>
          Menampilkan <strong>{filtered.length}</strong> dari {rows.length} anggota.
        </p>
      )}

      {!busy && filtered.length > 0 && (
        <div style={{ overflowX: "auto" }}>
          <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13 }}>
            <thead>
              <tr style={{ textAlign: "left", background: "var(--surface)" }}>
                <th style={cellTh}>Nama</th>
                <th style={cellTh}>ID</th>
                <th style={cellTh}>Jenis</th>
                <th style={cellTh}>WA</th>
                <th style={cellTh}>Plat</th>
                <th style={cellTh}>Status</th>
                <th style={cellTh}>Jabatan</th>
                <th style={cellTh}>Aksi</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((r) => (
                <tr key={r.jenis + r.idAnggota} style={{ borderTop: "1px solid var(--border)", background: r.arsip ? "var(--surface-2, rgba(0,0,0,0.03))" : undefined }}>
                  <td style={cellTd}><strong>{r.nama}</strong>{r.arsip ? <small style={{ display: "block", color: "var(--muted)" }}>Arsip</small> : null}</td>
                  <td style={{ ...cellTd, fontFamily: "monospace" }}>{r.idAnggota}</td>
                  <td style={cellTd}>{r.jenis === "Bike" ? "R2" : "R4"}</td>
                  <td style={{ ...cellTd, fontFamily: "monospace" }}>{r.wa}</td>
                  <td style={cellTd}>{r.plat || "—"}</td>
                  <td style={cellTd}>
                    <span data-state={r.status === "AKTIF" ? "ok" : "warn"}>{r.status}</span>
                  </td>
                  <td style={cellTd}>{r.jabatan || "—"}</td>
                  <td style={cellTd}>
                    {r.status === "AKTIF" ? (
                      <div style={{ display: "flex", gap: 4, flexWrap: "wrap" }}>
                        <button type="button" className="kc-role-button" data-tone="warn" style={btnMini}
                          disabled={busyId === r.idAnggota}
                          onClick={() => void ubahStatus(r, "NONAKTIF")}>Non-aktif</button>
                        <button type="button" className="kc-role-button" data-tone="danger" style={btnMini}
                          disabled={busyId === r.idAnggota}
                          onClick={() => void ubahStatus(r, "KELUAR")}>Keluar</button>
                      </div>
                    ) : (
                      <button type="button" className="kc-role-button" data-tone="green" style={btnMini}
                        disabled={busyId === r.idAnggota}
                        onClick={() => void ubahStatus(r, "AKTIF")}>Aktifkan</button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}

const cellTh: React.CSSProperties = { padding: "8px 6px", fontSize: 11, textTransform: "uppercase", letterSpacing: "0.04em" };
const cellTd: React.CSSProperties = { padding: "8px 6px", verticalAlign: "top" };
const btnMini: React.CSSProperties = { padding: "4px 8px", fontSize: 11, borderRadius: 6 };
