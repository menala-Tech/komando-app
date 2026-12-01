"use client";

import { Suspense, useEffect, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { Eye, EyeOff } from "lucide-react";
import KomandoSharedLogos from "../KomandoSharedLogos";
import {
  cekTokenDaftar,
  daftar,
  type TokenDaftarInfo,
} from "@/lib/gas";
import { readAndValidateFoto } from "@/lib/foto-profil";

import "./form.css";

function DaftarInner() {
  const router = useRouter();
  const sp = useSearchParams();
  const token = sp.get("token") || "";
  const [info, setInfo] = useState<TokenDaftarInfo | null>(null);
  const [tokenErr, setTokenErr] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const [nik, setNik] = useState("");
  const [alamat, setAlamat] = useState("");
  const [tglLahir, setTglLahir] = useState("");
  const [plat, setPlat] = useState("");
  const [password, setPassword] = useState("");
  const [password2, setPassword2] = useState("");
  const [fotoKtp, setFotoKtp] = useState<string | null>(null);
  const [fotoSelfie, setFotoSelfie] = useState<string | null>(null);
  const ktpCamRef = useRef<HTMLInputElement>(null);
  const ktpGalRef = useRef<HTMLInputElement>(null);
  const selfieCamRef = useRef<HTMLInputElement>(null);
  const selfieGalRef = useRef<HTMLInputElement>(null);

  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  useEffect(() => {
    if (!token) {
      setTokenErr(
        "Token pendaftaran tidak ditemukan di URL. Mohon buka ulang tautan dari admin.",
      );
      setLoading(false);
      return;
    }
    cekTokenDaftar(token).then((r) => {
      setLoading(false);
      if (!r.ok || !r.data) {
        setTokenErr(r.error || "Token tidak valid");
        return;
      }
      setInfo(r.data);
    });
  }, [token]);

  async function pickFoto(
    e: React.ChangeEvent<HTMLInputElement>,
    setter: (s: string | null) => void,
    label: string,
  ) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    const r = await readAndValidateFoto(file);
    if (!r.ok) {
      setErr(`${label}: ${r.error.message}`);
      return;
    }
    setErr(null);
    setter(r.dataUrl);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setErr(null);
    if (!info) return;
    if (password !== password2) {
      setErr("Konfirmasi password tidak cocok");
      return;
    }
    if (password.length < 8) {
      setErr("Password minimal 8 karakter");
      return;
    }
    if (!fotoSelfie) {
      setErr("Foto Selfie wajib diunggah");
      return;
    }
    setBusy(true);
    const r = await daftar({
      token,
      nik: nik.trim(),
      alamat: alamat.trim(),
      tglLahir: tglLahir.trim(),
      plat: plat.trim().toUpperCase(),
      password,
      fotoKtpDataUrl: fotoKtp ?? undefined,
      fotoSelfieDataUrl: fotoSelfie,
    });
    setBusy(false);
    if (!r.ok || !r.data) {
      setErr(r.error || "Gagal mendaftar");
      return;
    }
    try {
      localStorage.setItem("komando_session", r.data.sessionToken);
      localStorage.setItem("komando_id", r.data.idAnggota);
      localStorage.setItem("komando_role", r.data.role);
      localStorage.setItem("komando_jenis", r.data.jenis);
    } catch {}
    router.push("/anggota");
  }

  if (loading) {
    return (
      <main className="kc-shell">
        <section className="kc-page kc-access-page">
          <p style={{ textAlign: "center", padding: 24 }}>Memverifikasi tautan…</p>
        </section>
      </main>
    );
  }

  if (tokenErr || !info) {
    return (
      <main className="kc-shell">
        <section className="kc-page kc-access-page">
          <header className="kc-page-head">
            <p className="kc-kicker">Pendaftaran anggota</p>
            <h1>Tautan tidak dapat digunakan</h1>
            <p>{tokenErr}</p>
          </header>
          <div className="kc-actions">
            <Link href="/minta-akses" className="kc-role-button">
              Minta akses baru
            </Link>
            <Link href="/login" className="kc-role-button">
              Kembali ke Login
            </Link>
          </div>
        </section>
      </main>
    );
  }

  return (
    <main className="kc-shell">
      <section className="kc-page kc-access-page">
        <div className="kc-co-brand kc-role-brand">
          <div className="kc-wordmark">KOMANDO</div>
          <KomandoSharedLogos compact />
        </div>
        <header className="kc-page-head">
          <p className="kc-kicker">Pendaftaran anggota</p>
          <h1>Lengkapi Data Anda</h1>
          <p>
            Halo <strong>{info.nama}</strong>, silakan lengkapi data pendaftaran
            sebagai calon anggota {info.jenis === "Bike" ? "R2 · Motor" : "R4 · Mobil"}.
          </p>
        </header>

        <form onSubmit={handleSubmit} className="kc-panel">
          <div className="kc-form">
            <label>
              <span>NIK (16 digit KTP)</span>
              <input
                type="text"
                value={nik}
                onChange={(e) => setNik(e.target.value.replace(/[^0-9]/g, ""))}
                inputMode="numeric"
                minLength={16}
                maxLength={16}
                pattern="[0-9]{16}"
                required
                placeholder="3171xxxxxxxxxxxx"
              />
            </label>
            <label>
              <span>Alamat</span>
              <input
                type="text"
                value={alamat}
                onChange={(e) => setAlamat(e.target.value)}
                required
                maxLength={200}
                placeholder="Alamat domisili"
              />
            </label>
            <label>
              <span>Tanggal lahir</span>
              <input
                type="date"
                value={tglLahir}
                onChange={(e) => setTglLahir(e.target.value)}
                required
              />
            </label>
            <label>
              <span>{info.jenis === "Bike" ? "Plat Motor" : "Plat Mobil"}</span>
              <input
                type="text"
                value={plat}
                onChange={(e) => setPlat(e.target.value.toUpperCase())}
                required
                maxLength={20}
                placeholder="BP 1234 XY"
              />
            </label>
            <PasswordField id="daftar-password" label="Password baru (min 8 karakter)" value={password} onChange={setPassword} />
            <PasswordField id="daftar-confirm" label="Konfirmasi password" value={password2} onChange={setPassword2} />
          </div>

          <div className="kc-foto-pair">
            <FotoPicker
              label="Foto KTP (opsional)"
              hint="Kamera belakang untuk KTP"
              preview={fotoKtp}
              cameraRef={ktpCamRef}
              galeriRef={ktpGalRef}
              capture="environment"
              onChange={(e) => pickFoto(e, setFotoKtp, "Foto KTP")}
            />
            <FotoPicker
              label="Foto Selfie"
              hint="Kamera depan, wajah jelas"
              preview={fotoSelfie}
              cameraRef={selfieCamRef}
              galeriRef={selfieGalRef}
              capture="user"
              onChange={(e) => pickFoto(e, setFotoSelfie, "Foto Selfie")}
            />
          </div>

          {err && (
            <div role="alert" className="kc-alert" data-tone="danger">
              {err}
            </div>
          )}

          <div className="kc-actions">
            <button
              type="submit"
              className="kc-role-button"
              data-tone="green"
              disabled={busy}
            >
              {busy ? "Mendaftar…" : "Daftar & Masuk"}
            </button>
            <Link href="/login" className="kc-role-button">
              Batal
            </Link>
          </div>
          <p className="kc-hint">
            Gunakan password khusus Komando. Password tersimpan sebagai teks
            di spreadsheet KOMANDO_MASTER yang dapat dibaca lewat tautan.
          </p>
        </form>
      </section>
    </main>
  );
}

