"use client";

import { useCallback, useEffect, useState } from "react";
import { listPengurus, type PengurusRow } from "@/lib/gas";

export default function DirektoriPengurus({ token }: { token: string }) {
  const [rows, setRows] = useState<PengurusRow[] | null>(null);
  const [err, setErr] = useState("");

  const load = useCallback(async () => {
    setErr(""); setRows(null);
    const r = await listPengurus(token);
    if (!r.ok || !r.data) { setErr(r.error || "Gagal memuat"); setRows([]); return; }
    setRows(r.data);
  }, [token]);
  useEffect(() => { void load(); }, [load]);

  return (
    <section className="kc-panel ketua-panel">
      <h2>Direktori Pengurus</h2>
      {err && <p role="alert" style={{ color: "var(--bad)" }}>{err}</p>}
      {!rows && !err && <p role="status">Memuat…</p>}
      {rows && rows.length === 0 && !err && <p>Belum ada pengurus tercatat.</p>}
      {rows && rows.length > 0 && (
        <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13 }}>
          <thead>
            <tr style={{ textAlign: "left", background: "var(--surface)" }}>
              <th style={{ padding: "8px 6px" }}>Nama</th>
              <th style={{ padding: "8px 6px" }}>ID</th>
              <th style={{ padding: "8px 6px" }}>Jabatan</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.idAnggota} style={{ borderTop: "1px solid var(--border)" }}>
                <td style={{ padding: "8px 6px" }}><strong>{r.nama || "—"}</strong></td>
                <td style={{ padding: "8px 6px", fontFamily: "monospace" }}>{r.idAnggota}</td>
                <td style={{ padding: "8px 6px" }}>{r.jabatan}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </section>
  );
}
