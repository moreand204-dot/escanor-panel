import { NextResponse } from "next/server";
import { guardServer, safePath } from "@/lib/security";
import { PanelError, writeFile } from "@/lib/pterodactyl";
export const POST = guardServer(async (req, id) => {
  const file = safePath(req.nextUrl.searchParams.get("file"));
  const content = await req.text();
  if (content.length > 2_000_000) throw new PanelError(413, "File too large (max 2MB)");
  await writeFile(id, file, content);
  return NextResponse.json({ ok: true });
}, 60);
