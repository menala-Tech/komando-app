"use client";

import Link from "next/link";
import { useAnggota } from "./layout";
import { formatRupiah } from "@/lib/utils";
import AcaraBanner from "./AcaraBanner";

export default function DashboardAnggota() {
  const { profil, iuran, fotoProfil, showSample } = useAnggota();
  const sapaanNama = profil.nama.split("(")[0].trim().split(" ")[0] || profil.nama;

  return (
    <div className="kp-shell">
      <section className="kp-hero kd-glass" aria-label="Sapaan anggota">
        <div className="kp-text">
          <p className="kp-eyebrow">Dashboard Anggota</p>
          <h1 tabIndex={-1}>Halo, {sapaanNama}</h1>
          <p className="kp-muted">
            {profil.jenis === "Bike" ? "Driver Online R2" : "Driver Online R4"} ·{" "}
            <span className="kp-id">{profil.id}</span>
          </p>
          {profil.jabatan && <span className="kc-jabatan">{profil.jabatan}</span>}
          <div className="kp-actions">
            {iuran?.perluReminder ? (
              <Link href="/anggota/bayar" className="kg-control" data-tone="pink">
                💳 Bayar {iuran.currentMonthLabel}
              </Link>
            ) : (
              <Link href="/anggota/iuran" className="kg-control" data-tone="blue">
                📅 Cek iuran
              </Link>
            )}
            <Link href="/anggota/profil" className="kg-control" data-tone="silver">
              {fotoProfil ? "Ganti foto profil" : "Unggah foto profil"}
            </Link>
          </div>
        </div>

        <div className="kp-stage">
          {showSample ? (
            <figure className="kc-sample-portrait">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/images/demo-foto-anggota-pexels.jpg" alt="Potret stok untuk contoh tampilan" width={720} height={900} />
              <figcaption>Foto contoh · Bukan anggota</figcaption>
            </figure>
          ) : fotoProfil ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={fotoProfil}
              alt={`Foto profil ${profil.nama}`}
              className="kp-portrait"
            />
          ) : (
            <Link
              href="/anggota/profil"
              className="kp-stage-empty"
              aria-label="Unggah foto profil di tab Profil"
            >
              <span className="kp-stage-icon" aria-hidden="true">📷</span>
              <span className="kp-stage-cta">Unggah foto profil</span>
              <span className="kp-stage-hint">PNG transparan paling rapi</span>
            </Link>
          )}
        </div>
      </section>

      <AcaraBanner />

      <div className="kp-grid" aria-label="Ringkasan iuran">
        <div className="kd-glass kp-stat">
          <span className="kp-label">Iuran bulan ini</span>
          <strong className="kp-value">
            {iuran ? formatRupiah(iuran.nominalIuran) : "—"}
          </strong>
        </div>
        <div className="kd-glass kp-stat">
          <span className="kp-label">Status</span>
          <strong
            className="kp-value"
            data-state={iuran && !iuran.perluReminder ? "ok" : "warn"}
          >
            {iuran
              ? iuran.perluReminder
                ? "Belum bayar"
                : "Lunas"
              : "—"}
          </strong>
        </div>
        <div className="kd-glass kp-stat">
          <span className="kp-label">Keanggotaan</span>
          <strong className="kp-value" data-state="ok">
            {profil.status}
          </strong>
        </div>
      </div>

      <div className="kp-links" aria-label="Akses cepat">
        <Link href="/anggota/kartu" className="kg-control" data-tone="blue">
          🪪 Buka Kartu
        </Link>
        <Link href="/anggota/riwayat" className="kg-control" data-tone="blue">
          📜 Riwayat
        </Link>
      </div>
    </div>
  );
}
