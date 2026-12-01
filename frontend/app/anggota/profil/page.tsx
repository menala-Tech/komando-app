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
import {
  uploadFotoProfil,
  hapusFotoProfil,
  gantiPassword,
  pengunduranDiri,
} from "@/lib/gas";

export default function ProfilPage() {
  const { profil, logout, fotoProfil, setFotoProfil, showSample } = useAnggota();
  const isBike = profil.jenis === "Bike";
  const cameraRef = useRef<HTMLInputElement>(null);
  const galeriRef = useRef<HTMLInputElement>(null);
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
                ref={cameraRef}
                type="file"
                accept="image/*"
                capture="user"
                onChange={handlePick}
                style={{ display: "none" }}
              />
              <input
                ref={galeriRef}
                type="file"
                accept="image/png,image/webp,image/jpeg"
                onChange={handlePick}
                style={{ display: "none" }}
              />
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
                <button
                  type="button"
                  className="kg-control"
                  data-tone="pink"
                  onClick={() => cameraRef.current?.click()}
                  disabled={busy}
                  aria-describedby="kp-foto-status"
                >
                  {busy ? "…" : "📷 Ambil selfie"}
                </button>
                <button
                  type="button"
                  className="kg-control"
                  data-tone="silver"
                  onClick={() => galeriRef.current?.click()}
                  disabled={busy}
                >
                  🖼️ Dari galeri
                </button>
              </div>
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
            <GantiPasswordPanel />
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
            <PengunduranDiriPanel onDone={logout} />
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

function GantiPasswordPanel() {
  const [open, setOpen] = useState(false);
  const [oldPw, setOldPw] = useState("");
  const [newPw, setNewPw] = useState("");
  const [confirmPw, setConfirmPw] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);

  function reset() {
    setOldPw(""); setNewPw(""); setConfirmPw(""); setMsg(null);
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!oldPw) { setMsg("❌ Masukkan password lama."); return; }
    if (newPw.length < 6) { setMsg("❌ Password baru minimal 6 karakter."); return; }
    if (newPw !== confirmPw) { setMsg("❌ Konfirmasi password tidak cocok."); return; }
    const token = localStorage.getItem("komando_session");
    if (!token) { setMsg("❌ Sesi tidak ditemukan."); return; }
    setBusy(true); setMsg("Memproses…");
    const r = await gantiPassword(token, oldPw, newPw);
    setBusy(false);
    if (!r.ok) { setMsg(`❌ ${r.error || "Gagal ganti password"}`); return; }
    setMsg("✅ Password berhasil diganti. Sesi lain dinonaktifkan.");
    setOldPw(""); setNewPw(""); setConfirmPw("");
  }

  if (!open) {
    return (
      <button
        type="button"
        onClick={() => { reset(); setOpen(true); }}
        className="kg-control"
        style={{ width: "100%" }}
      >
        🔒 Ganti Password
      </button>
    );
  }

  const inputStyle: React.CSSProperties = {
    padding: 10, borderRadius: 10, background: "var(--surface)",
    color: "var(--fg)", border: "1px solid var(--border)", fontSize: 13,
  };

  return (
    <form onSubmit={submit} className="kd-glass" style={{ padding: 12, display: "grid", gap: 8, marginTop: 6 }}>
      <label style={{ display: "grid", gap: 4, fontSize: 12 }}>
        <span className="kp-label">Password lama</span>
        <input type="password" autoComplete="current-password" value={oldPw}
          onChange={(e) => setOldPw(e.target.value)} style={inputStyle} />
      </label>
      <label style={{ display: "grid", gap: 4, fontSize: 12 }}>
        <span className="kp-label">Password baru</span>
        <input type="password" autoComplete="new-password" minLength={6} value={newPw}
          onChange={(e) => setNewPw(e.target.value)} style={inputStyle} />
      </label>
      <label style={{ display: "grid", gap: 4, fontSize: 12 }}>
        <span className="kp-label">Konfirmasi password baru</span>
        <input type="password" autoComplete="new-password" minLength={6} value={confirmPw}
          onChange={(e) => setConfirmPw(e.target.value)} style={inputStyle} />
      </label>
      {msg && (
        <p role="status" aria-live="polite" style={{ fontSize: 12, color: "var(--muted)", margin: 0 }}>
          {msg}
        </p>
      )}
      <div style={{ display: "flex", gap: 8 }}>
        <button type="submit" className="kg-control" data-tone="pink" disabled={busy} style={{ flex: 1 }}>
          {busy ? "Memproses…" : "Simpan"}
        </button>
        <button type="button" className="kg-control" data-tone="silver"
          onClick={() => { reset(); setOpen(false); }} disabled={busy} style={{ flex: 1 }}>
          Batal
        </button>
      </div>
    </form>
  );
}

