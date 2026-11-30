"use client";

import Image from "next/image";
import { useState } from "react";
import { QRCodeSVG } from "qrcode.react";
import { UserRound, ScanLine } from "lucide-react";
import { useAnggota } from "../layout";
import KomandoSharedLogos from "../../KomandoSharedLogos";

function FotoKartu({ src }: { src: string | null }) {
  const [failed, setFailed] = useState(false);
  if (!src || failed) {
    return <div className="kc-id-empty"><UserRound aria-hidden="true" /><small>Tanpa foto</small></div>;
  }

  return <Image src={src} alt="Foto anggota" fill sizes="113px" unoptimized onError={() => setFailed(true)} />;
}

export default function KartuPage() {
  const { profil, fotoProfil, showSample } = useAnggota();
  const isBike = profil.jenis === "Bike";
  const active = profil.status.trim().toUpperCase() === "AKTIF";
  const namaAnggota = profil.nama.toLocaleLowerCase("id-ID")
    .replace(/(^|[^\p{L}\p{M}])\p{L}/gu, (awal) => awal.toLocaleUpperCase("id-ID"));

  return (
    <section className="kc-page kc-card-page">
      <header className="kc-page-head">
        <p className="kc-kicker">Keanggotaan</p>
        <h1>Kartu Anggota</h1>
        <p>Identitas anggota Komando Batam.</p>
      </header>
      <article className="kc-idcard" data-jenis={profil.jenis} aria-label="Kartu identitas anggota">
        <header className="kc-id-brand">
          <div className="kc-co-brand">
            <div className="kc-id-wordmark">
              <div className="kc-wordmark">KOMANDO</div>
              <span>BATAM · Kartu anggota digital</span>
              <span className="kc-community-name">Komunitas Driver Online (KOMANDO)</span>
            </div>
            <KomandoSharedLogos compact />
          </div>
          <span className="kc-id-status" data-active={active}>{profil.status}</span>
        </header>
        <div className="kc-id-main">
          <div className="kc-id-photo">
            {showSample ? (
              <Image className="kc-id-demo-photo" src="/images/demo-foto-anggota-pexels.jpg" alt="Potret stok untuk contoh tampilan" fill sizes="113px" unoptimized />
            ) : <FotoKartu key={fotoProfil} src={fotoProfil} />}
          </div>
          <div className="kc-id-copy">
            <p className="kc-kicker">Nama anggota</p>
            <h2>{namaAnggota}</h2>
            {profil.jabatan && <p className="kc-id-jabatan">{profil.jabatan}</p>}
            <dl className="kc-id-data">
              <div><dt>ID Anggota</dt><dd>{profil.id}</dd></div>
              <div><dt>Divisi</dt><dd>{isBike ? "R2 · Motor" : "R4 · Mobil"}</dd></div>
              {profil.plat && <div><dt>Nomor kendaraan</dt><dd>{profil.plat}</dd></div>}
              <div><dt>Bergabung</dt><dd>{profil.tglGabung || "—"}</dd></div>
            </dl>
          </div>
          <div className="kc-id-qr">
            <QRCodeSVG value={profil.id} size={112} marginSize={4} bgColor="#FFFFFF" fgColor="#000000" level="M" title="Kode QR identitas anggota" />
            <span><ScanLine size={13} aria-hidden="true" /> Pindai ID</span>
          </div>
        </div>
        {showSample && <p className="kc-id-demo-label">Foto contoh · Bukan anggota</p>}
        <footer className="kc-id-footer"><span>BATAM · KEPULAUAN RIAU</span><span>Berlaku selama menjadi anggota</span></footer>
      </article>
      <p className="kc-card-hint">Simpan tangkapan layar untuk akses cepat. Bagikan kartu hanya jika diperlukan.</p>
    </section>
  );
}
