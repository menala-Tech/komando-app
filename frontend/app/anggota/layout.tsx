"use client";

import { createContext, useContext, useEffect, useRef, useState } from "react";
import { useRouter, usePathname } from "next/navigation";
import Link from "next/link";
import Image from "next/image";
import { House, IdCard, CalendarDays, CreditCard, ClipboardList, UserRound } from "lucide-react";
import {
  getProfil,
  cekStatusIuran,
  getFotoProfil,
  type Profil,
  type StatusIuran,
} from "@/lib/gas";
import { formatRupiah } from "@/lib/utils";
import { isSatgas } from "@/lib/jabatan-pengurus";
import { getFotoProfilLocal, setFotoProfilLocal, clearFotoProfilLocal } from "@/lib/foto-profil";

import "./liquid-glass.css";

type Ctx = {
  profil: Profil;
  iuran: StatusIuran | null;
  refreshIuran: () => Promise<void>;
  logout: () => void;
  fotoProfil: string | null;
  showSample: boolean;
  setFotoProfil: (dataUrl: string | null) => void;
};

const AnggotaContext = createContext<Ctx | null>(null);

export function useAnggota(): Ctx {
  const c = useContext(AnggotaContext);
  if (!c) throw new Error("useAnggota must be inside AnggotaLayout");
  return c;
}

const TABS = [
  { href: "/anggota", label: "Beranda", Icon: House },
  { href: "/anggota/kartu", label: "Kartu", Icon: IdCard },
  { href: "/anggota/iuran", label: "Iuran", Icon: CalendarDays },
  { href: "/anggota/bayar", label: "Bayar", Icon: CreditCard },
  { href: "/anggota/riwayat", label: "Riwayat", Icon: ClipboardList },
  { href: "/anggota/profil", label: "Profil", Icon: UserRound },
];

