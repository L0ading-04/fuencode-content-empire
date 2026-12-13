import { describe, expect, it } from "vitest";
import { latestMetrics, summarize } from "../lib/money";
import type { Cost, MetricSnapshot, Publication, Revenue } from "../lib/types";

const rev = (accountId: string, amountUsd: number, occurredOn: string): Revenue => ({ id: Math.random().toString(), accountId, source: "x", amountUsd, occurredOn });
const cost = (accountId: string | null, amountUsd: number, occurredOn: string): Cost => ({ id: Math.random().toString(), accountId, agentTaskId: null, category: "ai", description: "x", amountUsd, occurredOn });
const pub = (accountId: string, status: Publication["status"], publishedAt: string | null): Publication => ({ id: Math.random().toString(), accountId, platform: "tiktok", title: "x", status, scheduledAt: null, publishedAt, contentItemId: null, approvalId: null });

describe("summarize", () => {
  it("sin datos no inventa margen ni coste por vídeo", () => {
    const s = summarize("2026-12", [], [], []);
    expect(s).toMatchObject({ revenue: 0, cost: 0, net: 0, margin: null, costPerVideo: null, byAccount: [] });
  });

  it("suma solo el mes pedido y solo vídeos publicados de verdad", () => {
    const s = summarize("2026-12",
      [rev("a", 30, "2026-12-01"), rev("a", 99, "2026-11-30")],
      [cost("a", 4, "2026-12-02"), cost(null, 6, "2026-12-03"), cost("a", 50, "2027-01-01")],
      [pub("a", "published", "2026-12-05T10:00:00Z"), pub("a", "scheduled", null), pub("a", "published", "2026-11-01T10:00:00Z")]);
    expect(s.revenue).toBe(30);
    expect(s.cost).toBe(10);
    expect(s.net).toBe(20);
    expect(s.margin).toBe(66.7);
    expect(s.published).toBe(1);
    expect(s.costPerVideo).toBe(10);
    const a = s.byAccount.find((x) => x.accountId === "a")!;
    expect(a).toMatchObject({ revenue: 30, cost: 4, net: 26, published: 1, costPerVideo: 4 });
    expect(s.byAccount.find((x) => x.accountId === null)).toMatchObject({ cost: 6, net: -6 });
  });
});

describe("latestMetrics", () => {
  it("se queda con la foto más reciente de cada cuenta", () => {
    const m = (accountId: string, capturedOn: string, followers: number): MetricSnapshot => ({ id: capturedOn + accountId, accountId, capturedOn, source: "manual", followers, views: null, likes: null, comments: null, shares: null });
    const out = latestMetrics([m("a", "2026-12-01", 10), m("a", "2026-12-10", 50), m("b", "2026-12-05", 7)]);
    expect(out.get("a")?.followers).toBe(50);
    expect(out.get("b")?.followers).toBe(7);
  });
});

import { rankVideos } from "../lib/money";
describe("rankVideos", () => {
  it("ordena por vistas y compara con la media de su cuenta", () => {
    const v = (id: string, accountId: string, views: number) => ({ publication: { id, accountId, platform: "tiktok" as const, title: id, status: "published" as const, scheduledAt: null, publishedAt: "2026-12-01T10:00:00Z", contentItemId: null, approvalId: null }, views, likes: 10, comments: 0, shares: 0, retentionPct: null, capturedOn: "2026-12-02", source: "api" });
    const r = rankVideos([v("a", "x", 100), v("b", "x", 300), v("c", "y", 50)]);
    expect(r.map((x) => x.publication.id)).toEqual(["b", "a", "c"]);
    expect(r[0].vsAccount).toBe(1.5);
    expect(r[0].engagement).toBe(3.3);
  });
});
