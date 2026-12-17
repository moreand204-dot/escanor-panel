import { NextRequest, NextResponse } from "next/server";
import { COOKIE, sessionToken } from "@/lib/session";

const fails = new Map<string, { n: number; reset: number }>();
export async function POST(req: NextRequest) {
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0].trim() ?? "unknown";
  const now = Date.now();
  const f = fails.get(ip);
  if (f && f.reset > now && f.n >= 5) return NextResponse.json({ error: "Too many attempts" }, { status: 429 });

  const { password } = await req.json().catch(() => ({ password: "" }));
  const token = await sessionToken();
  if (!token) return NextResponse.json({ error: "Server not configured" }, { status: 500 });

  if (typeof password !== "string" || password !== process.env.APP_PASSWORD) {
    fails.set(ip, { n: (f && f.reset > now ? f.n : 0) + 1, reset: now + 10 * 60_000 });
    return NextResponse.json({ error: "Wrong password" }, { status: 401 });
  }
  const res = NextResponse.json({ ok: true });
  res.cookies.set(COOKIE, token, { httpOnly: true, secure: true, sameSite: "strict", path: "/", maxAge: 60 * 60 * 24 * 7 });
  return res;
}
