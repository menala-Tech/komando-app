"use client";

import { ChangeEvent, FormEvent, useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import KomandoSharedLogos from "../KomandoSharedLogos";
import KeuanganKetua from "./KeuanganKetua";
import ReviewPengurus from "../ReviewPengurus";
import DirektoriAnggota from "../DirektoriAnggota";
import DirektoriPengurus from "../DirektoriPengurus";
import DashboardKetuaCards from "../DashboardKetuaCards";
import {
  callGas,
  getAcaraAktif,
  getPeraturan,
  konfirmasiAntrean,
  reviewCalon,
  updatePeraturan,
  uploadAcara,
  type AcaraAktif,
  type PeraturanRow,
} from "@/lib/gas";

type AntreanRow = { requestId: string; nama: string; wa: string; jenis: string; status?: string };
type Tab = "dashboard" | "calon" | "acara" | "peraturan" | "keuangan" | "pengurus" | "anggota" | "direktoriPengurus";

function asDateInput(value?: string) {
  if (!value) return "";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "" : date.toISOString().slice(0, 10);
}

function readImage(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => typeof reader.result === "string" ? resolve(reader.result) : reject(new Error("Gagal membaca gambar"));
    reader.onerror = () => reject(new Error("Gagal membaca gambar"));
    reader.readAsDataURL(file);
  });
}

