"use client";

import { useCallback, useEffect, useState } from "react";
import { callGas } from "@/lib/gas";

type Permintaan = { idAnggota: string; nama?: string; jabatan: string };

export default function ReviewPengurus({ token }: { token: string }) {
  const [rows, setRows] = useState<Permintaan[] | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<{ text: string; link?: string } | null>(null);
  const load = useCallback(async () => {
    setError("");
    setRows(null);
    try {
      const result = await callGas<Permintaan[]>("listAntreanPengurus", {}, token);
      if (!result.ok || !result.data) throw new Error(result.error || "Gagal memuat antrean Pengurus.");
      setRows(result.data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal memuat antrean Pengurus.");
      setRows([]);
    }
  }, [token]);
  useEffect(() => { void load(); }, [load]);

  async function review(idAnggota: string, action: "approve" | "reject") {
    if (busy || !window.confirm(`${action === "approve" ? "Setujui" : "Tolak"} permintaan ${idAnggota}?`)) return;
    setBusy(true); setError(""); setNotice(null);
    try {
      const result = await callGas<{ status: string; link?: string }>("reviewPengurus", { idAnggota, action }, token);
      if (!result.ok || !result.data) throw new Error(result.error || "Gagal memproses permintaan.");
      setNotice({ text: `${idAnggota} · ${result.data.status}`, link: result.data.link });
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal memproses permintaan.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="kc-panel ketua-panel">
      <h2>Pendaftaran Pengurus</h2>
      {error && <p role="alert">{error}</p>}
      {notice && <p role="status">{notice.text} {notice.link && <a href={notice.link}>Buka tautan Pengurus</a>}</p>}
      {!rows && <p role="status">Memuat permintaan…</p>}
      {rows?.length === 0 && !error && <p>Tidak ada permintaan yang menunggu.</p>}
      {rows?.map((row) => (
        <div className="ketua-row" key={row.idAnggota}>
          <p>
            {row.nama ? <><strong>{row.nama}</strong> <span className="kp-id">({row.idAnggota})</span> · {row.jabatan}</>
              : <><strong>{row.idAnggota}</strong> · {row.jabatan}</>}
          </p>
          <div className="kc-actions">
            <button type="button" className="kc-role-button" data-tone="green" disabled={busy}
              onClick={() => void review(row.idAnggota, "approve")}>Setujui</button>
            <button type="button" className="kc-role-button" data-tone="danger" disabled={busy}
              onClick={() => void review(row.idAnggota, "reject")}>Tolak</button>
          </div>
        </div>
      ))}
    </section>
  );
}
