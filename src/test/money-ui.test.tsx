import { beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import type { Account } from "../lib/types";
import { currentMonth } from "../lib/money";

vi.mock("../lib/supabase", () => ({ supabase: { auth: { signOut: vi.fn() } }, supabaseConfigured: true }));
vi.mock("../lib/auth", () => ({ useAuth: () => ({ session: { user: { email: "t@example.com" } }, loading: false }) }));

const acc: Account = { id: "a1", name: "Prueba · Misterios", handle: "", platform: "tiktok", niche: "", language: "es", audience: "", strategy: "", status: "draft", connected: false, createdAt: "2026-12-13T10:00:00Z" };
const day = `${currentMonth()}-01`;
const data = vi.hoisted(() => ({
  listAccounts: vi.fn(), listCosts: vi.fn(), listRevenues: vi.fn(), listPublications: vi.fn(), listMetrics: vi.fn(),
  listAgents: vi.fn(), listActivity: vi.fn(), listVideoStats: vi.fn(),
  addRevenue: vi.fn(), addCost: vi.fn(), deleteRevenue: vi.fn(), deleteCost: vi.fn(), addMetric: vi.fn(), deleteMetric: vi.fn(),
}));
vi.mock("../lib/data", () => data);
import App from "../App";
const renderAt = (path: string) => render(<MemoryRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }} initialEntries={[path]}><App /></MemoryRouter>);

beforeEach(() => {
  vi.clearAllMocks();
  data.listAccounts.mockResolvedValue([acc]);
  for (const k of ["listCosts", "listRevenues", "listPublications", "listMetrics", "listAgents", "listActivity", "listVideoStats"] as const) data[k].mockResolvedValue([]);
});

describe("Ingresos y costes", () => {
  it("sin movimientos muestra guiones, no ceros inventados", async () => {
    renderAt("/revenue");
    expect(await screen.findByText("Sin movimientos este mes")).toBeTruthy();
    expect(screen.getAllByText("—").length).toBeGreaterThan(2);
  });

  it("añade un ingreso y un gasto y calcula el neto", async () => {
    data.addRevenue.mockResolvedValue({ id: "r1", accountId: "a1", source: "Patrocinio", amountUsd: 50, occurredOn: day });
    data.addCost.mockResolvedValue({ id: "c1", accountId: null, agentTaskId: null, category: "tool", description: "n8n", amountUsd: 20, occurredOn: day });
    renderAt("/revenue");
    await waitFor(() => expect(data.listAccounts).toHaveBeenCalled());
    fireEvent.change(await screen.findByLabelText("Origen del ingreso"), { target: { value: "Patrocinio" } });
    fireEvent.change(screen.getByLabelText("Importe del ingreso en dólares"), { target: { value: "50" } });
    fireEvent.click(screen.getByRole("button", { name: "Añadir ingreso" }));
    await waitFor(() => expect(data.addRevenue).toHaveBeenCalledWith(expect.objectContaining({ accountId: "a1", amountUsd: 50 })));
    fireEvent.change(screen.getByLabelText("Descripción del gasto"), { target: { value: "n8n" } });
    fireEvent.change(screen.getByLabelText("Importe del gasto en dólares"), { target: { value: "20" } });
    fireEvent.click(screen.getByRole("button", { name: "Añadir gasto" }));
    await waitFor(() => expect(data.addCost).toHaveBeenCalledWith(expect.objectContaining({ accountId: null, amountUsd: 20 })));
    expect(await screen.findByText("60%")).toBeTruthy();
  });

  it("los costes automáticos de agentes no se pueden borrar", async () => {
    data.listCosts.mockResolvedValue([{ id: "c9", accountId: "a1", agentTaskId: "t1", category: "ai", description: "Chat con el agente", amountUsd: 0.05, occurredOn: day }]);
    renderAt("/revenue");
    expect(await screen.findByText("Automático")).toBeTruthy();
    expect(screen.queryByRole("button", { name: /Borrar gasto/ })).toBeNull();
  });
});

describe("Analítica", () => {
  it("guarda cifras manuales y muestra el error de validación", async () => {
    data.addMetric.mockRejectedValueOnce(new Error("Rellena al menos una cifra"));
    data.addMetric.mockResolvedValueOnce({ id: "m1", accountId: "a1", capturedOn: day, source: "manual", followers: 120, views: null, likes: null, comments: null, shares: null });
    renderAt("/analytics");
    fireEvent.click(await screen.findByRole("button", { name: "Guardar cifras" }));
    expect(await screen.findByRole("alert")).toHaveProperty("textContent", "Rellena al menos una cifra");
    fireEvent.change(screen.getByLabelText("Seguidores"), { target: { value: "120" } });
    fireEvent.click(screen.getByRole("button", { name: "Guardar cifras" }));
    expect(await screen.findByText("manual")).toBeTruthy();
    expect(screen.getAllByText("120").length).toBeGreaterThan(0);
  });
});
