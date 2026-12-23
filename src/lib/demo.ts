// MODO DEMO. Datos INVENTADOS que simulan un año de uso, para enseñar la app.
// Excepción pedida por Thomas a la regla "nada de datos inventados", con estas garantías:
// - Viven solo en memoria del navegador: nunca se escriben en Supabase.
// - Mientras está activo se ve un aviso fijo "MODO DEMO" en todas las pantallas.
// - En modo demo todas las escrituras se bloquean (ver data.ts) y al salir se ven los datos reales.
import { useSyncExternalStore } from "react";
import type { Account, Agent, AgentMessage, AgentTask, Approval, AuditEntry, ContentItem, Cost, MetricSnapshot, Publication, Revenue, VideoDetail, VideoStat } from "./types";
import type { PlatformId } from "./platforms";
import { PIPELINE_STEPS } from "./agents";

const KEY = "fce-demo";
const listeners = new Set<() => void>();

export function isDemo(): boolean {
  try { return typeof localStorage !== "undefined" && localStorage.getItem(KEY) === "1"; } catch { return false; }
}
export function setDemo(on: boolean) {
  try { if (on) localStorage.setItem(KEY, "1"); else localStorage.removeItem(KEY); } catch { /* sin almacenamiento: no hay demo */ }
  cache = null;
  listeners.forEach((l) => l());
}
export function useDemo(): boolean {
  return useSyncExternalStore((l) => { listeners.add(l); return () => listeners.delete(l); }, isDemo, () => false);
}
export const DEMO_READONLY = "Modo demo: aquí no se guarda nada. Sal del modo demo para trabajar con tus datos reales.";

// ---------------------------------------------------------------------------
// Generador determinista (mismos datos cada vez para un mismo día).

