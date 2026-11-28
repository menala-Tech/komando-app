"use client";

import Link from "next/link";
import { useAnggota } from "../layout";
import { formatRupiah } from "@/lib/utils";

export default function IuranPage() {
  const { profil, iuran } = useAnggota();

  if (!iuran) {
    return (
      <div style={{ padding: 20, textAlign: "center", color: "var(--muted)" }}>
        Memuat data iuran…
      </div>
    );
  }

  const nama = profil.nama.split("(")[0].trim();

  return (
    <div className="kc-page">
      <header className="kc-page-head"><p className="kc-kicker">Keanggotaan</p><h1>Iuran Anggota</h1><p>Pantau status iuran sepanjang tahun.</p></header>
      <div className="iuran-head">
        <h3>
          {nama} ·{" "}
          <span style={{ color: "var(--navy)" }}>
            {profil.id}
          </span>
        </h3>
        <div className="iuran-year">THN {iuran.tahun}</div>
      </div>

      <div className="iuran-legend">
        <span className="l good">Lunas</span>
        <span className="l warn">Mendatang</span>
        <span className="l bad">Belum</span>
      </div>

      <div className="iuran-grid">
        {iuran.months.map((m) => {
          const cls = m.paid ? "good" : m.future ? "" : "bad";
          return (
            <div
              key={m.index}
              className={`iuran-cell ${cls} ${m.current ? "current" : ""}`}
            >
              <div className="m">{m.bulan}</div>
              <div className="s">{m.paid ? "Lunas" : m.future ? "Mendatang" : "Belum lunas"}</div>
            </div>
          );
        })}
      </div>

      <div className="iuran-summary">
        <div className="stat">
          <div className="v">{formatRupiah(iuran.totalLunas)}</div>
          <div className="l">Total Lunas</div>
        </div>
        <div className="stat">
          <div className="v">{iuran.bulanLunas}/12</div>
          <div className="l">Bulan Bayar</div>
        </div>
      </div>

      {iuran.perluReminder && (
        <Link
          href="/anggota/bayar"
          className="kg-control"
          data-tone="pink"
          style={{ width: "100%", marginTop: 14 }}
        >
          💳 Bayar {iuran.currentMonthLabel}
        </Link>
      )}

      <div
        style={{
          marginTop: 14,
          padding: 12,
          background: "var(--surface)",
          border: "1px solid var(--border)",
          borderRadius: 10,
          fontSize: 11,
          color: "var(--muted)",
        }}
      >
        Nominal iuran bulanan: <strong>{formatRupiah(iuran.nominalIuran)}</strong>
        <br />
        Garis emas menandai bulan berjalan.
      </div>
    </div>
  );
}
