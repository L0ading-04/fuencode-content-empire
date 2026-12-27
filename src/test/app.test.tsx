import { describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
// Estas pruebas cubren el modo sin base de datos.
vi.mock("../lib/supabase", () => ({ supabase: null, supabaseConfigured: false }));
import App from "../App";
import { LIBRARY_NAV, TOOLS_NAV } from "../lib/nav";

const renderAt = (path: string) => render(<MemoryRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }} initialEntries={[path]}><App /></MemoryRouter>);

describe("navegación", () => {
  it("la barra lateral agrupa biblioteca y herramientas", () => {
    renderAt("/");
    const nav = screen.getByRole("navigation", { name: "Principal" });
    expect(Array.from(nav.querySelectorAll("a")).map((a) => a.textContent)).toEqual([...LIBRARY_NAV, ...TOOLS_NAV].map((n) => n.label));
  });

  it.each([["/", "Mis vídeos"], ["/por-aprobar", "Por aprobar"], ["/programados", "Programados"], ["/publicados", "Publicados"], ["/resumen", "Central de operaciones"], ["/analytics", "Rendimiento"], ["/revenue", "Ingresos y costes"], ["/calendar", "Calendario editorial"], ["/studio", "Estudio de contenido"], ["/accounts", "Tus cuentas"], ["/agents", "Equipo de agentes"], ["/settings", "Configuración"]])("%s se renderiza con su encabezado", (to, title) => {
    renderAt(to);
    expect(screen.getByRole("heading", { level: 1, name: title })).toBeTruthy();
  });

  it("navega al hacer clic en la barra lateral", () => {
    renderAt("/");
    fireEvent.click(screen.getByRole("link", { name: "Calendario" }));
    expect(screen.getByText("Calendario editorial")).toBeTruthy();
  });

  it("ruta desconocida muestra 404", () => {
    renderAt("/nada");
    expect(screen.getByText("Página no encontrada")).toBeTruthy();
  });
});

describe("sin datos inventados", () => {
  it("Overview muestra guiones, no cifras, cuando no hay datos", () => {
    renderAt("/resumen");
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
