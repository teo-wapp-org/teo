import { NextResponse } from "next/server";

/** Endpoint público de disponibilidad para monitoreo externo (#53). Sin secretos ni llamadas pesadas. */
export function GET() {
  return NextResponse.json(
    {
      ok: true,
      service: "teo-web",
      timestamp: new Date().toISOString(),
    },
    {
      status: 200,
      headers: { "Cache-Control": "no-store" },
    },
  );
}
