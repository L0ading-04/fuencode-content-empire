import { describe, it, expect, afterEach } from "vitest";
import { act, render, screen } from "@testing-library/react";
import { setDemo } from "../lib/demo";
import { startLive, stopLive, tick } from "../lib/demoLive";
import { DemoToasts } from "../components/DemoToasts";

afterEach(() => { act(() => stopLive()); setDemo(false); });

describe("modo demo en directo", () => {
  it("tick suma facturación y crea un evento", () => {
    setDemo(true);
    const ev = tick("revenue")!;
    expect(ev.kind).toBe("revenue");
    expect(ev.amount).toBeGreaterThan(0);
    expect(ev.title).toMatch(/facturados/);
  });

  it("muestra la notificación con la etiqueta DEMO", () => {
    setDemo(true);
    render(<DemoToasts />);
    act(() => { tick("views"); });
    expect(screen.getByText(/visitas en la última hora/)).toBeTruthy();
    expect(screen.getByText("DEMO")).toBeTruthy();
  });

  it("no arranca sin modo demo", () => {
    setDemo(false);
    render(<DemoToasts />);
    act(() => startLive());
    expect(screen.queryByRole("status")).toBeNull();
  });
});
