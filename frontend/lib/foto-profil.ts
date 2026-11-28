/**
 * Foto profil anggota — cache lokal untuk tampilan cepat.
 *
 * Sumber kebenaran: backend GAS (`uploadFotoProfil`, `getFotoProfil`,
 * `hapusFotoProfil`). Identitas diambil dari sesi di server; ID dari klien
 * diabaikan. File disimpan di Drive Komando/Foto_Profil/ secara privat;
 * hanya ID file (bukan URL) yang tersimpan di sheet.
 *
 * localStorage HANYA cache data URL supaya Dashboard menampilkan foto segera
 * tanpa ronde jaringan. Kunci di-scope `komando_foto_` + id anggota sehingga
 * anggota lain pada perangkat yang sama tetap melihat foto masing-masing.
 */

const ALLOWED_TYPES = ["image/png", "image/webp", "image/jpeg"] as const;
const MAX_BYTES = 5 * 1024 * 1024;

export type FotoValidationError =
  | { kind: "type"; message: string }
  | { kind: "size"; message: string }
  | { kind: "decode"; message: string };

export type FotoResult =
  | { ok: true; dataUrl: string; mime: string; bytes: number; width: number; height: number }
  | { ok: false; error: FotoValidationError };

function storageKey(idAnggota: string): string {
  return `komando_foto_${idAnggota.toUpperCase()}`;
}

export function getFotoProfilLocal(idAnggota: string): string | null {
  if (typeof window === "undefined") return null;
  try {
    return localStorage.getItem(storageKey(idAnggota));
  } catch {
    return null;
  }
}

export function setFotoProfilLocal(idAnggota: string, dataUrl: string): boolean {
  if (typeof window === "undefined") return false;
  try {
    localStorage.setItem(storageKey(idAnggota), dataUrl);
    return true;
  } catch {
    return false;
  }
}

export function clearFotoProfilLocal(idAnggota: string): void {
  if (typeof window === "undefined") return;
  try {
    localStorage.removeItem(storageKey(idAnggota));
  } catch {
    /* ignore */
  }
}

async function fileToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error("Gagal baca file"));
    reader.readAsDataURL(file);
  });
}

async function decodeImage(dataUrl: string): Promise<{ width: number; height: number }> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve({ width: img.naturalWidth, height: img.naturalHeight });
    img.onerror = () => reject(new Error("decode"));
    img.src = dataUrl;
  });
}

export async function readAndValidateFoto(file: File): Promise<FotoResult> {
  if (!ALLOWED_TYPES.includes(file.type as (typeof ALLOWED_TYPES)[number])) {
    return {
      ok: false,
      error: { kind: "type", message: "Hanya PNG, WebP, atau JPEG yang didukung." },
    };
  }
  if (file.size > MAX_BYTES) {
    return {
      ok: false,
      error: { kind: "size", message: "Ukuran file melebihi 5 MB." },
    };
  }
  try {
    const dataUrl = await fileToDataUrl(file);
    const { width, height } = await decodeImage(dataUrl);
    if (!width || !height) {
      return { ok: false, error: { kind: "decode", message: "Gambar tidak dapat dibuka." } };
    }
    return { ok: true, dataUrl, mime: file.type, bytes: file.size, width, height };
  } catch {
    return { ok: false, error: { kind: "decode", message: "Gambar tidak dapat dibuka." } };
  }
}
