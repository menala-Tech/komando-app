"use client";

import { useState } from "react";
import { callGas } from "@/lib/gas";

const bulan = ["Januari", "Februari", "Maret", "April", "Mei", "Juni",
  "Juli", "Agustus", "September", "Oktober", "November", "Desember"];
type Row = { idAnggota: string; nama: string; jenis: "Bike" | "Car" };

export default function IuranAdmin({ token }: { token: string }) {
  const [month, setMonth] = useState(new Date().getMonth());
  const [jenis, setJenis] = useState("Semua");
  const [rows, setRows] = useState<Row[] | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function load(event: React.FormEvent) {
    event.preventDefault();
    setBusy(true); setRows(null); setError("");
    try {
      const result = await callGas<{ rows: Row[] }>("getListBelumBayar", { bulan: month, jenis }, token);
      if (!result.ok || !result.data) throw new Error(result.error || "Gagal membaca status iuran.");
      setRows(result.data.rows);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal membaca status iuran.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="kc-panel ketua-panel">
      <h2>Anggota belum bayar</h2>
      <form className="ketua-form admin-history-filters" onSubmit={load}>
        <label>Bulan<select value={month} disabled={busy} onChange={(event) => {
          setMonth(Number(event.target.value)); setRows(null);
        }}>{bulan.map((name, index) => <option value={index} key={name}>{name}</option>)}</select></label>
        <label>Divisi<select value={jenis} disabled={busy} onChange={(event) => {
          setJenis(event.target.value); setRows(null);
        }}><option value="Semua">Semua</option><option value="Bike">R2</option><option value="Car">R4</option></select></label>
        <button className="kc-role-button" type="submit" disabled={busy}>{busy ? "Memuat…" : "Tampilkan"}</button>
      </form>
      {error && <p role="alert">{error}</p>}
      {rows && <p role="status">{rows.length ? `${rows.length} anggota belum bayar.` : "Tidak ada anggota belum bayar pada pilihan ini."}</p>}
      {!!rows?.length && <ul>{rows.map((row) => <li key={row.idAnggota}>
        <strong>{row.nama}</strong> · {row.idAnggota} · {row.jenis === "Bike" ? "R2" : "R4"}
      </li>)}</ul>}
    </section>
  );
}
