// Movimiento 3D: inclinación de tarjetas (.tilt) y profundidad del fondo con el puntero.
// Solo escribe variables CSS; el aspecto está en index.css. Sin ratón (móvil) o con
// "reducir movimiento" no se activa: en móvil el relieve llega al desplazarse, por CSS.

/** true si la app se ve dentro del panel de la VPS (panel.fuencode.tech/os/#empire). */
export const isEmbedded = () => typeof window !== "undefined" && window.self !== window.top;

/** Ángulos de inclinación según el punto (0–1) de la tarjeta y su máximo en grados. */
export function tiltAngles(x: number, y: number, max: number) {
  const c = (n: number) => Math.min(1, Math.max(0, n)) - 0.5;
  return { rx: -c(y) * 2 * max, ry: c(x) * 2 * max };
}

export function startMotion(): () => void {
  const ok = window.matchMedia?.("(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)").matches;
  if (!ok) return () => undefined;
  let card: HTMLElement | null = null;
  let raf = 0;
  const release = () => {
    card?.classList.remove("tilting");
    ["--rx", "--ry"].forEach((v) => card?.style.removeProperty(v));
    card = null;
  };
  const move = (e: PointerEvent) => {
    cancelAnimationFrame(raf);
    raf = requestAnimationFrame(() => {
      const root = document.documentElement.style;
      root.setProperty("--px", (e.clientX / window.innerWidth - 0.5).toFixed(3));
      root.setProperty("--py", (e.clientY / window.innerHeight - 0.5).toFixed(3));
      const next = e.target instanceof Element ? e.target.closest<HTMLElement>(".tilt") : null;
      if (next !== card) release();
      if (!next) return;
      const r = next.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
      const { rx, ry } = tiltAngles(x, y, Number(next.dataset.tilt ?? 8));
      card = next;
      next.classList.add("tilting");
      next.style.setProperty("--rx", `${rx.toFixed(2)}deg`);
      next.style.setProperty("--ry", `${ry.toFixed(2)}deg`);
      next.style.setProperty("--gx", `${(x * 100).toFixed(1)}%`);
      next.style.setProperty("--gy", `${(y * 100).toFixed(1)}%`);
    });
  };
  document.addEventListener("pointermove", move, { passive: true });
  document.documentElement.addEventListener("pointerleave", release);
  return () => {
    cancelAnimationFrame(raf);
    release();
    document.removeEventListener("pointermove", move);
    document.documentElement.removeEventListener("pointerleave", release);
  };
}
