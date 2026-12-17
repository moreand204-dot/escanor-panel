import { NextResponse } from "next/server";
import { guardServer, readJson, safeName, safePath } from "@/lib/security";
import { renameFile } from "@/lib/pterodactyl";
export const POST = guardServer(async (req, id) => {
  const b = await readJson(req);
  await renameFile(id, safePath(String(b.root ?? "/")), safeName(b.from), safeName(b.to));
  return NextResponse.json({ ok: true });
}, 60);
