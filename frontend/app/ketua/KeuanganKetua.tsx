"use client";

import { useEffect, useState } from "react";
import { callGas } from "@/lib/gas";
import { formatRupiah } from "@/lib/utils";

type Transaksi = {
  tanggal: string;
  jenis: "Masuk" | "Keluar";
  nominal: number;
  kategori: string;
  keterangan: string;
};
type Keuangan = {
  bulan: string;
  pemasukan: number;
  pengeluaran: number;
  saldoBulan: number;
  transaksi: Transaksi[];
  dilewati: number;
};

export default function KeuanganKetua({ token }: { token: string }) {
  const [bulan, setBulan] = useState(() => new Intl.DateTimeFormat("sv-SE", {
    timeZone: "Asia/Jakarta", year: "numeric", month: "2-digit",
  }).format(new Date()));
  const [ulang, setUlang] = useState(0);
  const [data, setData] = useState<Keuangan | null>(null);
  const [gagal, setGagal] = useState(false);

  useEffect(() => {
    if (!bulan) return;
    let lanjut = true;
    callGas<Keuangan>("getRiwayatKetua", { bulan }, token)
      .then((r) => {
        if (!lanjut) return;
        if (r.ok && r.data?.bulan === bulan && Array.isArray(r.data.transaksi)) setData(r.data);
        else setGagal(true);
      })
      .catch(() => { if (lanjut) setGagal(true); });
    return () => { lanjut = false; };
  }, [bulan, token, ulang]);

  function resetHasil() {
    setGagal(false);
    setData(null);
  }

  function unduhCsv() {
    if (!data?.transaksi.length) return;
    const lines = [
      ["Tanggal", "Jenis", "Kategori", "Nominal", "Keterangan"],
      ...data.transaksi.map((item) => [item.tanggal, item.jenis, item.kategori, item.nominal, item.keterangan]),
    ];
    const cell = (value: string | number) => `"${String(value ?? "").replace(/"/g, '""')}"`;
    const csv = "\uFEFF" + lines.map((line) => line.map(cell).join(";")).join("\r\n");
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = `keuangan-komando-${bulan}.csv`;
    anchor.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  return (
    <section className="kc-panel ketua-panel" aria-labelledby="keuangan-heading">
      <header className="ketua-panel-head">
        <div><p className="kc-kicker">Kas komunitas</p><h2 id="keuangan-heading">Keuangan</h2></div>
      </header>
      <div className="ketua-form">
        <label>Bulan laporan
          <input type="month" min="2000-01" max="2099-12" value={bulan} onChange={(e) => {
            if (e.target.value === bulan) return;
            resetHasil();
            setBulan(e.target.value);
          }} />
        </label>
      </div>
      {!bulan && <p>Pilih bulan untuk melihat transaksi.</p>}
      {bulan && !data && !gagal && <p role="status">Memuat laporan keuangan.</p>}
      {gagal && <div role="alert">
        <p>Laporan belum dapat dimuat. Coba lagi atau hubungi admin bila masalah berlanjut.</p>
        <button type="button" className="kc-role-button" onClick={() => { resetHasil(); setUlang(ulang + 1); }}>Coba lagi</button>
      </div>}
      {data && <>
        <dl className="ketua-kas">
          <div><dt>Pemasukan</dt><dd>{formatRupiah(data.pemasukan)}</dd></div>
          <div><dt>Pengeluaran</dt><dd>{formatRupiah(data.pengeluaran)}</dd></div>
          <div><dt>Saldo bulan ini</dt><dd>{formatRupiah(data.saldoBulan)}</dd></div>
        </dl>
        <p className="ketua-help">Saldo bulan ini = pemasukan dikurangi pengeluaran pada bulan yang dipilih, tanpa saldo awal. Sumber: tab Keuangan.</p>
        {data.dilewati > 0 && <p role="status">{data.dilewati} baris terlewati karena tanggal tidak terbaca, atau jenis maupun nominal pada bulan ini tidak valid. Minta Admin memeriksa tab Keuangan.</p>}
        <h3>Rincian transaksi</h3>
        {data.transaksi.length === 0 ? <p>Belum ada transaksi tercatat untuk bulan ini.</p> : <>
          <button type="button" className="kc-role-button" onClick={unduhCsv}>Unduh CSV</button>
          <ul className="ketua-rules ketua-kas-list">
            {data.transaksi.map((item, index) => <li key={index}>
              <article>
                <div><small>{item.tanggal} · {item.jenis === "Masuk" ? "Pemasukan" : "Pengeluaran"}</small><h3>{item.kategori || "Tanpa kategori"}</h3></div>
                <strong>{formatRupiah(item.nominal)}</strong>
                {item.keterangan && <p>{item.keterangan}</p>}
              </article>
            </li>)}
          </ul></>}
      </>}
    </section>
  );
}
