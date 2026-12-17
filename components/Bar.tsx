export default function Bar({ label, used, max, color, text }: { label: string; used: number; max: number; color: string; text: string }) {
  const pct = max > 0 ? Math.min(100, (used / max) * 100) : 0;
  return (
    <div>
      <div className="mb-1 flex justify-between text-xs text-zinc-400"><span>{label}</span><span dir="ltr">{text}</span></div>
      <div className="h-2 overflow-hidden rounded-full bg-line">
        <div className="h-full rounded-full transition-all duration-500" style={{ width: `${pct}%`, background: color }} />
      </div>
    </div>
  );
}
