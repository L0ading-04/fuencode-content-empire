import { useEffect, useRef, useState } from "react";
import { Coins, Eye, Flame, CheckCircle2, Users } from "lucide-react";
import { Panel } from "./ui/Panel";
import { useLive, type LiveKind } from "../lib/demoLive";
import { fmtUsd } from "../lib/format";

const ICON: Record<LiveKind, typeof Coins> = { revenue: Coins, views: Eye, viral: Flame, followers: Users, published: CheckCircle2 };

/** Número que sube suavemente hasta su nuevo valor. */
function useTween(target: number, ms = 900) {
  const [v, setV] = useState(target);
  const from = useRef(target);
  useEffect(() => {
    const start = performance.now(), a = from.current;
    let raf = 0;
    const step = (t: number) => {
      const k = Math.min(1, (t - start) / ms);
      const val = a + (target - a) * (1 - Math.pow(1 - k, 3));
      setV(val);
      from.current = val;
      if (k < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [target, ms]);
  return v;
}

function Counter({ label, value, money, accent }: { label: string; value: number; money?: boolean; accent?: string }) {
  const v = useTween(value);
  return (
    <div>
      <p className="font-mono text-xs uppercase tracking-wider text-fog-2">{label}</p>
      <p className={`mt-1 font-display text-2xl tabular-nums sm:text-3xl ${accent ?? "text-paper"}`}>
        {money ? fmtUsd(Math.round(v * 100) / 100) : Math.round(v).toLocaleString("es-ES")}
      </p>
    </div>
  );
}

/** Panel "En directo" del modo demo: contadores de hoy y últimos eventos. */
export function LivePanel() {
  const live = useLive();
  return (
    <Panel
      title="En directo hoy"
      className="mb-6"
      meta={<span className="flex items-center gap-2 font-mono text-xs text-gold"><span className="relative flex h-2.5 w-2.5"><span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-teal opacity-70" /><span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-teal" /></span>DEMO</span>}
    >
      <div className="grid gap-6 lg:grid-cols-5">
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:col-span-3">
          <Counter label="Visitas hoy" value={live.viewsToday} />
          <Counter label="Facturado hoy" value={live.revenueToday} money accent="text-gold" />
          <Counter label="Seguidores hoy" value={live.followersToday} accent="text-teal" />
        </div>
        <ul className="space-y-2 lg:col-span-2" aria-label="Últimos eventos">
          {live.events.slice(0, 4).map((e) => {
            const Icon = ICON[e.kind];
            return (
              <li key={e.id} className="flex items-center gap-2 text-sm animate-rise">
                <Icon size={15} className={e.kind === "revenue" || e.kind === "viral" ? "text-gold" : "text-fog-2"} aria-hidden />
                <span className="truncate text-paper">{e.title}</span>
              </li>
            );
          })}
          {!live.events.length && <li className="text-sm text-fog-2">Esperando actividad…</li>}
        </ul>
      </div>
    </Panel>
  );
}
