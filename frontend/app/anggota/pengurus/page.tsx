"use client";

import { useState } from "react";
import { useAnggota } from "../layout";
import { callGas } from "@/lib/gas";
import { jabatanPengurus } from "@/lib/jabatan-pengurus";

export default function PengurusPage() {
  const { profil } = useAnggota();
  const [jabatan, setJabatan] = useState("");
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState("");

  async function request(event: React.FormEvent) {
    event.preventDefault();
    if (!jabatan || busy) return;
    setBusy(true); setError("");
    try {
      const token = localStorage.getItem("komando_session");
      if (!token) throw new Error("Masuk kembali untuk mengirim permintaan.");
      const result = await callGas("mintaPengurus", { jabatan }, token);
      if (!result.ok) throw new Error(result.error || "Permintaan gagal dikirim.");
      setDone(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Permintaan gagal dikirim.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="kc-page">
      <header className="kc-page-head"><h1>Ruang Pengurus</h1></header>
      <div className="kc-panel ketua-panel">
        {profil.jabatan ? <p>Jabatan Anda: <strong>{profil.jabatan}</strong></p> : done
          ? <p role="status">Permintaan dikirim. Tunggu tinjauan Admin atau Ketua.</p>
          : <form className="ketua-form" onSubmit={request}>
              <label>Jabatan yang diajukan
                <select className="admin-select" value={jabatan} required onChange={(event) => setJabatan(event.target.value)}>
                  <option value="">Pilih jabatan</option>
                  {jabatanPengurus.map((value) => <option key={value}>{value}</option>)}
                </select>
              </label>
              <button className="kc-role-button" data-tone="green" disabled={busy}>
                {busy ? "Mengirim…" : "Ajukan pendaftaran Pengurus"}
              </button>
            </form>}
        {error && <p role="alert">{error}</p>}
      </div>
    </section>
  );
}
