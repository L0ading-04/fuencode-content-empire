import { beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import type { Account, Agent } from "../lib/types";

// Modo con base de datos: sesión simulada y capa de datos espiada (sin red).
const auth = vi.hoisted(() => ({ session: null as null | { user: { email: string } } }));
vi.mock("../lib/supabase", () => ({ supabase: { auth: { signOut: vi.fn() } }, supabaseConfigured: true }));
vi.mock("../lib/auth", () => ({ useAuth: () => ({ session: auth.session, loading: false }) }));

const acc: Account = { id: "a1", name: "Misterios", handle: "misterios", platform: "tiktok", niche: "Misterios e historias", language: "es", audience: "", strategy: "", status: "draft", connected: false, createdAt: "2026-12-13T10:00:00Z" };
const data = vi.hoisted(() => ({
  listContent: vi.fn(async (): Promise<unknown[]> => []),
  listAccounts: vi.fn(), getAccount: vi.fn(), createAccount: vi.fn(), updateAccount: vi.fn(), deleteAccount: vi.fn(),
  listAgentTasks: vi.fn(async (): Promise<unknown[]> => []), listPublications: vi.fn(async (): Promise<unknown[]> => []),
  listAgents: vi.fn(async (): Promise<unknown[]> => []), getOrCreateAccountAgent: vi.fn(), updateAgent: vi.fn(),
  getAgentSpend: vi.fn(async () => ({ todayUsd: 0, monthUsd: 0 })), listAgentMessages: vi.fn(async (): Promise<unknown[]> => []), sendAgentMessage: vi.fn(),
  suggestAccounts: vi.fn(),
  listVideoStats: vi.fn(async (): Promise<unknown[]> => []), listMetrics: vi.fn(async (): Promise<unknown[]> => []),
  listRevenues: vi.fn(async (): Promise<unknown[]> => []), listCosts: vi.fn(async (): Promise<unknown[]> => []),
}));
vi.mock("../lib/data", () => data);

import App from "../App";

const renderAt = (path: string) => render(<MemoryRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }} initialEntries={[path]}><App /></MemoryRouter>);

const agent: Agent = { id: "g1", accountId: "a1", role: "account", name: "Agente de Misterios", model: "claude-opus-5-5", active: true, budgetDailyUsd: 1, budgetMonthlyUsd: 20, notes: [] };

beforeEach(() => {
  data.getOrCreateAccountAgent.mockResolvedValue(agent);
  data.listAgents.mockResolvedValue([]);
  data.listAgentMessages.mockResolvedValue([]);
  auth.session = { user: { email: "thomas@example.com" } };
  data.listAccounts.mockResolvedValue([]);
  data.createAccount.mockResolvedValue(acc);
  data.getAccount.mockResolvedValue(acc);
  data.updateAccount.mockImplementation(async (_id: string, v: Partial<Account>) => ({ ...acc, ...v }));
});

describe("con base de datos", () => {
  it("sin sesión muestra el login", () => {
    auth.session = null;
    renderAt("/");
    expect(screen.getByRole("heading", { name: "Entrar" })).toBeTruthy();
  });

  it("crea una cuenta y abre su ficha", async () => {
    renderAt("/accounts");
    fireEvent.click(await screen.findByRole("button", { name: /Crear cuenta/ }));
    fireEvent.click(screen.getByRole("tab", { name: "A mano" }));
    fireEvent.change(screen.getByPlaceholderText(/Misterios del mundo/), { target: { value: "Misterios" } });
    const dialog = screen.getByRole("dialog");
    fireEvent.click(within(dialog).getByRole("button", { name: /TikTok/ }));
    fireEvent.click(screen.getByRole("button", { name: "Guardar cuenta" }));
    await waitFor(() => expect(data.createAccount).toHaveBeenCalledWith(expect.objectContaining({ name: "Misterios", platform: "tiktok" })));
    expect(await screen.findByRole("heading", { name: "Misterios" })).toBeTruthy();
  });

  it("lista y filtra por plataforma", async () => {
    data.listAccounts.mockResolvedValue([acc]);
    renderAt("/accounts");
    expect(await screen.findByText("Misterios")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: /YouTube/ }));
    expect(screen.getByText("Ninguna cuenta con estos filtros")).toBeTruthy();
  });

  it("configura la cuenta y guarda cambios", async () => {
    renderAt("/accounts/a1");
    fireEvent.click(await screen.findByRole("tab", { name: "Configurar" }));
    fireEvent.change(screen.getByPlaceholderText(/Quién debe ver/), { target: { value: "Adultos 25-45" } });
    fireEvent.click(screen.getByRole("button", { name: "Guardar cambios" }));
    await waitFor(() => expect(data.updateAccount).toHaveBeenCalledWith("a1", expect.objectContaining({ audience: "Adultos 25-45", platform: "tiktok" })));
    expect(await screen.findByText("Cambios guardados.")).toBeTruthy();
  });

  it("muestra el error si guardar falla", async () => {
    data.createAccount.mockRejectedValue(new Error("violación de RLS"));
    renderAt("/accounts");
    fireEvent.click(await screen.findByRole("button", { name: /Crear cuenta/ }));
    fireEvent.click(screen.getByRole("tab", { name: "A mano" }));
    fireEvent.change(screen.getByPlaceholderText(/Misterios del mundo/), { target: { value: "X1" } });
    fireEvent.click(screen.getByRole("button", { name: "Guardar cuenta" }));
    expect(await screen.findByRole("alert")).toHaveProperty("textContent", "violación de RLS");
  });
});

