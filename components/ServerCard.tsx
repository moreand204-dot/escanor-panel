"use client";
import Link from "next/link";
import useSWR from "swr";
import { fetcher } from "@/lib/fetcher";
import { bytes } from "@/lib/format";
import type { Resources, ServerInfo } from "@/lib/pterodactyl";
import Bar from "./Bar";
import PowerButtons from "./PowerButtons";
import StatusDot from "./StatusDot";

export default function ServerCard({ s }: { s: ServerInfo }) {
  const { data: r, mutate } = useSWR<Resources>(`/api/servers/${s.id}/resources`, fetcher, { refreshInterval: 5000 });
  const memMax = s.limits.memory * 1024 * 1024, diskMax = s.limits.disk * 1024 * 1024;
  return (
    <div className="space-y-3 rounded-xl border border-line bg-card p-4">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <Link href={`/servers/${s.id}`} className="block truncate font-semibold hover:text-ram">{s.name}</Link>
          {s.description && <p className="truncate text-xs text-zinc-500">{s.description}</p>}
        </div>
        <StatusDot state={r?.state} />
      </div>
      <Bar label="الرام" color="#6ea8fe" used={r?.memoryBytes ?? 0} max={memMax}
        text={`${bytes(r?.memoryBytes ?? 0)} / ${memMax ? bytes(memMax) : "∞"}`} />
      <Bar label="الديسك" color="#b48ef7" used={r?.diskBytes ?? 0} max={diskMax}
        text={`${bytes(r?.diskBytes ?? 0)} / ${diskMax ? bytes(diskMax) : "∞"}`} />
      <Bar label="المعالج" color="#4ade80" used={r?.cpuAbsolute ?? 0} max={s.limits.cpu || 100}
        text={`${(r?.cpuAbsolute ?? 0).toFixed(1)}% / ${s.limits.cpu ? s.limits.cpu + "%" : "∞"}`} />
      <PowerButtons id={s.id} state={r?.state} onChange={() => mutate()} />
    </div>
  );
}
