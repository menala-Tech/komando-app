"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import { getConfig, login, type Config } from "@/lib/gas";

import "./login-layout.css";

const loginLogos = [
  { file: "media-center-komando", label: "Media Center Komando", wide: true },
  { file: "komando-r2", label: "Komando R2", wide: false },
  { file: "komando-r4", label: "Komando R4", wide: false },
  { file: "ir-lawyers", label: "IR Lawyers", wide: true },
  { file: "srikandi-komando", label: "Srikandi Komando", wide: false },
  { file: "komando-peduli", label: "Komando Peduli", wide: false },
  { file: "satgas-komando", label: "Satgas Komando", wide: false },
];

export default function LoginPage() {
  const router = useRouter();
  const [config, setConfig] = useState<Config | null>(null);
  const [idAnggota, setIdAnggota] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  useEffect(() => {
    getConfig().then((r) => {
      if (r.ok && r.data) setConfig(r.data);
    });
  }, []);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setErr(null);
    setLoading(true);
    try {
      const r = await login(idAnggota.trim().toUpperCase(), password);
      if (!r.ok || !r.data) {
        setErr(r.error || "Login gagal");
        setLoading(false);
        return;
      }
      try {
        localStorage.setItem("komando_session", r.data.sessionToken);
        localStorage.setItem("komando_id", r.data.idAnggota);
        localStorage.setItem("komando_role", r.data.role);
        localStorage.setItem("komando_jenis", r.data.jenis);
      } catch {
        /* storage blocked, continue anyway */
      }
      if (r.data.role === "admin") router.push("/admin");
      else if (r.data.role === "ketua") router.push("/ketua");
      else {
        const tujuan = new URLSearchParams(window.location.search).get("tujuan");
        router.push(tujuan === "pengurus" ? "/anggota/pengurus" : "/anggota");
      }
    } catch (e) {
      setErr(String(e instanceof Error ? e.message : e));
      setLoading(false);
    }
  }

  const namaKetua = config?.namaKetua || "Feryandi Tarigan, S.H";
  const jabatanKetua = config?.jabatanKetua || "Ketua Umum KOMANDO";
  const noAdmin = config?.noAdminUtama || "";

  return (
    <main className="komando-login-bg">
      <div className="komando-starfield" />

      {/* Mobile-only: ketua badge top-right */}
      <div className="komando-ketua-badge komando-preview-badge">
        <div
          className="relative overflow-hidden flex-shrink-0"
          style={{
            width: 42,
            height: 42,
            borderRadius: "50%",
            border: "2px solid var(--gold)",
            boxShadow: "0 0 0 1px var(--red)",
          }}
        >
          <Image
            src="/ketua.jpg"
            alt=""
            fill
            sizes="42px"
            className="object-cover"
            style={{ objectPosition: "50% 20%" }}
            priority
          />
        </div>
        <div className="leading-tight">
          <div
            className="font-bold text-[10px] whitespace-nowrap"
            style={{
              color: "var(--gold)",
              fontFamily: "var(--font-space-grotesk), sans-serif",
            }}
          >
            {namaKetua.toUpperCase()}
          </div>
          <div
            className="text-[8px] whitespace-nowrap"
            style={{
              color: "rgba(251,244,225,0.75)",
              letterSpacing: "0.05em",
            }}
          >
            {jabatanKetua.toUpperCase()}
          </div>
        </div>
      </div>

      <div className="komando-preview-layout">
        <div className="komando-preview-column">
          <div className="komando-preview-logo-strip" role="group" aria-label="Logo divisi Komando Batam">
            {loginLogos.map(({ file, label, wide }) => (
              <Image
                key={file}
                src={`/images/komando-login/${file}.png`}
                alt={label}
                width={512}
                height={512}
                loading="eager"
                unoptimized
                className={wide ? `komando-preview-logo komando-preview-logo-wide` : "komando-preview-logo"}
              />
            ))}
          </div>

          {/* Wordmark */}
          <div className="komando-login-mark">
            <h1 className="komando-login-mark-title">KOMANDO</h1>
            <p className="komando-login-mark-city">BATAM</p>
          </div>

          {/* Motto as live text, without a background panel */}
          <div className="komando-preview-motto">
            <p className="komando-preview-motto-quote">Tidak Harus Sedarah Untuk Bersaudara</p>
            <p className="komando-preview-motto-call">SALAM SATU ASPAL</p>
          </div>

          {/* Form glass */}
          <form
            onSubmit={handleSubmit}
            className="komando-glass mt-4 p-4 w-full"
            style={{ maxWidth: 360 }}
          >
            <input
              className="komando-glass-input"
              placeholder="ID Anggota (K-2611-0042)"
              value={idAnggota}
              onChange={(e) => setIdAnggota(e.target.value)}
              autoComplete="username"
              autoCapitalize="characters"
              required
            />
            <input
              className="komando-glass-input mt-2"
              placeholder="Password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoComplete="current-password"
              required
            />
            <button
              type="submit"
              className="komando-btn-gold mt-3"
              disabled={loading}
            >
              {loading ? "Memeriksa..." : "MASUK"}
            </button>
            {err && (
              <div
                className="mt-2 text-center text-[11px] kc-login-error"
                
              >
                {err}
              </div>
            )}
            <div
              className="mt-3 text-center text-[10px]"
              style={{ color: "rgba(251,244,225,0.6)" }}
            >
              Lupa password?{" "}
              {noAdmin ? (
                <a
                  href={`https://wa.me/${noAdmin}?text=${encodeURIComponent(
                    "Halo admin, saya lupa password KOMANDO. Mohon bantu reset.",
                  )}`}
                  target="_blank"
                  rel="noreferrer"
                  className="underline"
                  style={{ color: "var(--gold)" }}
                >
                  Hubungi admin via WA
                </a>
              ) : (
                <span>Hubungi admin via WA</span>
              )}
            </div>
          </form>

          <div
            className="text-center mt-4 text-[10px] kc-login-footer"
            
          >
            Belum punya akun?{" "}
            <a
              href="/minta-akses"
              className="underline"
            >
              Minta akses daftar
            </a>
          </div>

          <div
            className="mt-6 text-center text-[9px] kc-login-footer"
            
          >
            KOMANDO BATAM © 2026 · v1.0
          </div>
        </div>

        {/* Desktop-only portrait; lettering is part of the PNG. */}
        <figure className="komando-preview-portrait">
          <Image
            src="/images/ketua-umum-komando-dengan-nama.png"
            alt="Feryandi Tarigan, S.H., Ketua Umum Komando"
            width={340}
            height={510}
            className="komando-preview-portrait-image"
            priority
          />
        </figure>
      </div>
    </main>
  );
}
