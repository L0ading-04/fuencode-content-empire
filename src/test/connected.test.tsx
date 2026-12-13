import { beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import type { Account } from "../lib/types";

// Modo con base de datos: sesión simulada y capa de datos espiada (sin red).
const auth = vi.hoisted(() => ({ session: null as null | { user: { email: string } } }));
vi.mock("../lib/supabase", () => ({ supabase: { auth: { signOut: vi.fn() } }, supabaseConfigured: true }));
vi.mock("../lib/auth", () => ({ useAuth: () => ({ session: auth.session, loading: false }) }));

const acc: Account = { id: "a1", name: "Misterios", handle: "misterios", platform: "tiktok", niche: "Misterios e historias", language: "es", audience: "", strategy: "", status: "draft", connected: false, createdAt: "2026-12-13T10:00:00Z" };
const data = vi.hoisted(() => ({
  listAccounts: vi.fn(), getAccount: vi.fn(), createAccount: vi.fn(), updateAccount: vi.fn(), deleteAccount: vi.fn(),
  listAgentTasks: vi.fn(async () => []), listPublications: vi.fn(async () => []),
}));
vi.mock("../lib/data", () => data);

import App from "../App";

const renderAt = (path: string) => render(<MemoryRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }} initialEntries={[path]}><App /></MemoryRouter>);

beforeEach(() => {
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
    fireEvent.change(screen.getByPlaceholderText(/Misterios del mundo/), { target: { value: "X1" } });
    fireEvent.click(screen.getByRole("button", { name: "Guardar cuenta" }));
    expect(await screen.findByRole("alert")).toHaveProperty("textContent", "violación de RLS");
  });
});
