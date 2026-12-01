/**
 * Proxy ke GAS Web App.
 * URL GAS disimpan di env GAS_WEB_APP_URL (server-side only, tidak expose ke browser).
 * Semua request POST dari frontend diteruskan ke GAS dengan body apa adanya.
 */

import { NextRequest, NextResponse } from "next/server";

const GAS_URL = process.env.GAS_WEB_APP_URL;

// Origin yang boleh memanggil endpoint ini dari luar PWA sendiri.
// Bookmarklet KOMANDO Hub berjalan di web.whatsapp.com, jadi domain itu
// harus eksplisit diizinkan (bukan wildcard, supaya tidak mengizinkan
// situs lain menyadap token admin).
const CORS_ALLOWED_ORIGINS = new Set<string>([
  "https://web.whatsapp.com",
  "http://localhost:3000",
  "http://localhost:3042",
]);

function corsHeaders(origin: string | null) {
  const headers: Record<string, string> = { Vary: "Origin" };
  if (origin && CORS_ALLOWED_ORIGINS.has(origin)) {
    headers["Access-Control-Allow-Origin"] = origin;
    headers["Access-Control-Allow-Methods"] = "POST, OPTIONS";
    headers["Access-Control-Allow-Headers"] = "Content-Type";
    headers["Access-Control-Max-Age"] = "600";
  }
  return headers;
}

export async function OPTIONS(req: NextRequest) {
  const origin = req.headers.get("origin");
  return new NextResponse(null, { status: 204, headers: corsHeaders(origin) });
}

export async function POST(req: NextRequest) {
  const origin = req.headers.get("origin");
  const cors = corsHeaders(origin);

  if (!GAS_URL) {
    return NextResponse.json(
      { ok: false, error: "GAS_WEB_APP_URL belum di-set di env" },
      { status: 500, headers: cors },
    );
  }

  try {
    const body = await req.json();
    const upstream = await fetch(GAS_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
      redirect: "follow",
    });

    if (!upstream.ok) {
      return NextResponse.json(
        { ok: false, error: `UPSTREAM_${upstream.status}` },
        { status: 502, headers: cors },
      );
    }

    const text = await upstream.text();
    try {
      const data = JSON.parse(text);
      return NextResponse.json(data, { headers: cors });
    } catch {
      return NextResponse.json(
        { ok: false, error: "UPSTREAM_INVALID_JSON", raw: text.slice(0, 200) },
        { status: 502, headers: cors },
      );
    }
  } catch (err) {
    return NextResponse.json(
      { ok: false, error: String(err instanceof Error ? err.message : err) },
      { status: 500, headers: cors },
    );
  }
}

export async function GET(req: NextRequest) {
  const origin = req.headers.get("origin");
  return NextResponse.json(
    {
      ok: true,
      service: "komando-frontend-gas-proxy",
      gasUrlConfigured: Boolean(GAS_URL),
    },
    { headers: corsHeaders(origin) },
  );
}