function PasswordField({ id, label, value, onChange }: {
  id: string; label: string; value: string; onChange: (value: string) => void;
}) {
  const [visible, setVisible] = useState(false);
  return (
    <div className="kc-password-field">
      <label htmlFor={id}>{label}</label>
      <div>
        <input id={id} type={visible ? "text" : "password"} value={value}
          onChange={(event) => onChange(event.target.value)} minLength={8} maxLength={64}
          autoComplete="new-password" required />
        <button type="button" aria-label={`${visible ? "Sembunyikan" : "Lihat"} ${label.toLowerCase()}`}
          aria-controls={id} onClick={() => setVisible(!visible)}>
          {visible ? <EyeOff aria-hidden="true" /> : <Eye aria-hidden="true" />}
        </button>
      </div>
    </div>
  );
}

function FotoPicker({
  label,
  hint,
  preview,
  cameraRef,
  galeriRef,
  capture,
  onChange,
}: {
  label: string;
  hint: string;
  preview: string | null;
  cameraRef: React.RefObject<HTMLInputElement | null>;
  galeriRef: React.RefObject<HTMLInputElement | null>;
  capture: "environment" | "user";
  onChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
}) {
  return (
    <div className="kc-foto-picker">
      <span className="kc-foto-label">{label}</span>
      <div className="kc-foto-slot" aria-label={`Pratinjau ${label}`}>
        {preview ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={preview} alt={`${label} preview`} />
        ) : (
          <span className="kc-foto-plus">Belum ada foto</span>
        )}
      </div>
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 6, marginTop: 6 }}>
        <button type="button" className="kc-role-button" onClick={() => cameraRef.current?.click()}>
          📷 Kamera
        </button>
        <button type="button" className="kc-role-button" onClick={() => galeriRef.current?.click()}>
          🖼️ Galeri
        </button>
      </div>
      <input
        ref={cameraRef}
        type="file"
        accept="image/*"
        capture={capture}
        onChange={onChange}
        style={{ display: "none" }}
      />
      <input
        ref={galeriRef}
        type="file"
        accept="image/png,image/webp,image/jpeg"
        onChange={onChange}
        style={{ display: "none" }}
      />
      <span className="kc-foto-hint">{hint}</span>
    </div>
  );
}

export default function DaftarPage() {
  return (
    <Suspense fallback={<main className="kc-shell"><p style={{padding:24,textAlign:"center"}}>Memuat…</p></main>}>
      <DaftarInner />
    </Suspense>
  );
}
