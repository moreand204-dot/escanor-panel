"use client";
import useSWR from "swr";
import { fetcher } from "@/lib/fetcher";
import type { ServerInfo } from "@/lib/pterodactyl";
import ServerCard from "@/components/ServerCard";

export default function Home() {
  const { data, error, isLoading } = useSWR<ServerInfo[]>("/api/servers", fetcher, { refreshInterval: 5000 });
  if (isLoading) return <p className="text-zinc-400">جاري التحميل...</p>;
  if (error) return <p className="text-red-400">خطأ: {error.message}</p>;
  if (!data?.length) return <p className="text-zinc-400">مفيش سيرفرات.</p>;
  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {data.map((s) => <ServerCard key={s.id} s={s} />)}
    </div>
  );
}
