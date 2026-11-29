"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import { UserRound } from "lucide-react";
import { useAnggota } from "../layout";
import {
  clearFotoProfilLocal,
  readAndValidateFoto,
  setFotoProfilLocal,
} from "@/lib/foto-profil";
import { uploadFotoProfil, hapusFotoProfil } from "@/lib/gas";

export default function ProfilPage() {
  const { profil, logout, fotoProfil, setFotoProfil, showSample } = useAnggota();
  const isBike = profil.jenis === "Bike";
  const fileRef = useRef<HTMLInputElement>(null);
  const [status, setStatus] = useState<string>(
    "Foto profil disimpan privat di Drive Komando. Hanya kamu yang bisa melihat atau mengganti.",
  );
  const [busy, setBusy] = useState(false);

  async function handlePick(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setBusy(true);
    setStatus("Memeriksa foto…");
    const prev = fotoProfil;
    const result = await readAndValidateFoto(file);
    if (!result.ok) {
      setStatus(result.error.message + " Foto lama dipertahankan.");
      setFotoProfil(prev);
      setBusy(false);
      return;
    }
    const token = localStorage.getItem("komando_session");
    if (!token) {
      setStatus("Sesi tidak ditemukan. Silakan login ulang.");
      setFotoProfil(prev);
      setBusy(false);
      return;
    }
    setStatus("Mengunggah ke Drive privat…");
    const r = await uploadFotoProfil(token, result.dataUrl);
    if (!r.ok) {
      setStatus(`Gagal unggah: ${r.error || "unknown"}. Foto lama dipertahankan.`);
      setFotoProfil(prev);
      setBusy(false);
      return;
    }
    setFotoProfilLocal(profil.id, result.dataUrl); // cache local
    setFotoProfil(result.dataUrl);
    setStatus(
      `Tersimpan privat · ${result.width}×${result.height}px · ${Math.round(result.bytes / 1024)} KB`,
    );
    setBusy(false);
  }

  async function handleRemove() {
    const prev = fotoProfil;
    setBusy(true);
    setStatus("Menghapus foto…");
    const token = localStorage.getItem("komando_session");
    if (!token) {
      setStatus("Sesi tidak ditemukan.");
      setBusy(false);
      return;
    }
    const r = await hapusFotoProfil(token);
    if (!r.ok) {
      setStatus(`Gagal hapus: ${r.error || "unknown"}. Foto lama dipertahankan.`);
      setFotoProfil(prev);
      setBusy(false);
      return;
    }
    clearFotoProfilLocal(profil.id);
    setFotoProfil(null);
    setStatus("Foto dihapus dari Drive dan perangkat ini.");
    setBusy(false);
  }

  return (
    <div className="kp-shell kc-profile-page">
      <header className="kp-hero kc-profile-head">
        <div className="kp-text">
          <p className="kp-eyebrow">Profil Anggota</p>
          <h1>{profil.nama}</h1>
          {profil.jabatan && <span className="kc-jabatan">{profil.jabatan}</span>}
          <p className="kp-muted">
            {isBike ? "Driver Online R2" : "Driver Online R4"} ·{" "}
            <span className="kp-id">{profil.id}</span>
          </p>
        </div>
        <div className="kp-stage">
          {fotoProfil ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={fotoProfil}
              alt={"Foto profil " + profil.nama}
              className="kp-portrait"
              onError={() => {
                // Foto gagal dimuat — jatuhkan ke state kosong, tombol unggah
                // di bawah tetap aktif. Backend tidak disentuh.
                setFotoProfil(null);
              }}
            />
          ) : showSample ? (
            <figure className="kc-sample-portrait">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/images/demo-foto-anggota-pexels.jpg" alt="Potret stok untuk contoh tampilan" width={720} height={900} />
              <figcaption>Foto contoh · Bukan anggota</figcaption>
            </figure>
          ) : (
            <div className="kc-profile-no-photo" role="status">
              <UserRound size={26} aria-hidden="true" strokeWidth={1.4} />
              <span>
                Belum ada foto profil.<br />
                Gunakan tombol <strong>Unggah foto profil</strong> di bawah.
              </span>
            </div>
          )}
        </div>
      </header>

      <div className="kc-profile-sections">
        <div>
          <Section title="Foto Profil">
            <div className="kp-foto-card">
              <input
                ref={fileRef}
                type="file"
                id="kp-upload"
                accept="image/png,image/webp,image/jpeg"
                onChange={handlePick}
                style={{ display: "none" }}
              />
              <button
                type="button"
                className="kg-control"
                data-tone="pink"
                onClick={() => fileRef.current?.click()}
                disabled={busy}
                style={{ width: "100%" }}
                aria-describedby="kp-foto-status"
              >
                {busy
                  ? "Memproses…"
                  : fotoProfil
                    ? "🖼️ Ganti foto profil"
                    : "📷 Unggah foto profil"}
              </button>
              {fotoProfil && (
                <button
                  type="button"
                  className="kg-control"
                  data-tone="silver"
                  onClick={handleRemove}
                  disabled={busy}
                  style={{ width: "100%", marginTop: 8 }}
                >
                  Hapus foto
                </button>
              )}
              <output
                id="kp-foto-status"
                aria-live="polite"
                className="kp-foto-status"
              >
                {status}
              </output>
              <p className="kp-foto-hint">
                PNG/WebP transparan tampil tanpa bingkai. JPG tampil di atas glow
                aurora. Batas 5 MB. Kartu Anggota &amp; QR tidak terpengaruh.
              </p>
            </div>
          </Section>

          <Section title="Keamanan">
            <ActionRow label="🔒 Ganti Password" disabled note="phase berikutnya" />
          </Section>

          <Section title="Lainnya">
            <Link href="/anggota/pengurus" className="kg-control">Ruang Pengurus</Link>
            <button
              type="button"
              onClick={logout}
              className="kg-control"
              data-tone="danger"
              style={{ width: "100%" }}
            >
              🚪 Logout
            </button>
            <ActionRow
              label="⚠️ Pengunduran Diri"
              danger
              disabled
              note="phase berikutnya"
            />
          </Section>
        </div>
        <Section title="Data Diri">
          <Row label="NIK" value={profil.nik} />
          <Row label="WA" value={profil.wa} />
          <Row label="Alamat" value={profil.alamat || "—"} />
          <Row
            label={isBike ? "Plat Motor" : "Plat Mobil"}
            value={profil.plat || "—"}
          />
          <Row label="Tgl Lahir" value={profil.tglLahir || "—"} />
          <Row label="Status" value={profil.status} />
          <Row label="Role" value={profil.role.toUpperCase()} />
        </Section>
      </div>
    </div>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div style={{ marginBottom: 20 }}>
      <h2
        style={{
          fontSize: 12,
          textTransform: "uppercase",
          letterSpacing: "0.06em",
          color: "var(--muted)",
          fontWeight: 600,
          marginBottom: 8,
        }}
      >
        {title}
      </h2>
      <div>{children}</div>
    </div>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="kc-profile-row"
      style={{
        padding: 12,
        background: "var(--surface)",
        borderRadius: 10,
        marginBottom: 6,
        border: "1px solid var(--border)",
        display: "flex",
        justifyContent: "space-between",
        alignItems: "center",
        fontSize: 12,
      }}
    >
      <span style={{ color: "var(--muted)" }}>{label}</span>
      <strong>{value}</strong>
    </div>
  );
}

function ActionRow({
  label,
  danger,
  disabled,
  note,
}: {
  label: string;
  danger?: boolean;
  disabled?: boolean;
  note?: string;
}) {
  return (
    <div
      style={{
        padding: 12,
        background: "var(--surface)",
        borderRadius: 10,
        marginBottom: 6,
        marginTop: 6,
        border: `1px solid ${danger ? "var(--bad)" : "var(--border)"}`,
        display: "flex",
        justifyContent: "space-between",
        alignItems: "center",
        fontSize: 12,
        opacity: disabled ? 0.6 : 1,
        color: danger ? "var(--bad)" : "var(--fg)",
        cursor: disabled ? "default" : "pointer",
      }}
    >
      <span>{label}</span>
      <span style={{ fontSize: 10, color: "var(--muted)" }}>
        {note || "›"}
      </span>
    </div>
  );
}
