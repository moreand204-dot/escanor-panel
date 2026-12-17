"use client";
import { useState } from "react";
import { post } from "@/lib/fetcher";

export default function PowerButtons({ id, state, onChange }: { id: string; state?: string; onChange: () => void }) {
  const [busy, setBusy] = useState(false); const [err, setErr] = useState("");
  async function send(signal: string) {
    if (signal === "kill" && !confirm("إيقاف إجباري؟ ممكن يضيع تقدم غير محفوظ.")) return;
    setBusy(true); setErr("");
    try { await post(`/api/servers/${id}/power`, { signal }); setTimeout(onChange, 1200); setTimeout(onChange, 4000); }
    catch (e: any) { setErr(e.message); }
    finally { setBusy(false); }
  }
  const off = state === "offline";
  return (
    <div>
      <div className="flex flex-wrap gap-2">
        <button className="btn text-green-400" disabled={busy || !off} onClick={() => send("start")}>تشغيل</button>
        <button className="btn text-yellow-300" disabled={busy || off} onClick={() => send("restart")}>إعادة</button>
        <button className="btn text-red-400" disabled={busy || off} onClick={() => send("stop")}>إيقاف</button>
        <button className="btn text-red-600" disabled={busy || off} onClick={() => send("kill")}>إجباري</button>
      </div>
      {err && <p className="mt-1 text-xs text-red-400">{err}</p>}
    </div>
  );
}
