"use client";
import { useState } from "react";
import { post } from "@/lib/fetcher";

export default function Login() {
  const [pw, setPw] = useState(""); const [err, setErr] = useState("");
  async function submit(e: React.FormEvent) {
    e.preventDefault(); setErr("");
    try { await post("/api/login", { password: pw }); window.location.href = "/"; }
    catch (x: any) { setErr(x.message); }
  }
  return (
    <form onSubmit={submit} className="mx-auto mt-24 max-w-sm space-y-3 rounded-xl border border-line bg-card p-5">
      <h1 className="text-lg font-bold">𝐄𝐒𝐂𝐀𝐍𝛩𝐑 بانل</h1>
      <input type="password" value={pw} onChange={(e) => setPw(e.target.value)} placeholder="كلمة المرور"
        className="w-full rounded-lg border border-line bg-bg px-3 py-2 outline-none focus:border-ram" autoFocus />
      {err && <p className="text-sm text-red-400">{err}</p>}
      <button className="btn w-full">دخول</button>
    </form>
  );
}
