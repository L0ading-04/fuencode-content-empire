export const fmtMonth = (d: Date) =>
  d.toLocaleDateString("es-ES", { month: "long", year: "numeric" });

export const fmtRange = (a: Date, b: Date) =>
  `${a.toLocaleDateString("es-ES", { day: "numeric", month: "short" })} – ${b.toLocaleDateString("es-ES", { day: "numeric", month: "short", year: "numeric" })}`;

export const fmtUsd = (n: number) =>
  n.toLocaleString("es-ES", { style: "currency", currency: "USD", maximumFractionDigits: n < 1 ? 4 : 2 });
