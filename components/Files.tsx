"use client";
import { useState } from "react";
import useSWR from "swr";
import { fetcher, post } from "@/lib/fetcher";
import { bytes } from "@/lib/format";
import type { FileItem } from "@/lib/pterodactyl";

const join = (dir: string, n: string) => (dir === "/" ? `/${n}` : `${dir}/${n}`);

export default function Files({ id }: { id: string }) {
  const [dir, setDir] = useState("/");
  const [open, setOpen] = useState<{ path: string; text: string } | null>(null);
  const [err, setErr] = useState(""); const [saving, setSaving] = useState(false);
  const { data, mutate, isLoading } = useSWR<FileItem[]>(
    `/api/servers/${id}/files/list?directory=${encodeURIComponent(dir)}`, fetcher);
  const base = `/api/servers/${id}/files`;

  async function run(fn: () => Promise<unknown>) {
    setErr("");
    try { await fn(); await mutate(); } catch (e: any) { setErr(e.message); }
  }
  async function openFile(f: FileItem) {
    const path = join(dir, f.name);
    setErr("");
    try {
      const r = await fetch(`${base}/contents?file=${encodeURIComponent(path)}`);
      if (!r.ok) throw new Error((await r.json().catch(() => ({}))).error ?? "فشل فتح الملف");
      setOpen({ path, text: await r.text() });
    } catch (e: any) { setErr(e.message); }
  }
  async function save() {
    if (!open) return;
    setSaving(true); setErr("");
    try {
      const r = await fetch(`${base}/write?file=${encodeURIComponent(open.path)}`, { method: "POST", body: open.text });
      if (!r.ok) throw new Error((await r.json().catch(() => ({}))).error ?? "فشل الحفظ");
      setOpen(null); mutate();
    } catch (e: any) { setErr(e.message); } finally { setSaving(false); }
  }
  const newFile = () => {
    const n = prompt("اسم الملف الجديد"); if (!n) return;
    run(async () => {
      const r = await fetch(`${base}/write?file=${encodeURIComponent(join(dir, n))}`, { method: "POST", body: "" });
      if (!r.ok) throw new Error((await r.json().catch(() => ({}))).error ?? "فشل الإنشاء");
    });
  };
  const newFolder = () => { const n = prompt("اسم الفولدر الجديد"); if (n) run(() => post(`${base}/folder`, { root: dir, name: n })); };
  const rename = (f: FileItem) => { const n = prompt("الاسم الجديد", f.name); if (n && n !== f.name) run(() => post(`${base}/rename`, { root: dir, from: f.name, to: n })); };
  const del = (f: FileItem) => { if (confirm(`حذف ${f.name}؟`)) run(() => post(`${base}/delete`, { root: dir, names: [f.name] })); };
  const up = () => setDir(dir.split("/").slice(0, -1).join("/") || "/");

  if (open) return (
    <div className="space-y-2">
      <div dir="ltr" className="text-sm text-zinc-400">{open.path}</div>
      <textarea dir="ltr" value={open.text} onChange={(e) => setOpen({ ...open, text: e.target.value })} spellCheck={false}
        className="h-[60vh] w-full rounded-xl border border-line bg-black/60 p-3 font-mono text-xs outline-none focus:border-ram" />
      <div className="flex gap-2">
        <button className="btn text-green-400" disabled={saving} onClick={save}>{saving ? "بيحفظ..." : "حفظ"}</button>
        <button className="btn" onClick={() => setOpen(null)}>إلغاء</button>
      </div>
      {err && <p className="text-xs text-red-400">{err}</p>}
    </div>
  );

  const items = [...(data ?? [])].sort((a, b) => Number(a.isFile) - Number(b.isFile) || a.name.localeCompare(b.name));
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        <span dir="ltr" className="rounded-lg bg-card px-2 py-1 font-mono text-xs text-zinc-400">{dir}</span>
        {dir !== "/" && <button className="btn" onClick={up}>↑ فوق</button>}
        <button className="btn" onClick={newFile}>+ ملف</button>
        <button className="btn" onClick={newFolder}>+ فولدر</button>
      </div>
      {err && <p className="text-xs text-red-400">{err}</p>}
      <div className="divide-y divide-line overflow-hidden rounded-xl border border-line bg-card">
        {isLoading && <p className="p-3 text-sm text-zinc-400">جاري التحميل...</p>}
        {items.map((f) => (
          <div key={f.name} className="flex items-center justify-between gap-2 px-3 py-2">
            <button className="min-w-0 flex-1 truncate text-start" dir="ltr" onClick={() => (f.isFile ? openFile(f) : setDir(join(dir, f.name)))}>
              {f.isFile ? "📄" : "📁"} {f.name}
            </button>
            <span className="hidden text-xs text-zinc-500 sm:block">{f.isFile ? bytes(f.size) : ""}</span>
            <button className="text-xs text-zinc-400 hover:text-white" onClick={() => rename(f)}>تسمية</button>
            <button className="text-xs text-red-400 hover:text-red-300" onClick={() => del(f)}>حذف</button>
          </div>
        ))}
        {!isLoading && !items.length && <p className="p-3 text-sm text-zinc-500">فاضي</p>}
      </div>
    </div>
  );
}
