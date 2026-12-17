import { NextRequest, NextResponse } from "next/server";
import { COOKIE, sessionToken } from "@/lib/session";

export async function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;
  if (pathname === "/login" || pathname === "/api/login") return NextResponse.next();

  const expected = await sessionToken();
  const ok = expected !== null && req.cookies.get(COOKIE)?.value === expected;
  if (ok) return NextResponse.next();

  if (expected === null) {
    return new NextResponse("APP_PASSWORD / SESSION_SECRET غير مضبوطين", { status: 500 });
  }
  if (pathname.startsWith("/api/")) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  return NextResponse.redirect(new URL("/login", req.url));
}
export const config = { matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"] };
