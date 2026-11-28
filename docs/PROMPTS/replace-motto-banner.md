# Prompt — Ganti Teks Motto dengan Banner Grafis

> Paste prompt di bawah ke sesi Claude Code baru di folder
> `D:\MENALA\CODEX\Workspace\komando-app\`.

---

Di PWA KOMANDO Batam, saat ini motto ditampilkan sebagai teks styled:

```
"Tidak Harus Sedarah Untuk Bersaudara"
SALAM SATU ASPAL
```

Ganti menjadi gambar banner `motto-banner.webp` (sudah ada di `frontend/public/motto-banner.webp` dan `assets/motto-banner.webp`).

## Scope perubahan

Replace blok motto-text di **2 file**:

1. `frontend/app/login/page.tsx` — cari blok yang render `mottoMain` + `mottoTag` (sekitar baris 143-162), ganti dengan `<Image src="/motto-banner.webp" ... />`
2. `frontend/app/minta-akses/page.tsx` — kalau ada blok motto serupa, ganti juga (cek dulu)

## Persyaratan visual

- Gambar `motto-banner.webp` sudah berisi dua bagian dalam satu banner: pita merah "TIDAK HARUS SEDARAH UNTUK BERSAUDARA" + kotak putih "SALAM SATU ASPAL" dengan garis diagonal pemisah. Jangan tambahkan teks di atasnya.
- Tampilkan banner **full-width container (max 360px)**, centered horizontally, di posisi yang sama dengan motto teks sebelumnya (antara wordmark KOMANDO BATAM dan form glass).
- Pakai `next/image` dengan `width={360} height={70}` dan `className="w-full h-auto"`, tanpa background tambahan (banner-nya sudah punya ground sendiri).
- Beri margin vertical yang cukup (`margin: 14px auto` atau mirip), rapih di mobile 375px.
- Jangan hapus sumber `mottoUtama` dari Config — biarkan tetap tersedia untuk template WA yang di-generate server-side.

## Implementasi

1. Edit `frontend/app/login/page.tsx`:
   - Hapus blok `<div className="italic text-center mt-3 ...">` yang berisi `mottoMain` + `mottoTag`
   - Hapus juga `mottoParts`, `mottoMain`, `mottoTag` kalau tidak dipakai lain
   - Insert `<Image src="/motto-banner.webp" alt="Motto Komando: Tidak Harus Sedarah Untuk Bersaudara — Salam Satu Aspal" width={360} height={70} className="w-full h-auto mt-4" priority />` di posisi yang sama (di dalam container centered, antara wordmark dan form)
2. Edit `frontend/app/minta-akses/page.tsx` dengan pola yang sama kalau ada motto teks
3. Verify dengan navigate ke `http://localhost:3042/login` dan `/minta-akses`, screenshot mobile viewport 375×812

## Yang TIDAK boleh diubah

- Komposisi layout lain (ketua badge top-right, logo bersama banner, form glass, links)
- Variable `mottoUtama` di `lib/gas.ts` dan di tab Config GAS — tetap dipakai oleh template WA broadcast
- `app/globals.css` (banner render langsung dari `<Image>`, tidak perlu CSS baru)

## Verifikasi

1. `curl http://localhost:3042/login` → status 200
2. Buka di browser 375px width → motto baru tampil sebagai banner grafis, bukan teks
3. Tidak ada console error di browser (F12)
4. Lighthouse accessibility tidak turun (alt text harus deskriptif)

Selesai.
