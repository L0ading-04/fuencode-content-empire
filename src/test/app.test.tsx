import { describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
// Estas pruebas cubren el modo sin base de datos.
vi.mock("../lib/supabase", () => ({ supabase: null, supabaseConfigured: false }));
import App from "../App";
import { NAV } from "../lib/nav";

const renderAt = (path: string) => render(<MemoryRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }} initialEntries={[path]}><App /></MemoryRouter>);

describe("navegación", () => {
  it("la barra lateral tiene exactamente las 8 secciones", () => {
    renderAt("/");
    const nav = screen.getAllByRole("navigation", { name: "Principal" })[0];
    const links = nav.querySelectorAll("a");
    expect(Array.from(links).map((a) => a.textContent)).toEqual(NAV.map((n) => `${n.n}${n.label}`));
  });

  it.each(NAV.map((n) => [n.to, n.n] as const))("%s se renderiza con su encabezado", (to, n) => {
    renderAt(to);
    expect(screen.getByText(new RegExp(`^${n} ·`))).toBeTruthy();
  });

  it("navega al hacer clic en la barra lateral", () => {
    renderAt("/");
    fireEvent.click(screen.getAllByRole("link", { name: /Content Calendar/ })[0]);
    expect(screen.getByText("Calendario editorial")).toBeTruthy();
  });

  it("ruta desconocida muestra 404", () => {
    renderAt("/nada");
    expect(screen.getByText("Página no encontrada")).toBeTruthy();
  });
});

describe("sin datos inventados", () => {
  it("Overview muestra guiones, no cifras, cuando no hay datos", () => {
    renderAt("/");
    expect(screen.getAllByText("—").length).toBe(7);
  });

  it("crear cuenta no permite guardar sin base de datos", () => {
    renderAt("/accounts");
    fireEvent.click(screen.getByRole("button", { name: /Crear cuenta/ }));
    fireEvent.click(screen.getByRole("tab", { name: "A mano" }));
    fireEvent.change(screen.getByPlaceholderText(/Misterios del mundo/), { target: { value: "Prueba" } });
    expect((screen.getByRole("button", { name: "Guardar cuenta" }) as HTMLButtonElement).disabled).toBe(true);
  });
});
