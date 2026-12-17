"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { fetcher, post } from "@/lib/fetcher";

const ANSI = /\u001b\[[0-9;?]*[A-Za-z]/g;
const MAX_LINES = 1000;

export default function Console({ id }: { id: string }) {
  const [lines, setLines] = useState<string[]>([]);
  const [conn, setConn] = useState<"connecting" | "open" | "closed">("connecting");
  const [cmd, setCmd] = useState(""); const [err, setErr] = useState("");
  const ws = useRef<WebSocket | null>(null);
  const alive = useRef(true); const retry = useRef(0); const demoGen = useRef(0);
  const box = useRef<HTMLDivElement>(null);

  const push = useCallback((t: string) => {
    setLines((p) => [...p, ...t.replace(ANSI, "").split(/\r?\n/)].slice(-MAX_LINES));
  }, []);

  const connect = useCallback(async () => {
    if (!alive.current) return;
    setConn("connecting");
    try {
      const { token, socket } = await fetcher<{ token: string; socket: string }>(`/api/servers/${id}/websocket`);
      if (socket === "demo") { // وضع تجريبي: polling بدل WebSocket
        const gen = ++demoGen.current; let since = 0;
        setConn("open"); retry.current = 0;
        while (alive.current && gen === demoGen.current) {
          try {
            const r = await fetcher<{ lines: string[]; next: number }>(`/api/servers/${id}/demo-logs?since=${since}`);
            since = r.next; if (r.lines.length) push(r.lines.join("\n"));
          } catch {}
          await new Promise((res) => setTimeout(res, 1500));
        }
        return;
      }
      const s = new WebSocket(socket); ws.current = s;
      const send = (event: string, args: unknown[]) => s.readyState === 1 && s.send(JSON.stringify({ event, args }));
      s.onopen = () => send("auth", [token]);
      s.onmessage = async (m) => {
        const { event, args } = JSON.parse(m.data);
        if (event === "auth success") { retry.current = 0; setConn("open"); send("send logs", [null]); }
        else if (event === "console output" || event === "install output") push(args[0]);
        else if (event === "daemon message") push(`[daemon] ${args[0]}`);
        else if (event === "token expiring") {
          try { const t = await fetcher<{ token: string }>(`/api/servers/${id}/websocket`); send("auth", [t.token]); } catch {}
        } else if (event === "token expired" || event === "jwt error") s.close();
      };
      s.onclose = () => {
        setConn("closed");
        if (!alive.current) return;
        const delay = Math.min(15000, 1000 * 2 ** retry.current++);
        setTimeout(connect, delay);
      };
      s.onerror = () => s.close();
    } catch (e: any) {
      setErr(e.message); setConn("closed");
      if (alive.current) setTimeout(connect, Math.min(15000, 1000 * 2 ** retry.current++));
    }
  }, [id, push]);

  useEffect(() => {
    alive.current = true; connect();
    return () => { alive.current = false; ws.current?.close(); };
  }, [connect]);

  useEffect(() => { box.current?.scrollTo({ top: box.current.scrollHeight }); }, [lines]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!cmd.trim()) return;
    setErr("");
    try { await post(`/api/servers/${id}/command`, { command: cmd }); setCmd(""); }
    catch (x: any) { setErr(x.message); }
  }

  const dot = conn === "open" ? "bg-green-400" : conn === "connecting" ? "bg-yellow-400" : "bg-red-500";
  return (
    <div className="space-y-2">
      <div className="flex items-center gap-2 text-xs text-zinc-400">
        <span className={`h-2 w-2 rounded-full ${dot}`} />
        {conn === "open" ? "متصل" : conn === "connecting" ? "بيتصل..." : "اتقطع الاتصال، بيعيد المحاولة"}
      </div>
      <div ref={box} dir="ltr" className="h-[55vh] overflow-auto whitespace-pre-wrap break-all rounded-xl border border-line bg-black/60 p-3 font-mono text-xs leading-5 text-zinc-300">
        {lines.map((l, i) => <div key={i}>{l || "\u00a0"}</div>)}
      </div>
      <form onSubmit={submit} className="flex gap-2">
        <input dir="ltr" value={cmd} onChange={(e) => setCmd(e.target.value)} placeholder="اكتب أمر..."
          className="min-w-0 flex-1 rounded-lg border border-line bg-card px-3 py-2 font-mono text-sm outline-none focus:border-cpu" />
        <button className="btn">إرسال</button>
      </form>
      {err && <p className="text-xs text-red-400">{err}</p>}
    </div>
  );
}
