import { NextResponse } from "next/server";
import { guardServer, safePath } from "@/lib/security";
import { readFile } from "@/lib/pterodactyl";
export const dynamic = "force-dynamic";
export const GET = guardServer(async (req, id) => {
  const file = safePath(req.nextUrl.searchParams.get("file"));
  const text = await readFile(id, file);
  return new NextResponse(text, { headers: { "Content-Type": "text/plain; charset=utf-8" } });
});
