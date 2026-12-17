import { NextResponse } from "next/server";
import { guardServer, readJson, safeName } from "@/lib/security";
import { createBackup, listBackups } from "@/lib/pterodactyl";
export const dynamic = "force-dynamic";
export const GET = guardServer(async (_r, id) => NextResponse.json(await listBackups(id)));
export const POST = guardServer(async (req, id) => {
  const b = await readJson(req).catch(() => ({} as Record<string, unknown>));
  await createBackup(id, b.name ? safeName(b.name) : undefined);
  return NextResponse.json({ ok: true });
}, 10);
