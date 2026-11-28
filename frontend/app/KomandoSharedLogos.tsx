import Image from "next/image";

const LOGOS = [
  ["media-center-komando", "Media Center Komando"],
  ["komando-r2", "Komando R2"],
  ["komando-r4", "Komando R4"],
  ["ir-lawyers", "IR Lawyers"],
  ["srikandi-komando", "Srikandi Komando"],
  ["komando-peduli", "Komando Peduli"],
  ["satgas-komando", "Satgas Komando"],
] as const;

export default function KomandoSharedLogos({ compact = false }: { compact?: boolean }) {
  return (
    <div className="kc-shared-logos" data-compact={compact} role="group" aria-label="Logo bersama Komando Batam">
      {LOGOS.map(([file, label]) => (
        <Image key={file} src={`/images/komando-login/${file}.png`} alt={label} width={64} height={64} unoptimized />
      ))}
    </div>
  );
}
