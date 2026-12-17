import { NextResponse } from "next/server";
import { guardServer, readJson } from "@/lib/security";
import { PanelError, sendPower, PowerSignal } from "@/lib/pterodactyl";
const SIGNALS = ["start", "stop", "restart", "kill"];
export const POST = guardServer(async (req, id) => {
  const { signal } = await readJson(req);
  if (typeof signal !== "string" || !SIGNALS.includes(signal)) throw new PanelError(400, "Invalid signal");
  await sendPower(id, signal as PowerSignal);
  return NextResponse.json({ ok: true });
}, 60);
