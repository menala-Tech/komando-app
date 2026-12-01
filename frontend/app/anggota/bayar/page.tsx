"use client";

import { useEffect, useRef, useState } from "react";
import { useAnggota } from "../layout";
import { readAndValidateFoto } from "@/lib/foto-profil";
import { uploadBukti, getConfig, type Config } from "@/lib/gas";
import { formatRupiah, parseRupiah } from "@/lib/utils";

const NOMINAL_MIN_FALLBACK = 20000;
const NOMINAL_MAKS_FALLBACK = 50000;

export default function BayarPage() {
  const { iuran, profil } = useAnggota();
  const [config, setConfig] = useState<Config | null>(null);
  useEffect(() => {
    getConfig().then((r) => r.ok && r.data && setConfig(r.data));
  }, []);

  const defaultBulan = iuran ? iuran.currentMonthIdx : new Date().getMonth();
  const defaultTahun = iuran ? iuran.tahun : new Date().getFullYear();
  const defaultNominal = iuran ? iuran.nominalIuran : 50000;
  const nominalMin = Number(config?.nominalIuranMin) > 0 ? Number(config?.nominalIuranMin) : NOMINAL_MIN_FALLBACK;
  const nominalMaks = Number(config?.nominalIuranMaks) > 0 ? Number(config?.nominalIuranMaks) : NOMINAL_MAKS_FALLBACK;

  const [bulan, setBulan] = useState<number>(defaultBulan);
  const [tahun, setTahun] = useState<number>(defaultTahun);
  const [nominal, setNominal] = useState<number>(defaultNominal);
  const [nominalText, setNominalText] = useState<string>(formatRupiah(defaultNominal));
  const [catatan, setCatatan] = useState("");
  const [preview, setPreview] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);
  const cameraRef = useRef<HTMLInputElement>(null);
  const galeriRef = useRef<HTMLInputElement>(null);

  async function pickFile(e: React.ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0];
    e.target.value = "";
    if (!f) return;
    const r = await readAndValidateFoto(f);
    if (!r.ok) {
      setStatus(`❌ ${r.error.message}`);
      return;
    }
    setStatus(null);
    setPreview(r.dataUrl);
  }

  function onNominalChange(e: React.ChangeEvent<HTMLInputElement>) {
    const n = parseRupiah(e.target.value);
    setNominal(n);
    setNominalText(n > 0 ? formatRupiah(n) : "");
  }

  function onNominalBlur() {
    setNominalText(nominal > 0 ? formatRupiah(nominal) : "");
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (nominal < nominalMin) {
      setStatus(`❌ Nominal minimal ${formatRupiah(nominalMin)}.`);
      return;
    }
    if (nominal > nominalMaks) {
      setStatus(`❌ Nominal maksimal ${formatRupiah(nominalMaks)}.`);
      return;
    }
    if (!preview) {
      setStatus("❌ Lampirkan bukti transfer dulu.");
      return;
    }
    const token = localStorage.getItem("komando_session");
    if (!token) {
      setStatus("❌ Sesi tidak ditemukan.");
      return;
    }
    setBusy(true);
    setStatus("Mengunggah bukti…");
    const r = await uploadBukti(token, { bulan, tahun, nominal, catatan: catatan.trim(), dataUrl: preview });
    setBusy(false);
    if (!r.ok || !r.data) {
      setStatus(`❌ ${r.error || "Gagal unggah bukti"}`);
      return;
    }
    setStatus(`✅ Terkirim. ID bukti: ${r.data.buktiId.slice(0, 8)}… · menunggu verifikasi admin.`);
    setSuccess(true);
    setPreview(null);
    setCatatan("");
  }

  const waAdmin = config?.noAdminUtama;
  const bank = config?.bankTujuan;
  const noRek = config?.noRekening;
  const namaRek = config?.namaRekening;

  return (
    <div className="kp-shell">
      <section className="kp-hero kd-glass">
        <div className="kp-text">
          <p className="kp-eyebrow">Bayar Iuran</p>
          <h1 tabIndex={-1}>Setor bukti transfer</h1>
          <p className="kp-muted">
            Transfer iuran ke rekening resmi, lalu unggah bukti di bawah.
            Admin akan verifikasi dan centang bulan ini otomatis.
          </p>
        </div>
      </section>

      <div className="kd-glass" style={{ marginTop: 14 }}>
        <h2 style={{ fontSize: 14, marginBottom: 10 }}>Rekening tujuan</h2>
        {bank ? (
          <dl style={{ display: "grid", gap: 6, fontSize: 13, margin: 0 }}>
            <div><strong>Bank:</strong> {bank}</div>
            <div><strong>No. rekening:</strong> <code>{noRek}</code></div>
            <div><strong>Atas nama:</strong> {namaRek}</div>
          </dl>
        ) : (
          <p className="kp-muted" style={{ fontSize: 12 }}>Info rekening belum dilengkapi admin.</p>
        )}
      </div>

      <form onSubmit={submit} className="kd-glass" style={{ marginTop: 14 }}>
        <h2 style={{ fontSize: 14, marginBottom: 10 }}>Unggah bukti</h2>
        <div style={{ display: "grid", gap: 10 }}>
          <label style={{ display: "grid", gap: 4, fontSize: 12 }}>
            <span className="kp-label">Bulan</span>
            <select
              className="kc-field-lens"
              value={bulan}
              onChange={(e) => setBulan(Number(e.target.value))}
            >
              {["Januari","Februari","Maret","April","Mei","Juni","Juli","Agustus","September","Oktober","November","Desember"].map(
                (m, i) => <option key={i} value={i}>{m}</option>,
              )}
            </select>
          </label>
          <label style={{ display: "grid", gap: 4, fontSize: 12 }}>
            <span className="kp-label">Tahun</span>
            <input
              type="number" value={tahun} min={2024} max={2099}
              onChange={(e) => setTahun(Number(e.target.value))}
              style={{ padding: 10, borderRadius: 10, background: "var(--surface)", color: "var(--fg)", border: "1px solid var(--border)" }}
            />
          </label>
          <label style={{ display: "grid", gap: 4, fontSize: 12 }}>
            <span className="kp-label">Nominal</span>
            <input
              className="kc-field-lens" data-tone="silver"
              type="text" inputMode="numeric" autoComplete="off"
              value={nominalText}
              onChange={onNominalChange}
              onBlur={onNominalBlur}
              placeholder="Rp 0"
              aria-describedby="nominal-hint"
            />
            <small id="nominal-hint" className="kp-muted" style={{ fontSize: 11 }}>
              Rentang {formatRupiah(nominalMin)} – {formatRupiah(nominalMaks)}. Hanya angka; format otomatis.
            </small>
          </label>
          <label style={{ display: "grid", gap: 4, fontSize: 12 }}>
            <span className="kp-label">Catatan (opsional)</span>
            <input
              type="text" value={catatan} maxLength={200}
              onChange={(e) => setCatatan(e.target.value)}
              placeholder="Mis. transfer dari BCA"
              style={{ padding: 10, borderRadius: 10, background: "var(--surface)", color: "var(--fg)", border: "1px solid var(--border)" }}
            />
          </label>

          <input ref={cameraRef} type="file" accept="image/*" capture="environment" onChange={pickFile} style={{ display: "none" }} />
          <input ref={galeriRef} type="file" accept="image/png,image/webp,image/jpeg" onChange={pickFile} style={{ display: "none" }} />
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
            <button type="button" className="kg-control" data-tone="silver" onClick={() => cameraRef.current?.click()}>
              📷 {preview ? "Foto ulang" : "Foto bukti"}
            </button>
            <button type="button" className="kg-control" data-tone="silver" onClick={() => galeriRef.current?.click()}>
              🖼️ {preview ? "Ganti dari galeri" : "Dari galeri"}
            </button>
          </div>
          {preview && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={preview} alt="Pratinjau bukti transfer"
              style={{ maxWidth: "100%", maxHeight: 240, borderRadius: 10, objectFit: "contain", background: "var(--surface-2)" }} />
          )}

          {status && (
            <p role="status" aria-live="polite" style={{ fontSize: 12, color: "var(--muted)", margin: 0 }}>
              {status}
            </p>
          )}

          <button
            type="submit" className="kg-control" data-tone="pink"
            disabled={busy || success || nominal < nominalMin || nominal > nominalMaks || !preview}
            style={{ width: "100%" }}
          >
            {busy ? "Mengirim…" : success ? "✅ Terkirim" : "Kirim bukti ke admin"}
          </button>

          {waAdmin && (
            <a
              href={`https://wa.me/${waAdmin}?text=${encodeURIComponent(
                `Halo Admin, saya ${profil.nama} (${profil.id}) sudah upload bukti iuran bulan ini di PWA. Mohon diverifikasi 🙏`,
              )}`}
              target="_blank" rel="noreferrer" className="kg-control" data-tone="green"
              style={{ width: "100%", textAlign: "center" }}
            >
              💬 Notifikasi admin via WA
            </a>
          )}
        </div>
      </form>
    </div>
  );
}
