import { NextResponse } from "next/server";
import { guardServer, safePath } from "@/lib/security";
import { listFiles } from "@/lib/pterodactyl";
export const dynamic = "force-dynamic";
export const GET = guardServer(async (req, id) => {
  const dir = safePath(req.nextUrl.searchParams.get("directory"));
  return NextResponse.json(await listFiles(id, dir));
});
