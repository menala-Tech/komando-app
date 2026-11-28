"use client";

import { Suspense, useEffect, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import Image from "next/image";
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
  const ktpRef = useRef<HTMLInputElement>(null);
  const selfieRef = useRef<HTMLInputElement>(null);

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
    if (!fotoKtp) {
      setErr("Foto KTP wajib diunggah");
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
      fotoKtpDataUrl: fotoKtp,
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
        <Image
          src="/logo-bersama.jpg"
          alt="Komando Batam"
          width={400}
          height={120}
          className="kc-access-banner"
          priority
        />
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
            <label>
              <span>Password baru (min 8 karakter)</span>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                minLength={8}
                maxLength={64}
                required
                autoComplete="new-password"
              />
            </label>
            <label>
              <span>Konfirmasi password</span>
              <input
                type="password"
                value={password2}
                onChange={(e) => setPassword2(e.target.value)}
                minLength={8}
                maxLength={64}
                required
                autoComplete="new-password"
              />
            </label>
          </div>

          <div className="kc-foto-pair">
            <FotoPicker
              label="Foto KTP"
              hint="PNG/JPEG, max 5 MB"
              preview={fotoKtp}
              onPick={() => ktpRef.current?.click()}
              inputRef={ktpRef}
              onChange={(e) => pickFoto(e, setFotoKtp, "Foto KTP")}
            />
            <FotoPicker
              label="Foto Selfie"
              hint="Pegang KTP, wajah jelas"
              preview={fotoSelfie}
              onPick={() => selfieRef.current?.click()}
              inputRef={selfieRef}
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
            Data NIK, KTP, dan selfie disimpan privat di Drive Komando — hanya
            admin yang dapat mengakses untuk verifikasi.
          </p>
        </form>
      </section>
    </main>
  );
}

function FotoPicker({
  label,
  hint,
  preview,
  onPick,
  inputRef,
  onChange,
}: {
  label: string;
  hint: string;
  preview: string | null;
  onPick: () => void;
  inputRef: React.RefObject<HTMLInputElement | null>;
  onChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
}) {
  return (
    <div className="kc-foto-picker">
      <span className="kc-foto-label">{label}</span>
      <button
        type="button"
        onClick={onPick}
        className="kc-foto-slot"
        aria-label={`Unggah ${label}`}
      >
        {preview ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={preview} alt={`${label} preview`} />
        ) : (
          <span className="kc-foto-plus">+ Unggah</span>
        )}
      </button>
      <input
        ref={inputRef}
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
