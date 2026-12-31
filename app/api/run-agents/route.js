import { NextResponse } from "next/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request) {
  const secret = process.env.CRON_SECRET;

  if (!secret) {
    return NextResponse.json(
      { ok: false, error: "CRON_SECRET is not configured" },
      { status: 503 }
    );
  }

  if (request.headers.get("authorization") !== `Bearer ${secret}`) {
    return NextResponse.json({ ok: false, error: "Unauthorized" }, { status: 401 });
  }

  // Safe starter: paper mode only. Add strategy evaluation and simulated
  // order execution here; do not place live orders from this endpoint.
  return NextResponse.json({
    ok: true,
    mode: "paper",
    status: "agent runner scaffold is ready",
    executed: false,
    timestamp: new Date().toISOString(),
  });
}

export function GET() {
  return NextResponse.json(
    { ok: false, error: "Use POST to run agents" },
    { status: 405, headers: { Allow: "POST" } }
  );
}