function PengunduranDiriPanel({ onDone }: { onDone: () => void }) {
  const [open, setOpen] = useState(false);
  const [alasan, setAlasan] = useState("");
  const [konfirmasi, setKonfirmasi] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (alasan.trim().length < 10) { setMsg("❌ Alasan minimal 10 karakter."); return; }
    if (konfirmasi !== "KELUAR") { setMsg('❌ Ketik "KELUAR" untuk konfirmasi.'); return; }
    const token = localStorage.getItem("komando_session");
    if (!token) { setMsg("❌ Sesi tidak ditemukan."); return; }
    setBusy(true); setMsg("Memproses pengunduran…");
    const r = await pengunduranDiri(token, alasan.trim());
    setBusy(false);
    if (!r.ok || !r.data) { setMsg(`❌ ${r.error || "Gagal"}`); return; }
    setMsg("✅ Status diubah ke KELUAR. Sampai jumpa 🙏");
    if (r.data.waUrl) {
      window.open(r.data.waUrl, "_blank", "noopener,noreferrer");
    }
    setTimeout(onDone, 1200);
  }

  if (!open) {
    return (
      <button
        type="button"
        onClick={() => { setAlasan(""); setKonfirmasi(""); setMsg(null); setOpen(true); }}
        className="kg-control"
        data-tone="danger"
        style={{ width: "100%", marginTop: 6 }}
      >
        ⚠️ Pengunduran Diri
      </button>
    );
  }

  const inputStyle: React.CSSProperties = {
    padding: 10, borderRadius: 10, background: "var(--surface)",
    color: "var(--fg)", border: "1px solid var(--border)", fontSize: 13,
  };

  return (
    <form onSubmit={submit} className="kd-glass"
      style={{ padding: 12, display: "grid", gap: 8, marginTop: 6, borderColor: "var(--bad)" }}>
      <p style={{ fontSize: 12, color: "var(--muted)", margin: 0 }}>
        Status akun akan diubah ke <strong>KELUAR</strong> dan sesi ini akan dicabut.
        Akun yang sudah KELUAR tidak bisa login. Hubungi admin bila ingin aktif kembali.
      </p>
      <label style={{ display: "grid", gap: 4, fontSize: 12 }}>
        <span className="kp-label">Alasan (minimal 10 karakter)</span>
        <textarea rows={3} maxLength={500} value={alasan}
          onChange={(e) => setAlasan(e.target.value)} style={inputStyle} />
      </label>
      <label style={{ display: "grid", gap: 4, fontSize: 12 }}>
        <span className="kp-label">Ketik <code>KELUAR</code> untuk konfirmasi</span>
        <input type="text" value={konfirmasi}
          onChange={(e) => setKonfirmasi(e.target.value)} style={inputStyle}
          autoComplete="off" />
      </label>
      {msg && (
        <p role="status" aria-live="polite" style={{ fontSize: 12, color: "var(--muted)", margin: 0 }}>
          {msg}
        </p>
      )}
      <div style={{ display: "flex", gap: 8 }}>
        <button type="submit" className="kg-control" data-tone="danger" disabled={busy} style={{ flex: 1 }}>
          {busy ? "Memproses…" : "Konfirmasi keluar"}
        </button>
        <button type="button" className="kg-control" data-tone="silver"
          onClick={() => setOpen(false)} disabled={busy} style={{ flex: 1 }}>
          Batal
        </button>
      </div>
    </form>
  );
}
