import { NextResponse } from "next/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// Lightweight liveness probe for Coolify's health check. Intentionally does NOT
// touch the DB — a transient Postgres blip should not make the orchestrator
// kill an otherwise-healthy container. Returns 200 as long as the Node process
// can serve requests.
export function GET() {
  return NextResponse.json({ status: "ok" });
}
