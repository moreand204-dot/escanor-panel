import { NextResponse } from "next/server";
import { guardServer, readJson } from "@/lib/security";
import { PanelError, sendCommand } from "@/lib/pterodactyl";
export const POST = guardServer(async (req, id) => {
  const { command } = await readJson(req);
  if (typeof command !== "string" || !command.trim() || command.length > 1000 || /[\r\n\0]/.test(command)) {
    throw new PanelError(400, "Invalid command");
  }
  await sendCommand(id, command);
  return NextResponse.json({ ok: true });
}, 120);
