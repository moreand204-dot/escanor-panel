import "server-only";
import { NextRequest, NextResponse } from "next/server";
import { PanelError } from "./pterodactyl";

// Rate limit بسيط في الذاكرة (لكل instance). لحماية أقوى استخدم Upstash/Vercel KV.
const hits = new Map<string, { n: number; reset: number }>();
function limited(key: string, limit: number): boolean {
  const now = Date.now();
  const h = hits.get(key);
  if (!h || h.reset < now) { hits.set(key, { n: 1, reset: now + 60_000 }); return false; }
  h.n++;
  if (hits.size > 5000) for (const [k, v] of hits) if (v.reset < now) hits.delete(k);
  return h.n > limit;
}

export const ID_RE = /^[a-zA-Z0-9-]{1,40}$/;

export function safePath(p: string | null, fallback = "/"): string {
  const v = p ?? fallback;
  if (!v.startsWith("/") || v.length > 1024 || v.includes("\0") || v.split("/").includes("..")) {
    throw new PanelError(400, "Invalid path");
  }
  return v;
}
export function safeName(n: unknown): string {
  if (typeof n !== "string" || !n || n.length > 255 || n.includes("/") || n.includes("\0") || n === "." || n === "..") {
    throw new PanelError(400, "Invalid name");
  }
  return n;
}
export async function readJson(req: NextRequest): Promise<Record<string, unknown>> {
  try { const j = await req.json(); if (j && typeof j === "object") return j; } catch {}
  throw new PanelError(400, "Invalid JSON body");
}

type Handler = (req: NextRequest, id: string) => Promise<Response>;

function fail(e: unknown) {
  if (e instanceof PanelError) {
    return NextResponse.json({ error: e.message }, { status: e.status >= 500 ? 502 : e.status });
  }
  return NextResponse.json({ error: "Internal error" }, { status: 500 }); // مفيش تفاصيل ولا لوج للمفتاح
}
function ip(req: NextRequest) {
  return req.headers.get("x-forwarded-for")?.split(",")[0].trim() ?? "unknown";
}

/** يغلّف route فيه [id]: rate limit + تحقق من الـ id + معالجة أخطاء موحدة */
export function guardServer(handler: Handler, limit = 600) {
  return async (req: NextRequest, ctx: { params: { id: string } }) => {
    if (limited(`${ip(req)}:${req.method}`, limit)) return NextResponse.json({ error: "Too many requests" }, { status: 429 });
    if (!ID_RE.test(ctx.params.id)) return NextResponse.json({ error: "Invalid server id" }, { status: 400 });
    try { return await handler(req, ctx.params.id); } catch (e) { return fail(e); }
  };
}
export function guard(handler: (req: NextRequest) => Promise<Response>, limit = 600) {
  return async (req: NextRequest) => {
    if (limited(`${ip(req)}:${req.method}:list`, limit)) return NextResponse.json({ error: "Too many requests" }, { status: 429 });
    try { return await handler(req); } catch (e) { return fail(e); }
  };
}
