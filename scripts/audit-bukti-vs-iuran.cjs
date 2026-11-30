// Audit read-only: bandingkan bukti DIVERIFIKASI (tab Bukti) dengan centang
// bulan di Iuran_Bike/Iuran_Car. Tidak menulis apa pun ke spreadsheet.
//
// Menampilkan baris di mana bukti berstatus DIVERIFIKASI tetapi checkbox
// bulan terkait masih kosong. Berguna untuk kasus seperti insiden rekonsiliasi
// Bukti November 2026 yang diverifikasi dengan `bulan:-1`.
//
// Penggunaan:
//   GAS_WEB_APP_URL=<url deployment> \
//   KOMANDO_ADMIN_TOKEN=<token admin> \
//     node scripts/audit-bukti-vs-iuran.cjs [tahun]
//
// Token admin diambil dari `localStorage.komando_session` setelah login sebagai
// admin pada PWA. Skrip ini hanya membaca endpoint `getRiwayatAdmin` dan
// `getListBelumBayar`; tidak pernah mengirim `verifyBukti` atau yang serupa.

const gasUrl = process.env.GAS_WEB_APP_URL;
const token = process.env.KOMANDO_ADMIN_TOKEN;
const tahun = Number(process.argv[2] || new Date().getFullYear());

if (!gasUrl || !token) {
  console.error("Set GAS_WEB_APP_URL dan KOMANDO_ADMIN_TOKEN terlebih dahulu.");
  process.exit(2);
}

async function callGas(action, payload = {}) {
  const response = await fetch(gasUrl, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ action, payload, sessionToken: token }),
  });
  if (!response.ok) throw new Error(`HTTP ${response.status} untuk ${action}`);
  const result = await response.json();
  if (!result.ok) throw new Error(`${action}: ${result.error || "gagal"}`);
  return result.data;
}

async function main() {
  const verified = await callGas("getRiwayatAdmin", { tahun, status: "DIVERIFIKASI", limit: 5000 });
  const rows = Array.isArray(verified) ? verified : [];
  console.log(`Bukti DIVERIFIKASI tahun ${tahun}: ${rows.length}`);

  const perBulan = new Map();
  for (const row of rows) {
    if (row.bulan < 0 || row.bulan > 11) continue;
    const key = `${row.jenis}:${row.bulan}`;
    if (!perBulan.has(key)) perBulan.set(key, []);
    perBulan.get(key).push(row);
  }

  const mismatches = [];
  for (const [key, bukti] of perBulan) {
    const [jenis, bulanStr] = key.split(":");
    const bulan = Number(bulanStr);
    const data = await callGas("getListBelumBayar", { bulan, jenis });
    const belumBayarIds = new Set((data.rows || []).map((r) => String(r.idAnggota).toUpperCase()));
    for (const row of bukti) {
      const id = String(row.idAnggota).toUpperCase();
      if (belumBayarIds.has(id)) {
        mismatches.push({ idAnggota: id, nama: row.nama, jenis, bulan: bulan + 1, tahun,
          buktiId: row.buktiId, verifiedAt: row.verifiedAt });
      }
    }
  }

  const bulanInvalid = rows.filter((row) => row.bulan < 0 || row.bulan > 11);
  if (bulanInvalid.length) {
    console.log(`\n[WARN] ${bulanInvalid.length} bukti DIVERIFIKASI dengan periode invalid (bulan:-1 dst.):`);
    for (const row of bulanInvalid.slice(0, 20)) {
      console.log(`  ${row.buktiId} · ${row.idAnggota} · ${row.jenis} · verifiedAt ${row.verifiedAt}`);
    }
  }

  if (!mismatches.length) {
    console.log("\nTidak ada ketidaksesuaian: semua bukti DIVERIFIKASI (bulan valid) tercentang di tab iuran.");
    return;
  }
  console.log(`\n${mismatches.length} ketidaksesuaian (bukti DIVERIFIKASI tetapi checkbox kosong):`);
  for (const row of mismatches) {
    console.log(`  ${row.idAnggota} · ${row.nama} · ${row.jenis} · ${row.bulan}/${row.tahun} · ${row.buktiId}`);
  }
  console.log("\nSkrip ini hanya membaca. Perbaikan centang harus dilakukan Owner via tab Admin.");
}

main().catch((err) => { console.error(err.message); process.exit(1); });
