import { NextResponse } from "next/server";
import { guardServer } from "@/lib/security";
import { pollLogs } from "@/lib/demo";
export const dynamic = "force-dynamic";
export const GET = guardServer(async (req, id) => {
  if (process.env.DEMO_MODE !== "true") return NextResponse.json({ error: "Not found" }, { status: 404 });
  const since = Math.max(0, parseInt(req.nextUrl.searchParams.get("since") ?? "0", 10) || 0);
  return NextResponse.json(pollLogs(id, since));
});
