"use client";
import Link from "next/link";
import { useState } from "react";
import useSWR from "swr";
import { fetcher } from "@/lib/fetcher";
import type { Resources, ServerInfo } from "@/lib/pterodactyl";
import Backups from "@/components/Backups";
import Console from "@/components/Console";
import Files from "@/components/Files";
import PowerButtons from "@/components/PowerButtons";
import Settings from "@/components/Settings";
import StatusDot from "@/components/StatusDot";

const TABS = [["console", "الكونسول"], ["files", "الملفات"], ["backups", "النسخ الاحتياطي"], ["settings", "الإعدادات"]] as const;

export default function ServerPage({ params }: { params: { id: string } }) {
  const { id } = params;
  const [tab, setTab] = useState<(typeof TABS)[number][0]>("console");
  const { data: server, error } = useSWR<ServerInfo>(`/api/servers/${id}`, fetcher);
  const { data: r, mutate } = useSWR<Resources>(`/api/servers/${id}/resources`, fetcher, { refreshInterval: 5000 });
  if (error) return <p className="text-red-400">خطأ: {error.message}</p>;
  if (!server) return <p className="text-zinc-400">جاري التحميل...</p>;
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <Link href="/" className="text-xs text-zinc-500 hover:text-white">← كل السيرفرات</Link>
          <h1 className="text-xl font-bold">{server.name}</h1>
          <StatusDot state={r?.state} />
        </div>
        <PowerButtons id={id} state={r?.state} onChange={() => mutate()} />
      </div>
      <nav className="flex gap-1 overflow-x-auto border-b border-line">
        {TABS.map(([k, label]) => (
          <button key={k} onClick={() => setTab(k)}
            className={`whitespace-nowrap px-3 py-2 text-sm ${tab === k ? "border-b-2 border-ram text-white" : "text-zinc-400"}`}>{label}</button>
        ))}
      </nav>
      {tab === "console" && <Console id={id} />}
      {tab === "files" && <Files id={id} />}
      {tab === "backups" && <Backups id={id} />}
      {tab === "settings" && <Settings id={id} server={server} />}
    </div>
  );
}
