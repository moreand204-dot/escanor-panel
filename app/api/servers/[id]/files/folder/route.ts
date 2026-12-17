import { NextResponse } from "next/server";
import { guardServer, readJson, safeName, safePath } from "@/lib/security";
import { createFolder } from "@/lib/pterodactyl";
export const POST = guardServer(async (req, id) => {
  const b = await readJson(req);
  await createFolder(id, safePath(String(b.root ?? "/")), safeName(b.name));
  return NextResponse.json({ ok: true });
}, 60);
