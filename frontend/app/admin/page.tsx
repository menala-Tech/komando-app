"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import KomandoSharedLogos from "../KomandoSharedLogos";
import RiwayatAdmin from "./RiwayatAdmin";
import IuranAdmin from "./IuranAdmin";
import ReviewPengurus from "../ReviewPengurus";
import {
  callGas,
  konfirmasiAntrean,
  listBuktiPending,
  verifyBukti,
  type BuktiPendingRow,
} from "@/lib/gas";

type AntreanRow = { requestId: string; nama: string; wa: string; jenis: string };
type AdminTab = "antrean" | "bukti" | "riwayat" | "iuran" | "pengurus";

function drivePreviewUrl(fileUrl: string) {
  try {
    const url = new URL(fileUrl);
    if (url.hostname !== "drive.google.com") return null;
    const pathId = url.pathname.match(/\/file\/d\/([A-Za-z0-9_-]+)/)?.[1];
    const fileId = pathId || url.searchParams.get("id");
    return fileId ? `https://drive.google.com/file/d/${encodeURIComponent(fileId)}/preview` : null;
  } catch {
    return null;
  }
}

export default function AdminPage() {
  const router = useRouter();
  const [session, setSession] = useState<{ id: string; token: string; role: string } | null>(null);
  const [tab, setTab] = useState<AdminTab>("antrean");

  const [antrean, setAntrean] = useState<AntreanRow[] | null>(null);
  const [antreanErr, setAntreanErr] = useState<string | null>(null);

  const [bukti, setBukti] = useState<BuktiPendingRow[] | null>(null);
  const [buktiErr, setBuktiErr] = useState<string | null>(null);

  const [busyId, setBusyId] = useState<string | null>(null);
  const [notice, setNotice] = useState<{ kind: "ok" | "error"; text: string; link?: string; wa?: string } | null>(null);

  useEffect(() => {
    try {
      const id = localStorage.getItem("komando_id");
      const role = localStorage.getItem("komando_role");
      const token = localStorage.getItem("komando_session");
      if (!id || !token) {
        router.push("/login");
        return;
      }
      if (role !== "admin" && role !== "ketua") {
        router.push("/anggota");
        return;
      }
      setSession({ id, token, role });
      refresh(token);
    } catch {
      router.push("/login");
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [router]);

  async function refresh(token: string) {
    const [ar, br] = await Promise.all([
      callGas<AntreanRow[]>("listAntrean", {}, token),
      listBuktiPending(token),
    ]);
    if (ar.ok && Array.isArray(ar.data)) setAntrean(ar.data);
    else setAntreanErr(ar.error || "Gagal memuat antrean");
    if (br.ok && Array.isArray(br.data)) setBukti(br.data);
    else setBuktiErr(br.error || "Gagal memuat bukti");
  }

  function logout() {
    try {
      ["komando_session", "komando_id", "komando_role", "komando_jenis"].forEach(
        (k) => localStorage.removeItem(k),
      );
    } catch {}
    router.push("/login");
  }

  async function handleKonfirmasi(reqId: string) {
    if (!session) return;
    setBusyId(reqId);
    setNotice(null);
    try {
      const r = await konfirmasiAntrean(session.token, reqId);
      if (!r.ok || !r.data) {
        setNotice({ kind: "error", text: r.error || "Gagal konfirmasi" });
        return;
      }
      try { await navigator.clipboard.writeText(r.data.linkDaftar); } catch {}
      setNotice({
        kind: "ok",
        text: `Terkonfirmasi untuk ${r.data.nama}. Tautan daftar tersalin jika clipboard tersedia. Draf WA siap dibuka.`,
        link: r.data.linkDaftar,
        wa: r.data.waUrl,
      });
      await refresh(session.token);
    } catch (error) {
      setNotice({ kind: "error", text: error instanceof Error ? error.message : "Gagal konfirmasi" });
    } finally {
      setBusyId(null);
    }
  }

  async function handleVerify(buktiId: string, action: "APPROVE" | "REJECT") {
    if (!session) return;
    let alasan = "";
    if (action === "REJECT") {
      alasan = window.prompt("Alasan ditolak:") || "";
      if (!alasan) return;
    }
    setBusyId(buktiId);
    setNotice(null);
    try {
      const r = await verifyBukti(session.token, buktiId, action, alasan);
      if (!r.ok) {
        setNotice({ kind: "error", text: r.error || "Gagal verifikasi" });
        return;
      }
      setNotice({ kind: "ok", text: `Bukti ${action === "APPROVE" ? "disetujui" : "ditolak"}.` });
      await refresh(session.token);
    } catch (error) {
      setNotice({ kind: "error", text: error instanceof Error ? error.message : "Gagal verifikasi" });
    } finally {
      setBusyId(null);
    }
  }

  if (!session) return null;

  return (
    <main className="kc-shell" data-anggota-ui="glass">
      <section className="kc-page">
        <div className="kc-co-brand kc-role-brand">
          <div className="kc-wordmark">KOMANDO</div>
          <KomandoSharedLogos compact />
        </div>
        <header className="kc-page-head">
          <p className="kc-kicker">Komando Batam · Admin</p>
          <h1>Dashboard Admin</h1>
          <p>Masuk sebagai <strong>{session.id}</strong>.</p>
        </header>

        <div className="kp-grid" aria-label="Ringkasan admin">
          <div className="kd-glass kp-stat">
            <span className="kp-label">Antrean baru</span>
            <strong className="kp-value" data-state={antrean && antrean.length ? "warn" : "ok"}>
              {antrean ? `${antrean.length} calon` : antreanErr ? "—" : "…"}
            </strong>
          </div>
          <div className="kd-glass kp-stat">
            <span className="kp-label">Bukti pending</span>
            <strong className="kp-value" data-state={bukti && bukti.length ? "warn" : "ok"}>
              {bukti ? `${bukti.length} bukti` : buktiErr ? "—" : "…"}
            </strong>
          </div>
          <div className="kd-glass kp-stat">
            <span className="kp-label">ID sesi</span>
            <strong
              className="kp-value"
              style={{ fontFamily: "var(--font-jetbrains, monospace)", fontSize: "clamp(14px,1.6vw,18px)" }}
            >
              {session.id}
            </strong>
          </div>
        </div>

        {notice && (
          <div className={`kc-notice ${notice.kind}`} role={notice.kind === "error" ? "alert" : "status"} aria-live="polite" style={{ marginTop: 16 }}>
            <span>{notice.text}</span>
            {notice.link && <a href={notice.link} target="_blank" rel="noreferrer">Buka tautan pendaftaran</a>}
            {notice.wa && <a href={notice.wa} target="_blank" rel="noreferrer">Lihat draf WA</a>}
          </div>
        )}

        <div className="ketua-tabs" role="tablist" aria-label="Menu Admin">
          {([ ["antrean", "Antrean"], ["bukti", "Verifikasi"], ["iuran", "Iuran"], ["pengurus", "Pengurus"] ] as const).map(([key, label]) => (
            <button key={key} type="button" role="tab" aria-selected={tab === key} className="kc-role-button" onClick={() => setTab(key)}>{label}</button>
          ))}
          {session.role === "admin" && <button type="button" role="tab" aria-selected={tab === "riwayat"} className="kc-role-button" onClick={() => setTab("riwayat")}>Riwayat bukti</button>}
        </div>

        {tab === "antrean" && <div className="kc-panel" style={{ marginTop: 16 }}>
          <h2>Antrean pendaftaran</h2>
          {antrean === null && !antreanErr && <p>Memuat antrean…</p>}
          {antreanErr && (
            <p className="kc-notice" role="alert">
              {antreanErr}
            </p>
          )}
          {antrean && antrean.length === 0 && <p>Tidak ada calon anggota menunggu review.</p>}
          {antrean && antrean.length > 0 && (
            <ul style={{ listStyle: "none", padding: 0, margin: 0, display: "flex", flexDirection: "column", gap: 10 }}>
              {antrean.map((a) => (
                <li
                  key={a.requestId}
                  style={{
                    padding: 12,
                    borderRadius: 12,
                    border: "1px solid var(--border)",
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    gap: 12,
                    flexWrap: "wrap",
                  }}
                >
                  <div style={{ minWidth: 0, flex: 1 }}>
                    <strong>{a.nama}</strong>
                    <br />
                    <small style={{ color: "var(--muted)" }}>
                      WA {a.wa} · {a.jenis === "Car" ? "R4 Mobil" : "R2 Motor"}
                    </small>
                  </div>
                  <button
                    type="button"
                    className="kg-control"
                    data-tone="green"
                    disabled={busyId === a.requestId}
                    onClick={() => handleKonfirmasi(a.requestId)}
                  >
                    {busyId === a.requestId ? "…" : "Konfirmasi + draf WA"}
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>}

        {tab === "bukti" && <div className="kc-panel" style={{ marginTop: 16 }}>
          <h2>Bukti bayar pending</h2>
          {bukti === null && !buktiErr && <p>Memuat bukti…</p>}
          {buktiErr && <p className="kc-notice" role="alert">{buktiErr}</p>}
          {bukti && bukti.length === 0 && <p>Tidak ada bukti menunggu verifikasi.</p>}
          {bukti && bukti.length > 0 && (
            <ul style={{ listStyle: "none", padding: 0, margin: 0, display: "flex", flexDirection: "column", gap: 10 }}>
              {bukti.map((b) => (
                <li
                  key={b.buktiId}
                  style={{
                    padding: 12,
                    borderRadius: 12,
                    border: "1px solid var(--border)",
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    gap: 12,
                    flexWrap: "wrap",
                  }}
                >
                  <div style={{ minWidth: 0, flex: 1 }}>
                    <strong>{b.nama}</strong> · <code>{b.idAnggota}</code>
                    <br />
                    <small style={{ color: "var(--muted)" }}>
                      {b.jenis === "Car" ? "R4" : "R2"} · {b.bulan >= 0 ? `Bulan ${b.bulan + 1}/${b.tahun}` : b.tahun} · Rp
                      {" "}
                      {b.nominal.toLocaleString("id-ID")}
                      {b.catatan ? ` · "${b.catatan}"` : ""}
                    </small>
                    {b.buktiUrl && (() => {
                      const preview = drivePreviewUrl(b.buktiUrl);
                      return <div className="admin-proof-preview">
                        <a href={b.buktiUrl} target="_blank" rel="noreferrer" style={{ color: "var(--navy)", textDecoration: "underline", fontSize: 12 }}>
                          Buka bukti di Drive
                        </a>
                        {preview && <details>
                          <summary>Pratinjau bukti</summary>
                          <iframe title={`Pratinjau bukti ${b.buktiId}`} src={preview} loading="lazy" referrerPolicy="strict-origin-when-cross-origin" />
                        </details>}
                      </div>;
                    })()}
                  </div>
                  <div style={{ display: "flex", gap: 6 }}>
                    <button
                      type="button"
                      className="kg-control"
                      data-tone="green"
                      disabled={busyId === b.buktiId}
                      onClick={() => handleVerify(b.buktiId, "APPROVE")}
                    >
                      {busyId === b.buktiId ? "…" : "Setujui"}
                    </button>
                    <button
                      type="button"
                      className="kg-control"
                      data-tone="danger"
                      disabled={busyId === b.buktiId}
                      onClick={() => handleVerify(b.buktiId, "REJECT")}
                    >
                      Tolak
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>}

        {tab === "riwayat" && session.role === "admin" && <RiwayatAdmin token={session.token} />}
        {tab === "iuran" && <IuranAdmin token={session.token} />}
        {tab === "pengurus" && <ReviewPengurus token={session.token} />}

        <div className="kc-actions" style={{ marginTop: 20 }}>
          <button type="button" onClick={logout} className="kc-role-button">Keluar</button>
        </div>
      </section>
    </main>
  );
}
