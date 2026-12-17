// بيشتغل في Edge (middleware) وفي Node
export const COOKIE = "panel_session";
export async function sessionToken(): Promise<string | null> {
  const pw = process.env.APP_PASSWORD, sec = process.env.SESSION_SECRET;
  if (!pw || !sec || sec.length < 16) return null;
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(`${pw}:${sec}`));
  return Array.from(new Uint8Array(buf)).map((b) => b.toString(16).padStart(2, "0")).join("");
}
