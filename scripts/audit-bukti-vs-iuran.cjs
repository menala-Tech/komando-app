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

// Endpoint `getRiwayatAdmin` membaca mundur dari baris terakhir dan clamp
// limit server ke 2000. Kalau sheet punya >2000 bukti per bulan, panggilan
// tunggal hanya memperlihatkan yang terbaru dan rekonsiliasi jadi tidak
// lengkap. Partisi per bulan + flag truncation supaya audit fail-safe.
const SERVER_LIMIT = 2000;
const BULAN_ID = ["Januari", "Februari", "Maret", "April", "Mei", "Juni",
  "Juli", "Agustus", "September", "Oktober", "November", "Desember"];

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

async function fetchVerifiedForMonth(bulan, jenis) {
  const rows = await callGas("getRiwayatAdmin", {
    tahun, bulan, jenis, status: "DIVERIFIKASI", limit: SERVER_LIMIT,
  });
  const data = Array.isArray(rows) ? rows : [];
  return { rows: data, truncated: data.length >= SERVER_LIMIT };
}

// Bukti dengan periode rusak tidak akan dikembalikan saat filter tahun
// diisi (server mengharuskan period valid). Ambil terpisah tanpa filter
// tahun dan laporkan sebagai periode tidak diketahui.
async function fetchInvalidPeriodProofs() {
  const rows = await callGas("getRiwayatAdmin", {
    status: "DIVERIFIKASI", limit: SERVER_LIMIT,
  });
  const data = Array.isArray(rows) ? rows : [];
  return {
    rows: data.filter((row) => row.bulan < 0 || row.bulan > 11 || !row.tahun),
    truncated: data.length >= SERVER_LIMIT,
  };
}

async function main() {
  const truncationFlags = [];
  const mismatches = [];
  let totalValid = 0;

  for (let bulan = 0; bulan < 12; bulan++) {
    for (const jenis of ["Bike", "Car"]) {
      const { rows, truncated } = await fetchVerifiedForMonth(bulan, jenis);
      totalValid += rows.length;
      if (truncated) truncationFlags.push(`${jenis} ${BULAN_ID[bulan]} ${tahun}`);
      if (!rows.length) continue;
      const belum = await callGas("getListBelumBayar", { bulan, jenis });
      const belumIds = new Set((belum.rows || []).map((r) => String(r.idAnggota).toUpperCase()));
      for (const row of rows) {
        const id = String(row.idAnggota).toUpperCase();
        if (belumIds.has(id)) {
          mismatches.push({ idAnggota: id, nama: row.nama, jenis,
            bulan: bulan + 1, tahun, buktiId: row.buktiId, verifiedAt: row.verifiedAt });
        }
      }
    }
  }

  const invalid = await fetchInvalidPeriodProofs();
  console.log(`Bukti DIVERIFIKASI tahun ${tahun} (periode valid): ${totalValid}`);
  console.log(`Bukti DIVERIFIKASI periode invalid (semua tahun, maks ${SERVER_LIMIT}): ${invalid.rows.length}`);

  if (truncationFlags.length) {
    console.log(`\n[INCOMPLETE] Server limit ${SERVER_LIMIT} tercapai untuk: ${truncationFlags.join(", ")}.`);
    console.log("Audit ini TIDAK LENGKAP untuk bulan di atas. Jangan simpulkan 'all clear' pada bulan tersebut.");
  }
  if (invalid.truncated) {
    console.log(`[INCOMPLETE] Fetch bukti periode invalid juga tercapai ${SERVER_LIMIT}; mungkin masih ada lainnya.`);
  }

  if (invalid.rows.length) {
    console.log(`\n[WARN] ${invalid.rows.length} bukti DIVERIFIKASI dengan periode tidak dikenali:`);
    for (const row of invalid.rows.slice(0, 30)) {
      console.log(`  ${row.buktiId} · ${row.idAnggota} · ${row.jenis} · tanggalUpload ${row.tanggalUpload} · verifiedAt ${row.verifiedAt}`);
    }
    if (invalid.rows.length > 30) console.log(`  ... (+${invalid.rows.length - 30} lainnya)`);
  }

  if (!mismatches.length && !truncationFlags.length && !invalid.rows.length) {
    console.log("\nTidak ada ketidaksesuaian: semua bukti DIVERIFIKASI tercentang di tab iuran dan tidak ada periode rusak.");
    return;
  }
  if (mismatches.length) {
    console.log(`\n${mismatches.length} ketidaksesuaian (bukti DIVERIFIKASI tetapi checkbox kosong):`);
    for (const row of mismatches) {
      console.log(`  ${row.idAnggota} · ${row.nama} · ${row.jenis} · ${row.bulan}/${row.tahun} · ${row.buktiId}`);
    }
  }
  console.log("\nSkrip ini hanya membaca. Perbaikan centang harus dilakukan Owner via tab Admin.");
}

main().catch((err) => { console.error(err.message); process.exit(1); });
