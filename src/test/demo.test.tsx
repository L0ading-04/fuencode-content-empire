import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";

// Base de datos "conectada" pero vigilada: en modo demo no se debe tocar nunca.
const sb = vi.hoisted(() => ({ from: vi.fn(() => { throw new Error("no debería llamarse"); }), rpc: vi.fn(), functions: { invoke: vi.fn() }, auth: { signOut: vi.fn() } }));
vi.mock("../lib/supabase", () => ({ supabase: sb, supabaseConfigured: true }));
vi.mock("../lib/auth", () => ({ useAuth: () => ({ session: { user: { email: "t@example.com" } }, loading: false }) }));

import App from "../App";
import { createAccount, listAccounts, listPublications } from "../lib/data";
import { DEMO_READONLY, demoData, setDemo } from "../lib/demo";
import { emptyAccountInput } from "../lib/types";

const renderAt = (path: string) => render(<MemoryRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }} initialEntries={[path]}><App /></MemoryRouter>);
afterEach(() => { cleanup(); setDemo(false); });

describe("modo demo", () => {
  it("genera un año coherente: publicadas con confirmación y programadas en el futuro", () => {
    const d = demoData();
    expect(d.accounts.length).toBe(5);
    const pub = d.publications.filter((p) => p.status === "published");
    expect(pub.length).toBeGreaterThan(800);
    expect(pub.every((p) => p.publishedAt && p.publishedAt < new Date().toISOString())).toBe(true);
    expect(d.publications.filter((p) => p.status === "scheduled").every((p) => !p.publishedAt)).toBe(true);
    expect(d.revenues.length).toBeGreaterThan(20);
  });

  it("lee datos demo sin tocar la base de datos y bloquea las escrituras", async () => {
    setDemo(true);
    expect((await listAccounts()).length).toBe(5);
    expect((await listPublications()).length).toBeGreaterThan(0);
    await expect(createAccount(emptyAccountInput())).rejects.toThrow(DEMO_READONLY);
    expect(sb.from).not.toHaveBeenCalled();
  });

  it("se activa desde el menú, muestra el aviso y se puede salir", async () => {
    renderAt("/resumen");
    const nav = screen.getAllByRole("navigation", { name: "Principal" })[0];
    fireEvent.click(within(nav).getByRole("button", { name: /Modo demo/ }));
    expect(await screen.findByText(/MODO DEMO/)).toBeTruthy();
    expect(await screen.findByText("Vídeos que han triunfado")).toBeTruthy();
    expect((await screen.findAllByText(/×[0-9.]+ su media/)).length).toBeGreaterThan(0);
    fireEvent.click(within(screen.getByRole("status")).getByRole("button", { name: "Salir del modo demo" }));
    expect(screen.queryByText(/MODO DEMO/)).toBeNull();
  });
  it("muestra el perfil de una cuenta con su cuadrícula de vídeos", async () => {
    setDemo(true);
    renderAt("/accounts/demo-a1");
    expect(await screen.findByRole("heading", { name: "Misterios Ocultos" })).toBeTruthy();
    expect(await screen.findByText(/^\d+ vídeos$/)).toBeTruthy();
    expect(screen.getByRole("button", { name: "Ver más vídeos" })).toBeTruthy();
  });
  it("al pulsar un vídeo abre su ficha con cifras, guion y aprobación", async () => {
    setDemo(true);
    renderAt("/accounts/demo-a1");
    const first = (await screen.findAllByRole("button", { name: /^Ver detalle:/ }))[0];
    fireEvent.click(first);
    const dialog = await screen.findByRole("dialog");
    expect(within(dialog).getByText("Me gusta")).toBeTruthy();
    expect(await within(dialog).findByText(/GANCHO/)).toBeTruthy();
    expect(within(dialog).getByText(/^Aprobado el/)).toBeTruthy();
    fireEvent.click(within(dialog).getByRole("button", { name: "Cerrar" }));
    expect(screen.queryByRole("dialog")).toBeNull();
  });
});
