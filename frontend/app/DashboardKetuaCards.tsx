"use client";

import { useEffect, useState } from "react";
import { getDashboard, type DashboardCache } from "@/lib/gas";
import { formatRupiah } from "@/lib/utils";

export default function DashboardKetuaCards({ token }: { token: string }) {
  const [data, setData] = useState<DashboardCache | null>(null);
  const [err, setErr] = useState("");

  useEffect(() => {
    getDashboard(token).then((r) => {
      if (!r.ok || !r.data) { setErr(r.error || "Gagal memuat dashboard"); return; }
      setData(r.data);
    });
  }, [token]);

  if (err) return <p role="alert" style={{ color: "var(--bad)" }}>{err}</p>;
  if (!data) return <p role="status">Memuat dashboard…</p>;
  if (data.message) return <p role="status">{data.message}</p>;

  const pemasukanBulan = Number(data.pemasukanBulan || 0);
  const pengeluaranBulan = Number(data.pengeluaranBulan || 0);
  const saldoBulan = Number(data.saldoBulan || 0);
  const pemasukanTotal = Number(data.pemasukanTotalKeuangan || 0);
  const potensiBelum = Number(data.potensiBelumBulanIni || 0);
  const belumBayar = Number(data.belumBayarBulanIni || 0);
  const aktifTotal = Number(data.anggotaAktifTotal || 0);
  const lunasBulan = Number(data.lunasBulanIni || 0);
  // Bulan lalu
  const pemasukanBulanLalu = Number(data.pemasukanBulanLalu || 0);
  const pengeluaranBulanLalu = Number(data.pengeluaranBulanLalu || 0);
  const saldoBulanLalu = Number(data.saldoBulanLalu || 0);
  const potensiBelumLalu = Number(data.potensiBelumBulanLalu || 0);
  const belumBayarLalu = Number(data.belumBayarBulanLalu || 0);
  const lunasBulanLalu = Number(data.lunasBulanLalu || 0);
  const periodeLalu = labelBulan(data.periodeBulanLalu);

  return (
    <section aria-label="Ringkasan keuangan & iuran" style={{ display: "grid", gap: 12 }}>
      <h3 style={subHead}>Bulan Ini</h3>
      <div style={cardGrid}>
        <Card
          label="Total Pemasukan"
          value={formatRupiah(pemasukanBulan)}
          hint={`Pengeluaran ${formatRupiah(pengeluaranBulan)} · Saldo ${formatRupiah(saldoBulan)}`}
          tone="ok"
        />
        <Card
          label="Potensi Belum Bayar"
          value={formatRupiah(potensiBelum)}
          hint={`${belumBayar} anggota aktif belum bayar`}
          tone="warn"
        />
      </div>

      <h3 style={subHead}>Bulan Lalu{periodeLalu ? ` · ${periodeLalu}` : ""}</h3>
      <div style={cardGrid}>
        <Card
          label="Total Pemasukan"
          value={formatRupiah(pemasukanBulanLalu)}
          hint={`Pengeluaran ${formatRupiah(pengeluaranBulanLalu)} · Saldo ${formatRupiah(saldoBulanLalu)}`}
          tone="ok"
        />
        <Card
          label="Belum Bayar"
          value={formatRupiah(potensiBelumLalu)}
          hint={`${belumBayarLalu} anggota belum bayar · ${lunasBulanLalu} sudah lunas`}
          tone="warn"
        />
      </div>

      <h3 style={subHead}>Ringkasan Komunitas</h3>
      <div style={cardGrid}>
        <Card
          label="Total Pemasukan (Seluruh Periode)"
          value={formatRupiah(pemasukanTotal)}
          hint="Akumulasi semua baris Masuk dari tab Keuangan"
          tone="info"
        />
        <Card
          label="Anggota Aktif · Lunas Bulan Ini"
          value={`${lunasBulan} / ${aktifTotal}`}
          hint={`R2 ${data.anggotaAktifBike || 0} · R4 ${data.anggotaAktifCar || 0}`}
          tone="info"
        />
      </div>

      {data.generatedAt && (
        <p style={{ fontSize: 11, color: "var(--muted)", margin: 0 }}>
          Snapshot: {new Date(data.generatedAt).toLocaleString("id-ID")} · nominal iuran {formatRupiah(data.nominalIuranFlat || 0)}
        </p>
      )}
    </section>
  );
}

const subHead: React.CSSProperties = {
  fontSize: 12,
  textTransform: "uppercase",
  letterSpacing: "0.08em",
  color: "var(--muted)",
  fontWeight: 700,
  margin: "4px 0 -4px",
};

function labelBulan(periode?: string): string {
  if (!periode) return "";
  const m = periode.match(/^(\d{4})-(\d{2})$/);
  if (!m) return periode;
  const BULAN = ["Januari","Februari","Maret","April","Mei","Juni","Juli","Agustus","September","Oktober","November","Desember"];
  const idx = Number(m[2]) - 1;
  return (BULAN[idx] || m[2]) + " " + m[1];
}

const cardGrid: React.CSSProperties = {
  display: "grid",
  gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
  gap: 10,
};

function Card({ label, value, hint, tone }: { label: string; value: string; hint?: string; tone: "ok" | "warn" | "info" }) {
  const toneColor = tone === "ok" ? "#0b7a37" : tone === "warn" ? "#b91c1c" : "#1f3a8a";
  return (
    <div
      className="kd-glass"
      style={{ padding: 14, borderRadius: 12, display: "grid", gap: 4, borderLeft: `4px solid ${toneColor}` }}
    >
      <span style={{ fontSize: 11, textTransform: "uppercase", letterSpacing: "0.06em", color: "var(--muted)", fontWeight: 600 }}>
        {label}
      </span>
      <strong style={{ fontSize: 22, color: toneColor, fontWeight: 800 }}>{value}</strong>
      {hint && <small style={{ color: "var(--muted)" }}>{hint}</small>}
    </div>
  );
}
