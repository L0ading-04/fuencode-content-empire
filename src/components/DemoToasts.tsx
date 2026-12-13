import { useEffect, useState } from "react";
import { CheckCircle2, Coins, Eye, Flame, Users, X } from "lucide-react";
import { useLive, type LiveEvent, type LiveKind } from "../lib/demoLive";

const ICON: Record<LiveKind, typeof Coins> = { revenue: Coins, views: Eye, viral: Flame, followers: Users, published: CheckCircle2 };
const TONE: Record<LiveKind, string> = {
  revenue: "text-gold border-gold/40",
  views: "text-paper border-white/20",
  viral: "text-gold border-gold/40",
  followers: "text-teal border-teal/40",
  published: "text-teal border-teal/40",
};
const LIFE_MS = 6500;

/** Notificaciones que saltan en el modo demo (abajo a la derecha). Nunca aparecen con datos reales. */
export function DemoToasts() {
  const { events } = useLive();
  const [hidden, setHidden] = useState<Set<number>>(new Set());
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 500);
    return () => clearInterval(t);
  }, []);
  const visible = events.filter((e) => !hidden.has(e.id) && now - e.at < LIFE_MS).slice(0, 3);
  if (!visible.length) return null;
  return (
    <div aria-live="polite" className="pointer-events-none fixed bottom-4 right-4 z-50 flex w-[min(360px,calc(100vw-2rem))] flex-col gap-2">
      {visible.map((e, i) => <Toast key={e.id} e={e} compact={i > 0} onClose={() => setHidden((h) => new Set(h).add(e.id))} />)}
    </div>
  );
}

function Toast({ e, compact, onClose }: { e: LiveEvent; compact: boolean; onClose: () => void }) {
  const Icon = ICON[e.kind];
  return (
    <div role="status" className={`glass-strong pointer-events-auto ${compact ? "hidden sm:flex" : "flex"} items-start gap-3 rounded-2xl border border-white/10 p-3 shadow-2xl animate-rise`}>
      <span className={`mt-0.5 grid h-9 w-9 shrink-0 place-items-center rounded-xl border bg-white/[0.04] ${TONE[e.kind]}`}>
        <Icon size={18} aria-hidden />
      </span>
      <div className="min-w-0 flex-1">
        <p className="text-sm font-semibold text-paper">{e.title}</p>
        <p className="truncate text-xs text-fog-2">{e.detail}</p>
      </div>
      <span className="font-mono text-xs text-gold">DEMO</span>
      <button aria-label="Cerrar notificación" onClick={onClose} className="text-fog-2 hover:text-paper"><X size={16} /></button>
    </div>
  );
}
