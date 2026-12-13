import { describe, expect, it } from "vitest";
import { monthGrid, startOfWeek, weekDays } from "../lib/calendar";
import { estimateCost } from "../lib/models";
import { PLATFORMS } from "../lib/platforms";

describe("calendario", () => {
  it("la semana empieza en lunes", () => {
    expect(startOfWeek(new Date(2026, 11, 13)).getDay()).toBe(1); // domingo 13-dic -> lunes 7-dic
    expect(startOfWeek(new Date(2026, 11, 13)).getDate()).toBe(7);
    expect(weekDays(new Date(2026, 11, 13))).toHaveLength(7);
  });
  it("la rejilla mensual tiene 42 días y contiene el día 1", () => {
    const g = monthGrid(new Date(2026, 11, 20));
    expect(g).toHaveLength(42);
    expect(g.some((d) => d.getMonth() === 11 && d.getDate() === 1)).toBe(true);
  });
});

describe("costes", () => {
  it("calcula con los precios oficiales", () => {
    expect(estimateCost("claude-sonnet-5-5", 1_000_000, 1_000_000)).toBe(12);
    expect(estimateCost("claude-haiku-5-5", 20_000, 3_000)).toBeCloseTo(0.0035);
  });
  it("falla con un modelo desconocido", () => {
    expect(() => estimateCost("x", 1, 1)).toThrow();
  });
});

describe("plataformas", () => {
  it("solo Instagram, TikTok y YouTube", () => {
    expect(PLATFORMS.map((p) => p.id)).toEqual(["instagram", "tiktok", "youtube"]);
  });
});

import { accountToRow, rowToAccount } from "../lib/data";

describe("mapeo de cuentas", () => {
  it("limpia espacios y la @ del usuario", () => {
    const row = accountToRow({ name: "  Curiosidades ", handle: "@curio", platform: "youtube", niche: " x ", language: "en", audience: "", strategy: "", status: "active" });
    expect(row).toMatchObject({ name: "Curiosidades", handle: "curio", niche: "x", platform: "youtube" });
    expect(row).not.toHaveProperty("owner_id");
  });
  it("convierte la fila de la base de datos", () => {
    const a = rowToAccount({ id: "1", name: "N", handle: null, platform: "instagram", status: "draft", connected: null, created_at: "2026-01-01" });
    expect(a).toMatchObject({ id: "1", handle: "", connected: false, createdAt: "2026-01-01", language: "es" });
  });
});
