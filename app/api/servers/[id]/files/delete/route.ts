import { NextResponse } from "next/server";
import { guardServer, readJson, safeName, safePath } from "@/lib/security";
import { PanelError, deleteFiles } from "@/lib/pterodactyl";
export const POST = guardServer(async (req, id) => {
  const b = await readJson(req);
  if (!Array.isArray(b.names) || b.names.length === 0 || b.names.length > 100) throw new PanelError(400, "Invalid names");
  await deleteFiles(id, safePath(String(b.root ?? "/")), b.names.map(safeName));
  return NextResponse.json({ ok: true });
}, 60);
