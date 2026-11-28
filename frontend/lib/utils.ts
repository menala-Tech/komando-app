import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatRupiah(n: number | string | null | undefined) {
  if (n == null || n === "") return "Rp 0";
  const num = typeof n === "string" ? Number(n) : n;
  if (!Number.isFinite(num)) return "Rp 0";
  return "Rp " + num.toLocaleString("id-ID");
}

export function parseRupiah(s: string): number {
  return Number(s.replace(/\D/g, "")) || 0;
}
