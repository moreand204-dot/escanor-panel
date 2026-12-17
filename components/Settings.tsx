"use client";
import useSWR from "swr";
import { fetcher } from "@/lib/fetcher";
import { bytes, uptime } from "@/lib/format";
import type { Resources, Schedule, ServerInfo } from "@/lib/pterodactyl";
import Bar from "./Bar";

export default function Settings({ id, server }: { id: string; server: ServerInfo }) {
  const { data: r } = useSWR<Resources>(`/api/servers/${id}/resources`, fetcher, { refreshInterval: 5000 });
  const { data: sch } = useSWR<Schedule[]>(`/api/servers/${id}/schedules`, fetcher);
  const memMax = server.limits.memory * 1048576, diskMax = server.limits.disk * 1048576;
  const row = (k: string, v: string) => (<div className="flex justify-between gap-3 py-2 text-sm"><span className="text-zinc-400">{k}</span><span dir="ltr" className="truncate">{v}</span></div>);
  return (
    <div className="space-y-4">
      <div className="divide-y divide-line rounded-xl border border-line bg-card px-4">
        {row("الاسم", server.name)}{row("المعرّف", server.id)}{row("UUID", server.uuid)}{row("النود", server.node || "-")}
        {row("الرام", server.limits.memory ? `${server.limits.memory} MB` : "∞")}
        {row("الديسك", server.limits.disk ? `${server.limits.disk} MB` : "∞")}
        {row("المعالج", server.limits.cpu ? `${server.limits.cpu}%` : "∞")}
      </div>
      <div className="space-y-3 rounded-xl border border-line bg-card p-4">
        <Bar label="الرام" color="#6ea8fe" used={r?.memoryBytes ?? 0} max={memMax} text={`${bytes(r?.memoryBytes ?? 0)} / ${memMax ? bytes(memMax) : "∞"}`} />
        <Bar label="الديسك" color="#b48ef7" used={r?.diskBytes ?? 0} max={diskMax} text={`${bytes(r?.diskBytes ?? 0)} / ${diskMax ? bytes(diskMax) : "∞"}`} />
        <Bar label="المعالج" color="#4ade80" used={r?.cpuAbsolute ?? 0} max={server.limits.cpu || 100} text={`${(r?.cpuAbsolute ?? 0).toFixed(1)}%`} />
        <div className="divide-y divide-line">
          {row("وقت التشغيل", r ? uptime(r.uptimeMs) : "-")}
          {row("الشبكة ↓", bytes(r?.networkRx ?? 0))}{row("الشبكة ↑", bytes(r?.networkTx ?? 0))}
        </div>
      </div>
      {!!sch?.length && (
        <div className="rounded-xl border border-line bg-card p-4">
          <h3 className="mb-2 text-sm font-semibold">المهام المجدولة</h3>
          {sch.map((x) => <div key={x.id} className="flex justify-between py-1 text-sm"><span>{x.name}</span><span dir="ltr" className="font-mono text-xs text-zinc-400">{x.cron}</span></div>)}
        </div>
      )}
    </div>
  );
}
