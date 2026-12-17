"use client";
import { useState } from "react";
import useSWR from "swr";
import { fetcher, post } from "@/lib/fetcher";
import { bytes } from "@/lib/format";
import type { Backup } from "@/lib/pterodactyl";

export default function Backups({ id }: { id: string }) {
  const { data, mutate, isLoading } = useSWR<Backup[]>(`/api/servers/${id}/backups`, fetcher, { refreshInterval: 10000 });
  const [busy, setBusy] = useState(false); const [err, setErr] = useState("");
  async function create() {
    setBusy(true); setErr("");
    try { await post(`/api/servers/${id}/backups`, {}); await mutate(); } catch (e: any) { setErr(e.message); } finally { setBusy(false); }
  }
  return (
    <div className="space-y-3">
      <button className="btn" disabled={busy} onClick={create}>{busy ? "بيتعمل..." : "+ نسخة احتياطية جديدة"}</button>
      {err && <p className="text-xs text-red-400">{err}</p>}
      <div className="divide-y divide-line overflow-hidden rounded-xl border border-line bg-card">
        {isLoading && <p className="p-3 text-sm text-zinc-400">جاري التحميل...</p>}
        {data?.map((b) => (
          <div key={b.uuid} className="flex items-center justify-between gap-2 px-3 py-2 text-sm">
            <div className="min-w-0"><div className="truncate">{b.name}</div>
              <div className="text-xs text-zinc-500">{new Date(b.createdAt).toLocaleString("ar-EG")}</div></div>
            <div className="text-xs text-zinc-400">{b.completedAt ? bytes(b.bytes) : "شغال..."}</div>
            <span className={`text-xs ${b.isSuccessful ? "text-green-400" : b.completedAt ? "text-red-400" : "text-yellow-300"}`}>
              {b.isSuccessful ? "تمت" : b.completedAt ? "فشلت" : "جارية"}</span>
          </div>
        ))}
        {data && !data.length && <p className="p-3 text-sm text-zinc-500">مفيش نسخ احتياطية</p>}
      </div>
    </div>
  );
}
