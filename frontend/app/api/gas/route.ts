/**
 * Proxy ke GAS Web App.
 * URL GAS disimpan di env GAS_WEB_APP_URL (server-side only, tidak expose ke browser).
 * Semua request POST dari frontend diteruskan ke GAS dengan body apa adanya.
 */

import { NextRequest, NextResponse } from "next/server";

const GAS_URL = process.env.GAS_WEB_APP_URL;

export async function POST(req: NextRequest) {
  if (!GAS_URL) {
    return NextResponse.json(
      { ok: false, error: "GAS_WEB_APP_URL belum di-set di env" },
      { status: 500 },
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
        { status: 502 },
      );
    }

    const text = await upstream.text();
    try {
      const data = JSON.parse(text);
      return NextResponse.json(data);
    } catch {
      return NextResponse.json(
        { ok: false, error: "UPSTREAM_INVALID_JSON", raw: text.slice(0, 200) },
        { status: 502 },
      );
    }
  } catch (err) {
    return NextResponse.json(
      { ok: false, error: String(err instanceof Error ? err.message : err) },
      { status: 500 },
    );
  }
}

export async function GET() {
  return NextResponse.json({
    ok: true,
    service: "komando-frontend-gas-proxy",
    gasUrlConfigured: Boolean(GAS_URL),
  });
}
