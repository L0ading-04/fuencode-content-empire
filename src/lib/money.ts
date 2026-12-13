import type { Cost, MetricSnapshot, Publication, Revenue } from "./types";

/** "2026-12" a partir de una fecha YYYY-MM-DD o ISO. */
export const monthOf = (d: string) => d.slice(0, 7);
export const currentMonth = (now = new Date()) => `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;

export interface AccountMoney {
  accountId: string | null; // null = gastos generales (sin cuenta)
  revenue: number;
  cost: number;
  net: number;
  published: number;
  /** Solo si hay vídeos publicados (confirmados por API); si no, null. */
  costPerVideo: number | null;
}

export interface MoneySummary {
  revenue: number;
  cost: number;
  net: number;
  /** Margen sobre ingresos; null si no hay ingresos (no se inventa un porcentaje). */
  margin: number | null;
  published: number;
  costPerVideo: number | null;
  byAccount: AccountMoney[];
}

const round = (n: number) => Math.round(n * 100) / 100;

export function summarize(month: string, revenues: Revenue[], costs: Cost[], pubs: Publication[]): MoneySummary {
  const r = revenues.filter((x) => monthOf(x.occurredOn) === month);
  const c = costs.filter((x) => monthOf(x.occurredOn) === month);
  const p = pubs.filter((x) => x.status === "published" && x.publishedAt && monthOf(x.publishedAt) === month);
  const ids = new Set<string | null>([...r.map((x) => x.accountId), ...c.map((x) => x.accountId), ...p.map((x) => x.accountId)]);
  const byAccount = [...ids].map((id) => {
    const revenue = r.filter((x) => x.accountId === id).reduce((s, x) => s + x.amountUsd, 0);
    const cost = c.filter((x) => x.accountId === id).reduce((s, x) => s + x.amountUsd, 0);
    const published = p.filter((x) => x.accountId === id).length;
    return { accountId: id, revenue: round(revenue), cost: round(cost), net: round(revenue - cost), published, costPerVideo: published ? round(cost / published) : null };
  }).sort((a, b) => b.net - a.net);
  const revenue = round(r.reduce((s, x) => s + x.amountUsd, 0));
  const cost = round(c.reduce((s, x) => s + x.amountUsd, 0));
  return {
    revenue, cost, net: round(revenue - cost),
    margin: revenue > 0 ? Math.round(((revenue - cost) / revenue) * 1000) / 10 : null,
    published: p.length,
    costPerVideo: p.length ? round(cost / p.length) : null,
    byAccount,
  };
}

/** Última foto de métricas de cada cuenta (la más reciente por fecha). */
export function latestMetrics(rows: MetricSnapshot[]): Map<string, MetricSnapshot> {
  const m = new Map<string, MetricSnapshot>();
  for (const x of rows) {
    const cur = m.get(x.accountId);
    if (!cur || x.capturedOn > cur.capturedOn) m.set(x.accountId, x);
  }
  return m;
}
