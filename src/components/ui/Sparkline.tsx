/** Línea con área para una serie temporal (seguidores, vistas...). Usa el color de estado activo. */
export function Sparkline({ points, label, height = 160 }: { points: { d: string; v: number }[]; label: string; height?: number }) {
  const W = 600, H = height, P = 8;
  const min = Math.min(...points.map((p) => p.v)), max = Math.max(...points.map((p) => p.v));
  const x = (i: number) => P + (i / Math.max(1, points.length - 1)) * (W - 2 * P);
  const y = (v: number) => H - P - ((v - min) / Math.max(1, max - min)) * (H - 2 * P);
  const line = points.map((p, i) => `${i ? "L" : "M"}${x(i).toFixed(1)},${y(p.v).toFixed(1)}`).join(" ");
  const gid = `spark-${label.replace(/\W/g, "")}`;
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="w-full" style={{ height }} role="img" aria-label={label} preserveAspectRatio="none">
      <defs><linearGradient id={gid} x1="0" x2="0" y1="0" y2="1"><stop offset="0" stopColor="var(--color-teal)" stopOpacity="0.35" /><stop offset="1" stopColor="var(--color-teal)" stopOpacity="0" /></linearGradient></defs>
      <path d={`${line} L${x(points.length - 1)},${H} L${x(0)},${H} Z`} fill={`url(#${gid})`} />
      <path d={line} fill="none" stroke="var(--color-teal)" strokeWidth="2.5" vectorEffect="non-scaling-stroke" strokeLinejoin="round" />
    </svg>
  );
}
