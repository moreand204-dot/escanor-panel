const COLORS: Record<string, string> = { running: "bg-green-400", starting: "bg-yellow-400", stopping: "bg-yellow-400", offline: "bg-red-500" };
const LABELS: Record<string, string> = { running: "شغال", starting: "بيشتغل", stopping: "بيقفل", offline: "مقفول" };
export default function StatusDot({ state }: { state?: string }) {
  const s = state ?? "offline";
  return (
    <span className="inline-flex items-center gap-1.5 text-sm">
      <span className={`h-2.5 w-2.5 rounded-full ${COLORS[s] ?? "bg-red-500"} ${s === "running" ? "shadow-[0_0_8px_#4ade80]" : ""}`} />
      {state ? LABELS[s] ?? s : "..."}
    </span>
  );
}
