"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import KomandoSharedLogos from "../KomandoSharedLogos";
import { getConfig, mintaAkses, type Config } from "@/lib/gas";

import "../daftar/form.css";

export default function MintaAksesPage() {
  const [config, setConfig] = useState<Config | null>(null);
  const [nama, setNama] = useState("");
  const [wa, setWa] = useState("");
  const [jenis, setJenis] = useState<"Bike" | "Car">("Bike");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [sukses, setSukses] = useState<string | null>(null);

  useEffect(() => {
    getConfig().then((r) => {
      if (r.ok && r.data) setConfig(r.data);
    });
  }, []);

  const configuredAdmin = String(config?.noAdminUtama ?? "").trim();
  const noAdmin = /^62\d{8,13}$/.test(configuredAdmin) ? configuredAdmin : "";
  const waText = encodeURIComponent(
    `Halo Admin KOMANDO,\n\nSaya ${nama || "_____"} baru saja mengirim permintaan daftar via PWA (${jenis === "Bike" ? "R2" : "R4"}).\nMohon bantu review.\n\nTerima kasih 🙏`,
  );
  const waHref = noAdmin ? `https://wa.me/${noAdmin}?text=${waText}` : "#";

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setErr(null);
    setSukses(null);
    const trimNama = nama.trim();
    const trimWa = wa.replace(/[^0-9]/g, "");
    if (trimNama.length < 3) {
      setErr("Nama minimal 3 karakter");
      return;
    }
    if (trimWa.length < 10 || trimWa.length > 15) {
      setErr("Nomor WA tidak valid (10–15 digit tanpa spasi)");
      return;
    }
    setBusy(true);
    const r = await mintaAkses(trimNama, trimWa, jenis);
    setBusy(false);
    if (!r.ok) {
      setErr(r.error || "Gagal mengirim permintaan");
      return;
    }
    setSukses(
      r.data?.pesan ||
        "Permintaan terkirim. Admin akan menghubungi via WhatsApp untuk verifikasi.",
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
          <h1>Minta Akses</h1>
          <p>Isi data singkat di bawah. Admin akan menghubungi Anda via WhatsApp.</p>
        </header>

        {sukses ? (
          <div className="kc-panel" role="status" aria-live="polite">
            <h2>✅ Permintaan Terkirim</h2>
            <p>{sukses}</p>
            <div className="kc-actions">
              {noAdmin && (
                <a
                  href={waHref}
                  target="_blank"
                  rel="noreferrer"
                  className="kc-role-button"
                  data-tone="green"
                >
                  Konfirmasi ke Admin via WhatsApp
                </a>
              )}
              <Link href="/login" className="kc-role-button">
                Kembali ke Login
              </Link>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="kc-panel" aria-labelledby="minta-akses-title">
            <h2 id="minta-akses-title">Data calon anggota</h2>
            <div className="kc-form">
              <label>
                <span>Nama lengkap</span>
                <input
                  type="text"
                  value={nama}
                  onChange={(e) => setNama(e.target.value)}
                  placeholder="Nama sesuai KTP"
                  required
                  autoComplete="name"
                  minLength={3}
                  maxLength={64}
                />
              </label>
              <label>
                <span>Nomor WhatsApp</span>
                <input
                  type="tel"
                  value={wa}
                  onChange={(e) => setWa(e.target.value)}
                  placeholder="6281xxxxxxxxx"
                  required
                  autoComplete="tel"
                  inputMode="numeric"
                  pattern="[0-9]{10,15}"
                />
              </label>
              <fieldset className="kc-radiogroup">
                <legend>Jenis kendaraan</legend>
                <label className="kc-radio">
                  <input
                    type="radio"
                    name="jenis"
                    value="Bike"
                    checked={jenis === "Bike"}
                    onChange={() => setJenis("Bike")}
                  />
                  R2 · Motor
                </label>
                <label className="kc-radio">
                  <input
                    type="radio"
                    name="jenis"
                    value="Car"
                    checked={jenis === "Car"}
                    onChange={() => setJenis("Car")}
                  />
                  R4 · Mobil
                </label>
              </fieldset>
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
                {busy ? "Mengirim…" : "Kirim Permintaan"}
              </button>
              <Link href="/login" className="kc-role-button">
                Kembali ke Login
              </Link>
            </div>
            <p className="kc-hint">
              Data Anda hanya dipakai untuk verifikasi admin. Password dibuat
              setelah admin konfirmasi via WhatsApp.
            </p>
          </form>
        )}
      </section>
    </main>
  );
}