describe("agente de cuenta", () => {
  it("envía un mensaje y muestra la respuesta real con su coste", async () => {
    data.sendAgentMessage.mockResolvedValue({ reply: "La cuenta no tiene métricas todavía.", costUsd: 0.0123, inputTokens: 100, outputTokens: 50, model: "claude-opus-5-5", actions: ["save_ideas"] });
    data.getAgentSpend.mockResolvedValue({ todayUsd: 0.0123, monthUsd: 0.0123 });
    renderAt("/accounts/a1");
    fireEvent.click(await screen.findByRole("tab", { name: "Agente" }));
    fireEvent.click(await screen.findByRole("button", { name: "¿Cómo va esta cuenta?" }));
    expect(await screen.findByText("La cuenta no tiene métricas todavía.")).toBeTruthy();
    expect(data.sendAgentMessage).toHaveBeenCalledWith("a1", "¿Cómo va esta cuenta?");
    expect(screen.getByText("Ideas guardadas")).toBeTruthy();
  });

  it("si el presupuesto está agotado muestra el aviso y conserva el texto", async () => {
    data.sendAgentMessage.mockRejectedValue(new Error("Presupuesto agotado"));
    renderAt("/accounts/a1");
    fireEvent.click(await screen.findByRole("tab", { name: "Agente" }));
    const box = await screen.findByLabelText("Mensaje para el agente");
    await waitFor(() => expect(data.getOrCreateAccountAgent).toHaveBeenCalled());
    fireEvent.change(box, { target: { value: "Escribe un guion" } });
    fireEvent.click(await screen.findByRole("button", { name: "Enviar" }));
    expect(await screen.findByRole("alert")).toHaveProperty("textContent", "Presupuesto agotado");
    expect((box as HTMLTextAreaElement).value).toBe("Escribe un guion");
  });

  it("guarda el presupuesto de un agente", async () => {
    data.listAgents.mockResolvedValue([agent]);
    data.listAccounts.mockResolvedValue([acc]);
    data.updateAgent.mockImplementation(async (_id: string, p: Partial<Agent>) => ({ ...agent, ...p }));
    renderAt("/settings");
    fireEvent.click(screen.getByRole("tab", { name: "Presupuestos y agentes" }));
    fireEvent.change(await screen.findByLabelText("Límite diario de Agente de Misterios"), { target: { value: "2" } });
    fireEvent.click(screen.getByRole("button", { name: "Guardar" }));
    await waitFor(() => expect(data.updateAgent).toHaveBeenCalledWith("g1", expect.objectContaining({ budgetDailyUsd: 2 })));
  });

  it("no deja un límite diario mayor que el mensual", async () => {
    data.listAgents.mockResolvedValue([agent]);
    renderAt("/settings");
    fireEvent.click(screen.getByRole("tab", { name: "Presupuestos y agentes" }));
    fireEvent.change(await screen.findByLabelText("Límite diario de Agente de Misterios"), { target: { value: "50" } });
    expect((screen.getByRole("button", { name: "Guardar" }) as HTMLButtonElement).disabled).toBe(true);
  });
});

describe("asistente de cuentas", () => {
  it("propone nombres y solo crea la cuenta al confirmar", async () => {
    data.createAccount.mockClear();
    data.suggestAccounts.mockResolvedValue({ costUsd: 0.01, proposals: [
      { name: "Ecos del Pasado", handle: "ecosdelpasado", platform: "youtube", niche: "Historia", audience: "Curiosos", strategy: "Shorts diarios", why: "Poca competencia en español" },
    ] });
    renderAt("/accounts");
    fireEvent.click(await screen.findByRole("button", { name: /Crear cuenta/ }));
    fireEvent.change(screen.getByPlaceholderText(/misterios sin resolver/), { target: { value: "historia olvidada" } });
    fireEvent.click(screen.getByRole("button", { name: /Proponer nombres/ }));
    await waitFor(() => expect(data.suggestAccounts).toHaveBeenCalledWith("historia olvidada", null, "es"));
    fireEvent.click(await screen.findByRole("button", { name: "Elegir Ecos del Pasado" }));
    expect(data.createAccount).not.toHaveBeenCalled();
    expect((screen.getByPlaceholderText(/Misterios del mundo/) as HTMLInputElement).value).toBe("Ecos del Pasado");
    fireEvent.click(screen.getByRole("button", { name: "Guardar cuenta" }));
    await waitFor(() => expect(data.createAccount).toHaveBeenCalledWith(expect.objectContaining({ name: "Ecos del Pasado", platform: "youtube", handle: "ecosdelpasado" })));
  });

  it("sin clave de Claude explica qué falta", async () => {
    data.suggestAccounts.mockRejectedValue(new Error("Falta la clave de Claude en Supabase (secreto ANTHROPIC_API_KEY)."));
    renderAt("/accounts");
    fireEvent.click(await screen.findByRole("button", { name: /Crear cuenta/ }));
    fireEvent.change(screen.getByPlaceholderText(/misterios sin resolver/), { target: { value: "viajes" } });
    fireEvent.click(screen.getByRole("button", { name: /Proponer nombres/ }));
    expect((await screen.findByRole("alert")).textContent).toMatch(/Falta la clave de Claude/);
  });
});
