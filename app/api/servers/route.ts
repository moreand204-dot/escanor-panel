import { NextResponse } from "next/server";
import { guard } from "@/lib/security";
import { listServers } from "@/lib/pterodactyl";
export const dynamic = "force-dynamic";
export const GET = guard(async () => NextResponse.json(await listServers()));
