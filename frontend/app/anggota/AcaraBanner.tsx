"use client";

import { useEffect, useState } from "react";
import { getAcaraAktif, type AcaraAktif } from "@/lib/gas";

function formatTanggal(iso: string): string {
  try {
    const d = new Date(iso);
    if (isNaN(d.getTime())) return iso;
    return d.toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric" });
  } catch {
    return iso;
  }
}

function driveToPreview(url: string): string {
  // Konversi link Drive viewer ke bentuk thumbnail/preview supaya bisa
  // ditanam langsung di <img>. Fallback ke URL asli kalau tidak match.
  const m = url.match(/\/d\/([A-Za-z0-9_-]{10,})/);
  if (m) return `https://drive.google.com/thumbnail?id=${m[1]}&sz=w1200`;
  return url;
}

export default function AcaraBanner() {
  const [acara, setAcara] = useState<AcaraAktif | null>(null);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    getAcaraAktif().then((r) => {
      if (r.ok && r.data) setAcara(r.data);
    });
  }, []);

  if (!acara) return null;

  const img = driveToPreview(acara.gambarUrl);

  return (
    <>
      <section
        className="kd-glass acara-banner"
        role="button"
        tabIndex={0}
        onClick={() => setOpen(true)}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") { e.preventDefault(); setOpen(true); }
        }}
        aria-label={`Acara aktif: ${acara.judul}. Ketuk untuk lihat poster.`}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={img} alt={`Poster ${acara.judul}`} className="acara-thumb" loading="lazy" />
        <div className="acara-text">
          <p className="kp-eyebrow">Pengumuman</p>
          <h2 className="acara-judul">{acara.judul}</h2>
          <p className="kp-muted">
            {formatTanggal(acara.tglMulai)} — {formatTanggal(acara.tglSelesai)}
          </p>
          <span className="acara-hint">Ketuk untuk lihat poster →</span>
        </div>
      </section>

      {open && (
        <div
          className="acara-modal"
          role="dialog"
          aria-modal="true"
          aria-label={`Poster ${acara.judul}`}
          onClick={() => setOpen(false)}
          onKeyDown={(e) => { if (e.key === "Escape") setOpen(false); }}
          tabIndex={-1}
        >
          <button
            type="button"
            className="acara-modal-close"
            aria-label="Tutup"
            onClick={(e) => { e.stopPropagation(); setOpen(false); }}
          >
            ×
          </button>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={img} alt={`Poster ${acara.judul}`} className="acara-modal-img" />
          <div className="acara-modal-caption">
            <h2>{acara.judul}</h2>
            <p>{formatTanggal(acara.tglMulai)} — {formatTanggal(acara.tglSelesai)}</p>
          </div>
        </div>
      )}

      <style jsx>{`
        .acara-banner {
          display: grid;
          grid-template-columns: 96px 1fr;
          gap: 12px;
          padding: 10px;
          margin-top: 14px;
          cursor: pointer;
          align-items: center;
          text-align: left;
          border: 1px solid var(--border);
          transition: transform 0.15s ease;
        }
        .acara-banner:hover,
        .acara-banner:focus-visible {
          transform: translateY(-1px);
        }
        .acara-thumb {
          width: 96px;
          height: 96px;
          object-fit: cover;
          border-radius: 10px;
          background: var(--surface-2);
          display: block;
        }
        .acara-text {
          min-width: 0;
        }
        .acara-judul {
          margin: 2px 0 2px;
          font-size: 16px;
          line-height: 1.2;
        }
        .acara-hint {
          display: block;
          font-size: 11px;
          color: var(--accent, #1f5cff);
          margin-top: 6px;
          font-weight: 600;
        }
        .acara-modal {
          position: fixed;
          inset: 0;
          background: rgba(0, 0, 0, 0.82);
          z-index: 9999;
          display: grid;
          place-items: center;
          padding: 20px;
          overflow-y: auto;
        }
        .acara-modal-img {
          max-width: min(96vw, 820px);
          max-height: 78vh;
          object-fit: contain;
          border-radius: 12px;
          box-shadow: 0 20px 60px rgba(0, 0, 0, 0.6);
          background: #111;
        }
        .acara-modal-caption {
          color: #fff;
          text-align: center;
          margin-top: 12px;
          font-family: inherit;
        }
        .acara-modal-caption h2 {
          margin: 0 0 4px;
          font-size: 18px;
        }
        .acara-modal-caption p {
          margin: 0;
          opacity: 0.85;
          font-size: 13px;
        }
        .acara-modal-close {
          position: fixed;
          top: 16px;
          right: 16px;
          width: 40px;
          height: 40px;
          border-radius: 50%;
          background: rgba(255, 255, 255, 0.92);
          color: #111;
          border: 0;
          font-size: 22px;
          font-weight: 700;
          cursor: pointer;
          display: grid;
          place-items: center;
        }
      `}</style>
    </>
  );
}
