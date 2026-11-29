export const jabatanPengurus = [
  "Ketua Umum", "Wakil Ketua", "Sekretaris", "Bendahara", "Koordinator R2",
  "Koordinator R4", "Pengurus", "Kasatgas", "Wakasatgas", "Satgas",
] as const;

export function isSatgas(jabatan?: string) {
  return /^(kasatgas|wakasatgas|satgas)$/i.test(jabatan?.trim() || "");
}