function rng(seed: number) {
  let s = seed >>> 0;
  return () => { s = (s + 0x6d2b79f5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
const DAY = 86_400_000;
const iso = (t: number) => new Date(t).toISOString();
const ymd = (t: number) => iso(t).slice(0, 10);
const r2 = (n: number) => Math.round(n * 100) / 100;

interface Plan { id: string; name: string; handle: string; platform: PlatformId; niche: string; startMonth: number; growth: number; rpm: number; topics: string[] }
const PLANS: Plan[] = [
  { id: "demo-a1", name: "Misterios Ocultos", handle: "misteriosocultos", platform: "tiktok", niche: "Misterios e historias", startMonth: 0, growth: 1.0, rpm: 0.6,
    topics: ["El faro que nadie visita", "La desaparición del vuelo 19", "El pueblo que se vació en una noche", "La carta que llegó 80 años tarde", "El hotel con la habitación 13 sellada"] },
  { id: "demo-a2", name: "Datos Curiosos", handle: "datoscuriosos.es", platform: "instagram", niche: "Curiosidades y datos", startMonth: 1, growth: 0.8, rpm: 0.4,
    topics: ["Por qué los flamencos son rosas", "El idioma que solo hablan 3 personas", "El árbol más solitario del mundo", "Cuánto pesa una nube", "El país sin aeropuerto"] },
  { id: "demo-a3", name: "Historia en 60s", handle: "historiaen60s", platform: "youtube", niche: "Historia", startMonth: 2, growth: 0.55, rpm: 3.2,
    topics: ["Roma en 60 segundos", "El error que hundió el Titanic", "La guerra que duró 38 minutos", "Cleopatra no era egipcia", "La biblioteca de Alejandría"] },
  { id: "demo-a4", name: "Mente Millonaria", handle: "mentemillonaria", platform: "tiktok", niche: "Finanzas personales", startMonth: 4, growth: 0.7, rpm: 0.9,
    topics: ["La regla del 50/30/20", "El interés compuesto explicado con café", "3 gastos hormiga que te arruinan", "Ahorrar con el método sobre", "Qué es un fondo indexado"] },
  { id: "demo-a5", name: "Viajes Low Cost", handle: "viajeslowcost", platform: "instagram", niche: "Viajes baratos", startMonth: 6, growth: 0.5, rpm: 0.5,
    topics: ["Lisboa con 100 €", "Vuelos error: cómo encontrarlos", "5 pueblos de España sin turistas", "Interrail paso a paso", "Dormir gratis viajando"] },
];

export interface DemoData {
  accounts: Account[]; agents: Agent[]; tasks: AgentTask[]; publications: Publication[]; content: ContentItem[];
  costs: Cost[]; revenues: Revenue[]; metrics: MetricSnapshot[]; activity: AuditEntry[]; messages: Record<string, AgentMessage[]>;
  videos: VideoStat[];
}

let cache: { day: string; data: DemoData } | null = null;

const VARIANTS = ["{t}", "{t}: lo que nadie cuenta", "3 datos sobre {t}", "{t} en 60 segundos", "La verdad sobre {t}", "{t} (parte 2)", "{t}: respondo a vuestras dudas", "Lo que no sabías de {t}"];
const lc = (t: string) => t.charAt(0).toLowerCase() + t.slice(1);
function demoTitle(topic: string, round: number): string {
  const v = VARIANTS[round % VARIANTS.length];
  const t = v.startsWith("{t}") ? topic : lc(topic);
  return v.replace("{t}", t);
}

export function demoData(now = new Date()): DemoData {
  const day = ymd(now.getTime());
  if (cache?.day === day) return cache.data;
  const data = build(now.getTime());
  cache = { day, data };
  return data;
}

function build(now: number): DemoData {
  const rand = rng(20261213);
  const yearAgo = now - 365 * DAY;
  const accounts: Account[] = [], agents: Agent[] = [], tasks: AgentTask[] = [], publications: Publication[] = [], content: ContentItem[] = [];
  const costs: Cost[] = [], revenues: Revenue[] = [], metrics: MetricSnapshot[] = [], activity: AuditEntry[] = [];
  const messages: Record<string, AgentMessage[]> = {};
  const videos: VideoStat[] = [];
  const gauss = () => Math.sqrt(-2 * Math.log(rand() || 1e-9)) * Math.cos(2 * Math.PI * rand());
  let n = 0; const id = (p: string) => `${p}-${++n}`;

  for (const p of PLANS) {
    const start = yearAgo + p.startMonth * 30 * DAY;
    accounts.push({ id: p.id, name: p.name, handle: p.handle, platform: p.platform, niche: p.niche, language: "es", audience: "Hispanohablantes de 18 a 35 años", strategy: "1 vídeo al día, ganchos en los 3 primeros segundos, series de 5 capítulos.", status: "active", connected: true, createdAt: iso(start) });
    const agentId = `${p.id}-agent`;
    agents.push({ id: agentId, accountId: p.id, role: "account", name: `Agente de ${p.name}`, model: "claude-opus-5-5", active: true, budgetDailyUsd: 2, budgetMonthlyUsd: 40, notes: [{ at: iso(now - 20 * DAY), note: "Los vídeos con pregunta en el gancho retienen un 30% más." }] });

    // Publicaciones: casi una al día desde que empezó la cuenta.
    let followers = 0, k = 0;
    for (let t = start; t < now - DAY; t += DAY) {
      if (rand() < 0.12) continue; // días sin publicar
      const age = (t - start) / DAY;
      const pubId = id("pub");
      publications.push({ id: pubId, accountId: p.id, platform: p.platform, title: demoTitle(p.topics[k % p.topics.length], Math.floor(k / p.topics.length)), status: "published", scheduledAt: iso(t + 18 * 3600_000), publishedAt: iso(t + 18 * 3600_000), contentItemId: null, approvalId: `demo-ap-${pubId}` });
      k++;
      // Vistas con cola larga: la mayoría modestas, unos pocos vídeos se disparan.
      const x = age / 365;
      const base = p.growth * 120_000 / (1 + Math.exp(-7 * (x - 0.55))) * 0.8 + 400;
      const views = Math.round(base * Math.exp(gauss() * 0.9));
      const pub = publications[publications.length - 1];
      videos.push({ publication: pub, views, likes: Math.round(views * (0.04 + rand() * 0.06)), comments: Math.round(views * (0.002 + rand() * 0.004)), shares: Math.round(views * (0.004 + rand() * 0.012)), retentionPct: Math.round(25 + rand() * 45 + Math.min(20, Math.log10(views + 1) * 2)), capturedOn: ymd(now), source: "demo" });
      // Coste real de producir cada vídeo: IA + voz.
      costs.push({ id: id("cost"), accountId: p.id, agentTaskId: `demo-task-${pubId}`, category: "ai", description: "Ideas, guion y prompts (agente)", amountUsd: r2(0.05 + rand() * 0.12), occurredOn: ymd(t) });
      if (age > 30) costs.push({ id: id("cost"), accountId: p.id, agentTaskId: `demo-task-v-${pubId}`, category: "voice", description: "Voz en off", amountUsd: r2(0.08 + rand() * 0.05), occurredOn: ymd(t) });
    }
    // Métricas semanales con crecimiento en curva S.
    for (let t = start, w = 0; t <= now; t += 7 * DAY, w++) {
      const x = w / 52;
      followers = Math.round(p.growth * 120_000 / (1 + Math.exp(-7 * (x - 0.55))) * (0.95 + rand() * 0.1));
      const views = Math.round(followers * (2.2 + rand() * 1.5) + 2_000 * rand());
      metrics.push({ id: id("met"), accountId: p.id, capturedOn: ymd(t), source: "demo", followers, views, likes: Math.round(views * 0.07), comments: Math.round(views * 0.004), shares: Math.round(views * 0.009) });
    }
    // Ingresos mensuales (se cobran el día 5 del mes siguiente), desde que la cuenta cumple requisitos.
    for (let back = 11; back >= 0; back--) {
      const d = new Date(now); const t = new Date(d.getFullYear(), d.getMonth() - back, 5).getTime();
      if (t > now || t < start + 90 * DAY) continue;
      const views = metrics.filter((x) => x.accountId === p.id && x.capturedOn <= ymd(t)).at(-1)?.views ?? 0;
      revenues.push({ id: id("rev"), accountId: p.id, source: p.platform === "youtube" ? "YouTube AdSense" : p.platform === "tiktok" ? "TikTok Creator Rewards" : "Instagram bonificaciones", amountUsd: r2((views * 4 / 1000) * p.rpm * 0.5), occurredOn: ymd(t) });
      if (t > start + 180 * DAY && rand() < 0.5) revenues.push({ id: id("rev"), accountId: p.id, source: "Patrocinio de marca", amountUsd: r2(60 + rand() * 180), occurredOn: ymd(t + 9 * DAY) });
      if (t > start + 150 * DAY && rand() < 0.6) revenues.push({ id: id("rev"), accountId: p.id, source: "Afiliación", amountUsd: r2(10 + rand() * 60), occurredOn: ymd(t + 3 * DAY) });
    }
    // Próximas publicaciones programadas (aprobadas, aún no publicadas).
    for (let d = 1; d <= 6; d++) {
      const t = now + d * DAY;
      publications.push({ id: id("pub"), accountId: p.id, platform: p.platform, title: `Próximo: ${p.topics[(k + d) % p.topics.length]}`, status: "scheduled", scheduledAt: iso(new Date(t).setHours(18, 0, 0, 0)), publishedAt: null, contentItemId: null, approvalId: "demo-ap" });
    }
    // Piezas en el estudio.
    const states: [number, ContentItem["status"]][] = [[5, "in_progress"], [6, "in_progress"], [7, "in_progress"], [9, "in_progress"], [11, "in_review"], [12, "approved"]];
    states.forEach(([stage, status], i) => {
      const t = now - (i + 1) * 3600_000 * 5;
      content.push({ id: id("cnt"), accountId: p.id, title: `${p.topics[(i + 2) % p.topics.length]} · nueva versión`, stage, status, idea: `Idea original del agente para ${p.name}: ${PIPELINE_STEPS[stage - 1].toLowerCase()}.`, script: stage >= 6 ? "Gancho: ¿Sabías que...?\nDesarrollo en 3 datos.\nCierre: síguenos para la parte 2." : "", visualPrompts: stage >= 7 ? ["Plano cenital, luz fría, estilo documental"] : [], video: null, createdAt: iso(t - 2 * DAY), updatedAt: iso(t) });
    });
    // Tareas recientes del agente.
    for (let i = 0; i < 8; i++) {
      const t = now - i * 5 * 3600_000 - rand() * 3600_000;
      const failed = i === 5 && p.id === "demo-a2";
      tasks.push({ id: id("task"), accountId: p.id, agentId, error: failed ? "Límite diario alcanzado: tarea detenida" : null, role: i < 3 ? "creative" : i < 5 ? "producer" : "analyst", title: ["Proponer 5 ideas", "Redactar guion", "Prompts visuales", "Analizar el vídeo de ayer", "Revisar calidad", "Preparar descripción y hashtags", "Resumen semanal", "Detectar tendencias"][i], status: failed ? "failed" : i === 0 && p.id === "demo-a1" ? "running" : "done", startedAt: iso(t), finishedAt: i === 0 && p.id === "demo-a1" ? null : iso(t + 40_000), costUsd: r2(0.02 + rand() * 0.1) });
    }
    messages[p.id] = [
      { id: id("msg"), role: "user", content: "¿Qué vídeo funcionó mejor esta semana?", costUsd: 0, createdAt: iso(now - 26 * 3600_000) },
      { id: id("msg"), role: "assistant", content: `"${p.topics[1]}" fue el mejor: retuvo más que la media gracias a la pregunta del gancho. Te propongo hacer una serie de 3 partes con el mismo formato.`, costUsd: 0.04, createdAt: iso(now - 26 * 3600_000 + 30_000) },
    ];
  }
  // Herramientas mensuales (generales).
  for (let back = 11; back >= 0; back--) {
    const d = new Date(now); const t = new Date(d.getFullYear(), d.getMonth() - back, 3).getTime();
    if (t > now) continue;
    const m = 11 - back;
    costs.push({ id: id("cost"), accountId: null, agentTaskId: null, category: "infrastructure", description: "Supabase Pro", amountUsd: 25, occurredOn: ymd(t) });
    costs.push({ id: id("cost"), accountId: null, agentTaskId: null, category: "tool", description: "n8n Starter", amountUsd: 22, occurredOn: ymd(t) });
    if (m >= 1) costs.push({ id: id("cost"), accountId: null, agentTaskId: null, category: "voice", description: "Plan de voz IA", amountUsd: 22, occurredOn: ymd(t) });
  }
  const acts: [string, string, number][] = [
    ["publication.published", "La carta que llegó 80 años tarde (TikTok)", 1], ["content.approved", "El faro que nadie visita · nueva versión", 3],
    ["revenue.create", "YouTube AdSense", 7], ["content.review", "Cuánto pesa una nube · nueva versión", 9], ["publication.schedule", "Lisboa con 100 €", 12],
    ["metric.create", "Métricas importadas de las APIs", 20], ["content.create", "La regla del 50/30/20 · nueva versión", 26],
  ];
  acts.forEach(([action, title, h], i) => activity.push({ id: 900000 + i, accountId: PLANS[i % PLANS.length].id, actor: action.startsWith("publication.published") || action.startsWith("metric") ? "agent" : "user", action, details: { title }, createdAt: iso(now - h * 3600_000) }));

  return { accounts, agents, tasks: tasks.sort((a, b) => (b.startedAt ?? "").localeCompare(a.startedAt ?? "")), publications, content, costs, revenues, metrics, activity, messages, videos };
}

/** Detalle simulado de un vídeo demo (guion, aprobación, curva de vistas). Determinista por vídeo. */
export function demoVideoDetail(pubId: string): VideoDetail {
  const d = demoData();
  const v = d.videos.find((x) => x.publication.id === pubId);
  if (!v) return { content: null, approval: null, viewsHistory: [], costUsd: null };
  let seed = 0; for (const ch of pubId) seed = (seed * 31 + ch.charCodeAt(0)) >>> 0;
  const r = rng(seed || 1);
  const pub = v.publication;
  const at = new Date(pub.publishedAt!).getTime();
  const created = new Date(at - (2 + Math.floor(r() * 3)) * 86_400_000).toISOString();
  const content: ContentItem = {
    id: `demo-cnt-${pubId}`, accountId: pub.accountId, title: pub.title, stage: 12, status: "approved",
    idea: `Vídeo corto sobre "${pub.title}". Gancho fuerte en los 2 primeros segundos y dato sorprendente al final.`,
    script: `GANCHO (0-3 s): ¿Sabías esto sobre ${pub.title.split(":")[0].toLowerCase()}?\nDESARROLLO (3-45 s): tres datos rápidos con imágenes de apoyo y subtítulos grandes.\nGIRO (45-55 s): el detalle que casi nadie conoce.\nCIERRE (55-60 s): "Síguenos para la parte 2".`,
    visualPrompts: ["Plano cenital, luz fría, estilo documental", "Primer plano con grano de película", "Texto grande en pantalla, fondo oscuro"],
    video: null,
    createdAt: created, updatedAt: pub.publishedAt!,
  };
  const approval: Approval = { id: pub.approvalId ?? `demo-ap-${pubId}`, contentItemId: content.id, decision: "approved", note: r() < 0.5 ? "Aprobado. Buen gancho." : "Aprobado con el cambio de título.", decidedAt: new Date(at - 6 * 3600_000).toISOString() };
  const days = Math.max(2, Math.min(14, Math.round((Date.now() - at) / 86_400_000)));
  const viewsHistory = Array.from({ length: days + 1 }, (_, i) => {
    const k = i / days; const curve = 1 - Math.pow(1 - k, 2.6);
    return { d: new Date(at + i * 86_400_000).toISOString().slice(0, 10), v: Math.round(v.views * curve) };
  });
  const costUsd = Math.round(d.costs.filter((c) => c.agentTaskId === `demo-task-${pubId}`).reduce((s, c) => s + c.amountUsd, 0) * 100) / 100;
  return { content, approval, viewsHistory, costUsd: costUsd || null };
}
