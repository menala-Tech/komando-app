"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import { getConfig, login, type Config } from "@/lib/gas";
import KomandoSharedLogos from "../KomandoSharedLogos";

import "./login-layout.css";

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

  const noAdmin = config?.noAdminUtama || "";

  return (
    <main className="komando-login-bg">
      <div className="komando-starfield" />

      <div className="komando-preview-layout">
        <div className="komando-preview-column">
          <div className="komando-preview-brand">
            <div className="komando-login-mark">
              <h1 className="komando-login-mark-title">KOMANDO</h1>
              <p className="komando-login-mark-city">BATAM</p>
            </div>
            <KomandoSharedLogos compact />
          </div>

          <figure className="komando-preview-portrait">
            <Image
              src="/images/ketua-umum-komando-dengan-nama.png"
              alt="Feryandi Tarigan, S.H., Ketua Umum Komando"
              width={1016}
              height={1547}
              sizes="(min-width: 1080px) 390px, 132px"
              className="komando-preview-portrait-image"
              priority
            />
          </figure>

          {/* Motto as live text, without a background panel */}
          <div className="komando-preview-motto">
            <p className="komando-preview-motto-quote">Tidak Harus Sedarah Untuk Bersaudara</p>
            <p className="komando-preview-motto-call">SALAM SATU ASPAL</p>
          </div>

          {/* Form glass */}
          <form
            onSubmit={handleSubmit}
            className="komando-glass komando-login-form"
          >
            <input
              className="komando-glass-input"
              aria-label="ID Anggota"
              placeholder="ID Anggota (K-2611-0042)"
              value={idAnggota}
              onChange={(e) => setIdAnggota(e.target.value)}
              autoComplete="username"
              autoCapitalize="characters"
              required
            />
            <input
              className="komando-glass-input"
              aria-label="Password"
              placeholder="Password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoComplete="current-password"
              required
            />
            <button
              type="submit"
              className="komando-btn-gold"
              disabled={loading}
            >
              {loading ? "Memeriksa..." : "MASUK"}
            </button>
            {err && (
              <div
                className="kc-login-error" role="alert"
              >
                {err}
              </div>
            )}
            <div className="komando-login-help">
              Lupa password?{" "}
              {noAdmin ? (
                <a
                  href={`https://wa.me/${noAdmin}?text=${encodeURIComponent(
                    "Halo admin, saya lupa password KOMANDO. Mohon bantu reset.",
                  )}`}
                  target="_blank"
                  rel="noreferrer"
                >
                  Hubungi admin via WA
                </a>
              ) : (
                <span>Hubungi admin via WA</span>
              )}
            </div>
          </form>

          <div className="kc-login-footer">
            Belum punya akun?{" "}
            <a
              href="/minta-akses"
              className="underline"
            >
              Minta akses daftar
            </a>
          </div>

          <div className="kc-login-footer kc-login-copyright">
            KOMANDO BATAM © 2026 · v1.0
          </div>
        </div>

      </div>
    </main>
  );
}