export default function AnggotaLayout({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const [sampleRequested, setSampleRequested] = useState(false);
  useEffect(() => {
    if (process.env.NODE_ENV === "development") setSampleRequested(new URLSearchParams(window.location.search).get("foto") === "contoh");
  }, [pathname]);
  const [motionOff, setMotionOff] = useState(false);
  useEffect(() => { try { setMotionOff(localStorage.getItem("komando_aurora_off") === "1"); } catch {} }, []);
  function toggleMotion() {
    const next = !motionOff;
    setMotionOff(next);
    try { localStorage.setItem("komando_aurora_off", next ? "1" : "0"); } catch {}
  }
  const [profil, setProfil] = useState<Profil | null>(null);
  const [iuran, setIuran] = useState<StatusIuran | null>(null);
  const [loading, setLoading] = useState(true);
  const [popupDismissed, setPopupDismissed] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [fotoProfil, setFotoProfilState] = useState<string | null>(null);

  const logout = () => {
    try {
      ["komando_session", "komando_id", "komando_role", "komando_jenis"].forEach(
        (k) => localStorage.removeItem(k),
      );
    } catch {}
    router.push("/login");
  };

  async function refreshIuran() {
    const token = localStorage.getItem("komando_session");
    if (!token) return;
    const r = await cekStatusIuran(token);
    if (r.ok && r.data) setIuran(r.data);
  }

  useEffect(() => {
    let cancelled = false;
    const token =
      typeof window !== "undefined" ? localStorage.getItem("komando_session") : null;
    if (!token) {
      router.push("/login");
      return;
    }
    (async () => {
      const [profRes, iuranRes] = await Promise.all([
        getProfil(token),
        cekStatusIuran(token),
      ]);
      if (cancelled) return;
      if (!profRes.ok || !profRes.data) {
        // Session valid tapi backend error (misal action belum di-push).
        // Jangan auto-logout — biarkan user tahu & bisa retry.
        if (profRes.error && /UNAUTHORIZED|session tidak valid/i.test(profRes.error)) {
          logout();
          return;
        }
        setLoading(false);
        setErr(profRes.error || "Backend error");
        return;
      }
      setProfil(profRes.data);
      if (iuranRes.ok && iuranRes.data) setIuran(iuranRes.data);
      // Foto profil: cache lokal untuk tampil instant, lalu fetch dari backend
      // sebagai sumber kebenaran. Kalau backend bilang tidak ada foto,
      // bersihkan cache supaya tidak menampilkan foto yang sudah dihapus.
      const cached = getFotoProfilLocal(profRes.data.id);
      if (cached) setFotoProfilState(cached);
      setLoading(false);
      if (profRes.data.hasFotoProfil) {
        getFotoProfil(token).then((r) => {
          if (cancelled) return;
          if (r.ok && r.data?.dataUrl) {
            setFotoProfilLocal(profRes.data!.id, r.data.dataUrl);
            setFotoProfilState(r.data.dataUrl);
          }
        });
      } else if (cached) {
        clearFotoProfilLocal(profRes.data.id);
        setFotoProfilState(null);
      }
      try {
        const today = new Date().toISOString().slice(0, 10);
        const key = `popup_dismiss_${today}`;
        if (localStorage.getItem(key)) setPopupDismissed(true);
      } catch {}
    })();
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (loading) {
    return (
      <div
        className="kc-shell"
        style={{
          minHeight: "100dvh",
          display: "grid",
          placeItems: "center",
          color: "var(--muted)",
          fontSize: 14,
        }}
      >
        Memuat data anggota…
      </div>
    );
  }

  if (err || !profil) {
    return (
      <div
        style={{
          minHeight: "100dvh",
          display: "grid",
          placeItems: "center",
          padding: 20,
        }}
      >
        <div
          style={{
            maxWidth: 360,
            textAlign: "center",
            background: "var(--surface)",
            border: "1px solid var(--border)",
            borderRadius: 12,
            padding: 24,
          }}
        >
          <div style={{ fontSize: 40, marginBottom: 8 }}>⚠️</div>
          <h3 style={{ color: "var(--red)", fontSize: 15, marginBottom: 8 }}>
            Backend belum siap
          </h3>
          <p style={{ fontSize: 12, color: "var(--muted)", lineHeight: 1.6 }}>
            {err || "Backend tidak merespon."}
            <br />
            <br />
            Perlu <code>clasp push</code> di folder backend untuk mengaktifkan
            action <code>getProfil_</code> + <code>cekStatusIuran_</code>.
          </p>
          <button
            onClick={() => location.reload()}
            className="btn-primary"
            style={{ marginTop: 16 }}
          >
            🔄 Refresh
          </button>
          <button className="btn-ghost" onClick={logout}>
            Logout
          </button>
        </div>
      </div>
    );
  }

  const isBike = profil.jenis === "Bike";
  const satgas = isSatgas(profil.jabatan);
  const logo = satgas ? "satgas-komando" : isBike ? "komando-r2" : "komando-r4";
  const showPopup =
    iuran?.perluReminder && !popupDismissed && pathname !== "/anggota/bayar";

  function dismissPopup() {
    try {
      const today = new Date().toISOString().slice(0, 10);
      localStorage.setItem(`popup_dismiss_${today}`, "1");
    } catch {}
    setPopupDismissed(true);
  }

  return (
    <AnggotaContext.Provider
      value={{
        profil,
        iuran,
        refreshIuran,
        logout,
        fotoProfil,
        showSample: process.env.NODE_ENV === "development" && (sampleRequested || /\(TEST\)/i.test(profil.nama)),
        setFotoProfil: setFotoProfilState,
      }}
    >
      <div
        className={motionOff ? "kc-shell kc-motion-off" : "kc-shell"}
        data-anggota-ui="glass"
        style={{
          minHeight: "100dvh",
          paddingBottom: "calc(86px + env(safe-area-inset-bottom, 0px))",
        }}
      >
        {/* App bar */}
        <header className="komando-appbar">
          <div className="komando-appbar-brand">
            <Image
              src={`/images/komando-login/${logo}.png`}
              alt={satgas ? "Satgas Komando" : isBike ? "Komando R2" : "Komando R4"}
              width={72}
              height={72}
              className="kc-appbar-logo"
              unoptimized
              priority
            />
            <div>
              <div className="kc-wordmark">KOMANDO</div>
              <span className="kc-brand-sub">BATAM · Driver {isBike ? "R2" : "R4"}</span>
              <span className="kc-community-name">Komunitas Driver Online (KOMANDO)</span>
            </div>
          </div>
          <div className="kc-bar-actions"><span className="kc-bar-id">{profil.id}</span><button type="button" className="kc-motion" aria-pressed={motionOff} onClick={toggleMotion}>{motionOff ? "Aktifkan cahaya" : "Jeda cahaya"}</button></div>
        </header>

        <main>{children}</main>

        {/* Tab bar */}
        <nav className="komando-tabbar" aria-label="Menu anggota">
          {TABS.map((t) => {
            const active = pathname === t.href;
            return (
              <Link
                key={t.href}
                href={t.href}
                aria-current={active ? "page" : undefined}
                aria-label={t.label}
                data-active={active ? "true" : "false"}
                data-jenis={profil.jenis}
              >
                <t.Icon className="ic" aria-hidden="true" size={19} />
                {t.label}
              </Link>
            );
          })}
        </nav>

        {/* Popup belum bayar */}
        {showPopup && iuran && (
          <IuranDialog onDismiss={dismissPopup}>
              <p className="kc-kicker">Info keanggotaan</p>
              <h4 id="kc-iuran-reminder">Pengingat Iuran</h4>
              <p>
                {iuran.popupTemplate ||
                  `Halo ${profil.nama.split(" ")[0]}, iuran bulan ${iuran.currentMonthLabel} belum tercatat. Mohon kesediaannya untuk melunasi 🙏`}
              </p>
              <div className="nom">
                Nominal: {formatRupiah(iuran.nominalIuran)}
              </div>
              <Link
                href="/anggota/bayar"
                className="kg-control"
                data-tone="pink"
                onClick={dismissPopup}
              >
                💳 Bayar Sekarang
              </Link>
              <button
                type="button"
                autoFocus
                className="kg-control"
                data-tone="silver"
                onClick={dismissPopup}
              >
                Nanti Saja
              </button>
          </IuranDialog>
        )}
      </div>
    </AnggotaContext.Provider>
  );
}

function IuranDialog({ children, onDismiss }: { children: React.ReactNode; onDismiss: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    dialog.showModal();
    return () => { if (dialog.open) dialog.close(); };
  }, []);
  return (
    <dialog ref={ref} className="popup-card kc-iuran-dialog" aria-labelledby="kc-iuran-reminder"
      onCancel={e => { e.preventDefault(); onDismiss(); }}
      onClick={e => {
        if (e.target !== e.currentTarget) return;
        const r = e.currentTarget.getBoundingClientRect();
        if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) onDismiss();
      }}>
      {children}
    </dialog>
  );
}