export default function KetuaPage() {
  const router = useRouter();
  const [session, setSession] = useState<{ id: string; token: string } | null>(null);
  const [tab, setTab] = useState<Tab>("dashboard");
  const [antrean, setAntrean] = useState<AntreanRow[] | null>(null);
  const [antreanErr, setAntreanErr] = useState<string | null>(null);
  const [acara, setAcara] = useState<AcaraAktif | null>(null);
  const [acaraLoaded, setAcaraLoaded] = useState(false);
  const [acaraErr, setAcaraErr] = useState<string | null>(null);
  const [peraturan, setPeraturan] = useState<PeraturanRow[] | null>(null);
  const [peraturanErr, setPeraturanErr] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [notice, setNotice] = useState<{ kind: "ok" | "error"; text: string; link?: string; wa?: string } | null>(null);
  const [editing, setEditing] = useState<PeraturanRow | null>(null);
  const [ruleTitle, setRuleTitle] = useState("");
  const [ruleText, setRuleText] = useState("");
  const [eventTitle, setEventTitle] = useState("");
  const [eventStart, setEventStart] = useState("");
  const [eventEnd, setEventEnd] = useState("");
  const [eventImage, setEventImage] = useState("");
  const [eventImageName, setEventImageName] = useState("");

  const refresh = useCallback(async (token: string) => {
    setAntreanErr(null);
    setAcaraErr(null);
    setPeraturanErr(null);
    const results = await Promise.allSettled([
      callGas<AntreanRow[]>("listAntrean", {}, token),
      getAcaraAktif(),
      getPeraturan(),
    ]);
    const [a, e, p] = results;
    if (a.status === "fulfilled" && a.value.ok && Array.isArray(a.value.data)) setAntrean(a.value.data);
    else setAntreanErr(a.status === "rejected" ? "Tidak dapat terhubung ke backend." : a.value.error || "Gagal memuat antrean.");
    if (e.status === "fulfilled" && e.value.ok) setAcara(e.value.data ?? null);
    else setAcaraErr(e.status === "rejected" ? "Tidak dapat terhubung ke backend." : e.value.error || "Gagal memuat acara.");
    setAcaraLoaded(true);
    if (p.status === "fulfilled" && p.value.ok && Array.isArray(p.value.data)) setPeraturan(p.value.data);
    else setPeraturanErr(p.status === "rejected" ? "Tidak dapat terhubung ke backend." : p.value.error || "Gagal memuat peraturan.");
  }, []);

  useEffect(() => {
    try {
      const id = localStorage.getItem("komando_id");
      const role = localStorage.getItem("komando_role");
      const token = localStorage.getItem("komando_session");
      if (!id || !token) { router.replace("/login"); return; }
      if (role !== "ketua") { router.replace("/anggota"); return; }
      setSession({ id, token });
      void refresh(token);
    } catch {
      router.replace("/login");
    }
  }, [refresh, router]);

  function logout() {
    ["komando_session", "komando_id", "komando_role", "komando_jenis"].forEach((key) => localStorage.removeItem(key));
    router.push("/login");
  }

  async function handleCandidate(row: AntreanRow, action: "confirm" | "reject") {
    if (!session || busy) return;
    if (action === "reject" && !window.confirm(`Tolak permohonan ${row.nama}?`)) return;
    setBusy(row.requestId);
    setNotice(null);
    try {
      if (action === "confirm") {
        const result = await konfirmasiAntrean(session.token, row.requestId);
        if (!result.ok || !result.data) setNotice({ kind: "error", text: result.error || "Konfirmasi calon gagal." });
        else setNotice({
          kind: "ok",
          text: `Status ${result.data.nama}: DIKONFIRMASI. Tautan pendaftaran siap dibagikan.`,
          link: result.data.linkDaftar,
          wa: result.data.waUrl,
        });
      } else {
        const result = await reviewCalon(session.token, row.requestId, "reject");
        if (!result.ok) setNotice({ kind: "error", text: result.error || "Penolakan calon gagal." });
        else setNotice({ kind: "ok", text: `Status ${row.nama}: ${result.data?.status || "DITOLAK"}.` });
      }
      await refresh(session.token);
    } catch (error) {
      setNotice({ kind: "error", text: error instanceof Error ? error.message : "Aksi calon gagal." });
    } finally {
      setBusy(null);
    }
  }

  function startAddRule() {
    setEditing(null);
    setRuleTitle("");
    setRuleText("");
    setNotice(null);
  }

  function startEditRule(rule: PeraturanRow) {
    setEditing(rule);
    setRuleTitle(rule.judul);
    setRuleText(rule.isi);
    setNotice(null);
  }

  async function saveRule(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!session || busy) return;
    const title = ruleTitle.trim();
    const content = ruleText.trim();
    if (!title || !content) { setNotice({ kind: "error", text: "Nomor, judul, dan isi peraturan wajib lengkap." }); return; }
    const no = editing?.no ?? ((peraturan || []).reduce((max, rule) => Math.max(max, Number(rule.no) || 0), 0) + 1);
    setBusy("peraturan");
    setNotice(null);
    try {
      const result = await updatePeraturan(session.token, { mode: editing ? "edit" : "add", no, judul: title, isi: content });
      if (!result.ok) setNotice({ kind: "error", text: result.error || "Peraturan gagal disimpan." });
      else {
        setNotice({ kind: "ok", text: `Peraturan nomor ${no} berhasil ${editing ? "diperbarui" : "ditambahkan"}.` });
        setEditing(null); setRuleTitle(""); setRuleText("");
        await refresh(session.token);
      }
    } catch (error) {
      setNotice({ kind: "error", text: error instanceof Error ? error.message : "Peraturan gagal disimpan." });
    } finally { setBusy(null); }
  }

  async function chooseEventImage(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    setEventImage(""); setEventImageName("");
    if (!file) return;
    if (!file.type.startsWith("image/")) { setNotice({ kind: "error", text: "Pilih file gambar." }); return; }
    if (file.size > 5 * 1024 * 1024) { setNotice({ kind: "error", text: "Ukuran gambar maksimal 5 MB." }); return; }
    try { setEventImage(await readImage(file)); setEventImageName(file.name); setNotice(null); }
    catch (error) { setNotice({ kind: "error", text: error instanceof Error ? error.message : "Gagal membaca gambar." }); }
  }

  async function saveEvent(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!session || busy) return;
    if (!eventImage) { setNotice({ kind: "error", text: "Pilih poster acara terlebih dahulu." }); return; }
    if (eventEnd < eventStart) { setNotice({ kind: "error", text: "Tanggal selesai harus sama atau setelah tanggal mulai." }); return; }
    setBusy("acara"); setNotice(null);
    try {
      const result = await uploadAcara(session.token, { judul: eventTitle.trim(), tglMulai: eventStart, tglSelesai: eventEnd, gambarDataUrl: eventImage });
      if (!result.ok) setNotice({ kind: "error", text: result.error || "Acara gagal disimpan." });
      else {
        setNotice({ kind: "ok", text: `Acara “${eventTitle.trim()}” berhasil disimpan. Pengumuman tidak dikirim.` });
        setEventTitle(""); setEventStart(""); setEventEnd(""); setEventImage(""); setEventImageName("");
        await refresh(session.token);
      }
    } catch (error) {
      setNotice({ kind: "error", text: error instanceof Error ? error.message : "Acara gagal disimpan." });
    } finally { setBusy(null); }
  }

  if (!session) return null;
  const nextRuleNo = (peraturan || []).reduce((max, rule) => Math.max(max, Number(rule.no) || 0), 0) + 1;

  return (
    <main className="kc-shell" data-anggota-ui="glass">
      <section className="kc-page ketua-page">
        <div className="kc-co-brand kc-role-brand">
          <div className="kc-wordmark">KOMANDO</div>
          <KomandoSharedLogos compact />
        </div>
        <header className="kc-page-head ketua-head">
          <div>
            <p className="kc-kicker">Komando Batam · Ketua</p>
            <h1>Ruang Ketua</h1>
            <p>Masuk sebagai <strong>{session.id}</strong>. Kelola calon, acara, dan peraturan komunitas.</p>
          </div>
          <Image src="/images/ketua-umum-komando-dengan-nama.png" alt="Feryandi Tarigan, S.H., Ketua Umum Komando" width={90} height={135} className="ketua-avatar" unoptimized />
        </header>

        <div className="ketua-tabs" role="tablist" aria-label="Menu Ketua">
          {([ ["dashboard", "Dashboard"], ["calon", "Calon"], ["acara", "Acara"], ["peraturan", "Peraturan"], ["keuangan", "Keuangan"], ["pengurus", "Antrean Pengurus"], ["anggota", "Anggota"], ["direktoriPengurus", "Daftar Pengurus"] ] as const).map(([key, label]) => (
            <button key={key} type="button" role="tab" aria-selected={tab === key} className="kc-role-button" onClick={() => { setTab(key); setNotice(null); }}>{label}</button>
          ))}
        </div>

        {notice && <div className={`kc-notice ketua-notice ${notice.kind}`} role={notice.kind === "error" ? "alert" : "status"} aria-live="polite">
          <span>{notice.text}</span>
          {notice.link && <a href={notice.link} target="_blank" rel="noreferrer">Buka tautan pendaftaran</a>}
          {notice.wa && <a href={notice.wa} target="_blank" rel="noreferrer">Lihat draf WA</a>}
        </div>}

        {tab === "calon" && <section className="kc-panel ketua-panel" aria-labelledby="calon-heading">
          <div className="ketua-panel-head"><div><p className="kc-kicker">Review pendaftaran</p><h2 id="calon-heading">Daftar calon</h2></div><span className="ketua-count">{antrean?.length ?? "—"} menunggu</span></div>
          {antrean === null && !antreanErr && <p role="status">Memuat daftar calon…</p>}
          {antreanErr && <p className="kc-notice" role="alert">{antreanErr}</p>}
          {antrean && !antreanErr && antrean.length === 0 && <p>Tidak ada calon yang menunggu review.</p>}
          {!!antrean?.length && <div className="ketua-list">{antrean.map((row) => <details className="ketua-row" key={row.requestId}>
            <summary><span><strong>{row.nama}</strong><small>{row.jenis === "Car" ? "R4 · Mobil" : "R2 · Motor"} · Menunggu review</small></span><span className="ketua-open">Detail</span></summary>
            <div className="ketua-detail"><p><b>WhatsApp</b><span>{row.wa}</span></p><p><b>ID permohonan</b><code>{row.requestId}</code></p><p><b>Status</b><span>MENUNGGU_REVIEW</span></p>
              <div className="kc-actions"><button type="button" className="kc-role-button" data-tone="green" disabled={busy !== null} onClick={() => void handleCandidate(row, "confirm")}>{busy === row.requestId ? "Memproses…" : "Konfirmasi + tautan daftar"}</button><button type="button" className="kc-role-button" data-tone="danger" disabled={busy !== null} onClick={() => void handleCandidate(row, "reject")}>{busy === row.requestId ? "Memproses…" : "Tolak calon"}</button></div>
            </div>
          </details>)}</div>}
          <p className="ketua-help">Konfirmasi membuat tautan pendaftaran. Draf WhatsApp hanya ditampilkan; pesan tidak dikirim otomatis.</p>
        </section>}

        {tab === "acara" && <section className="kc-panel ketua-panel" aria-labelledby="acara-heading">
          <div className="ketua-panel-head"><div><p className="kc-kicker">Agenda komunitas</p><h2 id="acara-heading">Acara aktif</h2></div></div>
          {!acaraLoaded && <p role="status">Memuat acara…</p>}
          {acaraErr && <p className="kc-notice" role="alert">{acaraErr}</p>}
          {acaraLoaded && !acaraErr && !acara && <p>Belum ada acara aktif saat ini.</p>}
          {acara && <article className="ketua-event"><h3>{acara.judul}</h3><p>{asDateInput(acara.tglMulai)} — {asDateInput(acara.tglSelesai)}</p>{acara.gambarUrl && <a href={acara.gambarUrl} target="_blank" rel="noreferrer">Lihat poster acara</a>}</article>}
          <form className="ketua-form" onSubmit={(event) => void saveEvent(event)}>
            <h3>Tambah acara</h3><label>Judul acara<input required maxLength={160} value={eventTitle} onChange={(event) => setEventTitle(event.target.value)} /></label>
            <div className="ketua-form-grid"><label>Tanggal mulai<input type="date" required value={eventStart} onChange={(event) => setEventStart(event.target.value)} /></label><label>Tanggal selesai<input type="date" required min={eventStart || undefined} value={eventEnd} onChange={(event) => setEventEnd(event.target.value)} /></label></div>
            <label>Poster (PNG/JPEG/WebP, maks. 5 MB)
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 6, marginTop: 4 }}>
                <input id="poster-cam" type="file" accept="image/*" capture="environment" onChange={(event) => void chooseEventImage(event)} style={{ display: "none" }} />
                <input id="poster-gal" type="file" accept="image/png,image/jpeg,image/webp" onChange={(event) => void chooseEventImage(event)} style={{ display: "none" }} />
                <button type="button" className="kc-role-button" onClick={() => document.getElementById("poster-cam")?.click()}>📷 Kamera</button>
                <button type="button" className="kc-role-button" onClick={() => document.getElementById("poster-gal")?.click()}>🖼️ Galeri</button>
              </div>
            </label>
            {eventImageName && <small>Siap diunggah: {eventImageName}</small>}
            <button type="submit" className="kc-role-button" data-tone="green" disabled={busy !== null}>{busy === "acara" ? "Menyimpan…" : "Simpan acara"}</button>
            <p className="ketua-help">Acara disimpan ke tab Acara dan folder Drive yang sudah ada. Izin Drive tidak diubah dan pengumuman tidak dikirim.</p>
          </form>
        </section>}

        {tab === "peraturan" && <section className="kc-panel ketua-panel" aria-labelledby="peraturan-heading">
          <div className="ketua-panel-head"><div><p className="kc-kicker">Dokumen komunitas</p><h2 id="peraturan-heading">Peraturan</h2></div><button type="button" className="kc-role-button" data-tone="green" onClick={startAddRule}>Tambah peraturan</button></div>
          {peraturan === null && !peraturanErr && <p role="status">Memuat peraturan…</p>}
          {peraturanErr && <p className="kc-notice" role="alert">{peraturanErr}</p>}
          {peraturan && !peraturanErr && peraturan.length === 0 && <p>Belum ada peraturan tersimpan.</p>}
          {!!peraturan?.length && <ol className="ketua-rules">{peraturan.map((rule) => <li key={rule.no}><article><div><small>Peraturan {rule.no}</small><h3>{rule.judul}</h3></div><button type="button" className="kc-role-button" onClick={() => startEditRule(rule)}>Edit</button><p>{rule.isi}</p></article></li>)}</ol>}
          <form className="ketua-form" onSubmit={(event) => void saveRule(event)}>
            <h3>{editing ? `Edit peraturan ${editing.no}` : "Tambah peraturan"}</h3>
            <label>Nomor<input type="number" min={1} step={1} value={editing?.no ?? nextRuleNo} readOnly aria-describedby="ketua-rule-number-help" /></label><small id="ketua-rule-number-help">Nomor baru berikutnya: {nextRuleNo}. Nomor yang ada tidak dapat ditimpa saat menambah.</small>
            <label>Judul<input required maxLength={160} value={ruleTitle} onChange={(event) => setRuleTitle(event.target.value)} /></label>
            <label>Isi<textarea required maxLength={20000} rows={7} value={ruleText} onChange={(event) => setRuleText(event.target.value)} /></label>
            <div className="kc-actions"><button type="submit" className="kc-role-button" data-tone="green" disabled={busy !== null}>{busy === "peraturan" ? "Menyimpan…" : editing ? "Simpan perubahan" : "Tambah peraturan"}</button>{editing && <button type="button" className="kc-role-button" onClick={startAddRule}>Batal edit</button>}</div>
          </form>
        </section>}

        {tab === "keuangan" && <KeuanganKetua token={session.token} />}
        {tab === "pengurus" && <ReviewPengurus token={session.token} />}
        {tab === "dashboard" && <section className="kc-panel ketua-panel"><h2>Dashboard Ketua</h2><DashboardKetuaCards token={session.token} /></section>}
        {tab === "anggota" && <DirektoriAnggota token={session.token} />}
        {tab === "direktoriPengurus" && <DirektoriPengurus token={session.token} />}

        <div className="kc-actions ketua-footer"><button type="button" onClick={() => session && void refresh(session.token)} className="kc-role-button" disabled={busy !== null}>Muat ulang</button><button type="button" onClick={logout} className="kc-role-button">Keluar</button></div>
      </section>
    </main>
  );
}
