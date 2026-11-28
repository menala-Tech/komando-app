"use client";

import { useEffect, useState } from "react";
import { ClipboardList } from "lucide-react";
import { getRiwayatBayar, type RiwayatBayarRow } from "@/lib/gas";

const BULAN = ["Januari","Februari","Maret","April","Mei","Juni","Juli","Agustus","September","Oktober","November","Desember"];

export default function RiwayatPage() {
  const [rows, setRows] = useState<RiwayatBayarRow[] | null>(null);
  const [err, setErr] = useState<string | null>(null);

  useEffect(() => {
    const token = typeof window !== "undefined" ? localStorage.getItem("komando_session") : null;
    if (!token) {
      setErr("Sesi tidak ditemukan.");
      return;
    }
    getRiwayatBayar(token).then((r) => {
      if (r.ok && Array.isArray(r.data)) setRows(r.data);
      else setErr(r.error || "Gagal memuat riwayat");
    });
  }, []);

  return (
    <section className="kc-page">
      <header className="kc-page-head">
        <p className="kc-kicker">Aktivitas anggota</p>
        <h1>Riwayat Transaksi</h1>
        <p>Catatan unggahan bukti iuran kamu beserta status verifikasi.</p>
      </header>

      <div className="kc-panel">
        <ClipboardList className="kc-panel-icon" aria-hidden="true" />
        <h2>Riwayat bukti</h2>

        {rows === null && !err && <p>Memuat…</p>}
        {err && <p className="kc-notice" role="alert">{err}</p>}
        {rows && rows.length === 0 && (
          <p>Belum ada bukti yang kamu unggah. Setor bukti pertamamu di tab <strong>Bayar</strong>.</p>
        )}
        {rows && rows.length > 0 && (
          <ul style={{ listStyle: "none", padding: 0, margin: "12px 0 0", display: "flex", flexDirection: "column", gap: 10 }}>
            {rows.map((r) => (
              <li
                key={r.buktiId}
                style={{
                  padding: 12,
                  borderRadius: 12,
                  border: "1px solid var(--border)",
                  background: "var(--surface)",
                  display: "grid",
                  gap: 4,
                  fontSize: 13,
                }}
              >
                <div style={{ display: "flex", justifyContent: "space-between", flexWrap: "wrap", gap: 8 }}>
                  <strong>{r.bulan >= 0 ? BULAN[r.bulan] : "?"} {r.tahun}</strong>
                  <span
                    style={{
                      padding: "2px 10px",
                      borderRadius: 999,
                      fontSize: 11,
                      fontWeight: 700,
                      background: r.status === "DIVERIFIKASI" ? "var(--good-bg)" : r.status === "DITOLAK" ? "var(--bad-bg)" : "var(--warn-bg)",
                      color: r.status === "DIVERIFIKASI" ? "var(--good)" : r.status === "DITOLAK" ? "var(--bad)" : "var(--warn)",
                    }}
                  >
                    {r.status}
                  </span>
                </div>
                <small style={{ color: "var(--muted)" }}>
                  Rp {r.nominal.toLocaleString("id-ID")} · diunggah {new Date(r.tanggalUpload).toLocaleDateString("id-ID", {
                    day: "2-digit", month: "short", year: "numeric",
                  })}
                  {r.verifiedAt ? ` · diverifikasi ${new Date(r.verifiedAt).toLocaleDateString("id-ID")}` : ""}
                </small>
                {r.catatan && <small style={{ color: "var(--muted)" }}>&ldquo;{r.catatan}&rdquo;</small>}
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}
