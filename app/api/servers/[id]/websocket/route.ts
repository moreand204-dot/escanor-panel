import { NextResponse } from "next/server";
import { guardServer } from "@/lib/security";
import { getWebsocket } from "@/lib/pterodactyl";
export const dynamic = "force-dynamic";
export const GET = guardServer(async (_r, id) => NextResponse.json(await getWebsocket(id)), 60);
