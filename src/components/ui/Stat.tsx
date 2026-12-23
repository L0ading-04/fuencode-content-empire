/** Métrica. value=null significa "sin datos": se muestra un guion, nunca un cero inventado. */
export function Stat({ label, value, hint, accent }: { label: string; value: string | null; hint?: string; accent?: "gold" | "teal" }) {
  const color = value === null ? "text-fog" : accent === "teal" ? "text-teal" : accent === "gold" ? "text-gold-2" : "text-paper";
  return (
    <div className="min-w-0">
      <p className="text-[13px] text-fog">{label}</p>
      <p className={`num mt-1 font-display text-[22px] leading-none sm:text-[28px] ${color}`}>{value ?? "—"}</p>
      {hint && <p className="mt-1.5 text-xs text-fog">{hint}</p>}
    </div>
  );
}
