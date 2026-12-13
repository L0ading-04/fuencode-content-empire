// MODO DEMO "en directo": simula actividad (visitas, facturación, seguidores) para enseñar la app.
// Solo funciona con el modo demo activo; nunca escribe en la base de datos.
import { useSyncExternalStore } from "react";
import { demoData, isDemo } from "./demo";

export type LiveKind = "revenue" | "views" | "viral" | "followers" | "published";
export interface LiveEvent { id: number; kind: LiveKind; title: string; detail: string; amount?: number; at: number }
export interface LiveState { viewsToday: number; revenueToday: number; followersToday: number; events: LiveEvent[] }

let state: LiveState = { viewsToday: 0, revenueToday: 0, followersToday: 0, events: [] };
const listeners = new Set<() => void>();
let timer: ReturnType<typeof setInterval> | null = null;
let seq = 0;
const emit = () => listeners.forEach((l) => l());

function seed() {
  // Punto de partida coherente con la hora del día (más visitas cuanto más avanzado el día).
  const d = new Date();
  const frac = (d.getHours() * 60 + d.getMinutes()) / 1440;
  state = { viewsToday: Math.round(38_000 * frac + 1_200), revenueToday: Math.round((42 * frac + 1.5) * 100) / 100, followersToday: Math.round(310 * frac + 12), events: [] };
}

const pick = <T,>(xs: T[]) => xs[Math.floor(Math.random() * xs.length)];
const fmtN = (n: number) => n.toLocaleString("es-ES");
const fmtUsd = (n: number) => n.toLocaleString("es-ES", { style: "currency", currency: "USD" });

/** Un "latido": suben los contadores y, a veces, salta una notificación. */
export function tick(force?: LiveKind): LiveEvent | null {
  const d = demoData();
  const vids = d.videos.slice(-60);
  const v = pick(vids);
  const acc = d.accounts.find((a) => a.id === v.publication.accountId)!;
  const views = 40 + Math.round(Math.random() * 400);
  state = { ...state, viewsToday: state.viewsToday + views, followersToday: state.followersToday + (Math.random() < 0.5 ? 1 + Math.round(Math.random() * 3) : 0) };
  const roll = Math.random();
  const kind: LiveKind | null = force ?? (roll < 0.28 ? "revenue" : roll < 0.5 ? "views" : roll < 0.6 ? "viral" : roll < 0.7 ? "followers" : roll < 0.75 ? "published" : null);
  if (!kind) { emit(); return null; }
  let ev: LiveEvent;
  const id = ++seq, at = Date.now();
  switch (kind) {
    case "revenue": {
      const amount = Math.round((0.8 + Math.random() * (Math.random() < 0.15 ? 60 : 9)) * 100) / 100;
      state = { ...state, revenueToday: Math.round((state.revenueToday + amount) * 100) / 100 };
      const src = amount > 20 ? "Patrocinio" : acc.platform === "youtube" ? "YouTube AdSense" : acc.platform === "tiktok" ? "TikTok Creator Rewards" : "Instagram bonificaciones";
      ev = { id, kind, at, amount, title: `+${fmtUsd(amount)} facturados`, detail: `${src} · ${acc.name}` };
      break;
    }
    case "views": {
      const n = 1_000 + Math.round(Math.random() * 9_000);
      state = { ...state, viewsToday: state.viewsToday + n };
      ev = { id, kind, at, title: `+${fmtN(n)} visitas en la última hora`, detail: `"${v.publication.title}" · ${acc.name}` };
      break;
    }
    case "viral": ev = { id, kind, at, title: `Vídeo despegando: ×${(2 + Math.random() * 6).toFixed(1)} su media`, detail: `"${v.publication.title}" · ${acc.name}` }; break;
    case "followers": {
      const n = 25 + Math.round(Math.random() * 120);
      state = { ...state, followersToday: state.followersToday + n };
      ev = { id, kind, at, title: `+${n} seguidores nuevos`, detail: acc.name };
      break;
    }
    default: ev = { id, kind: "published", at, title: "Vídeo publicado (confirmado por la API)", detail: `"${v.publication.title}" · ${acc.name}` };
  }
  state = { ...state, events: [ev, ...state.events].slice(0, 30) };
  emit();
  return ev;
}

export function startLive(intervalMs = 4500) {
  if (timer || !isDemo()) return;
  seed();
  emit();
  setTimeout(() => tick("revenue"), 1500); // la primera notificación sale enseguida
  timer = setInterval(() => { if (isDemo()) tick(); else stopLive(); }, intervalMs);
}
export function stopLive() {
  if (timer) clearInterval(timer);
  timer = null;
  state = { viewsToday: 0, revenueToday: 0, followersToday: 0, events: [] };
  emit();
}

export function useLive(): LiveState {
  return useSyncExternalStore((l) => { listeners.add(l); return () => listeners.delete(l); }, () => state, () => state);
}
