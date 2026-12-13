import type { ReactNode } from "react";

type Tone = "neutral" | "teal" | "gold" | "warn" | "bad";

const tones: Record<Tone, string> = {
  neutral: "border-line-strong text-fog-2",
  teal: "border-teal/40 text-teal",
  gold: "border-gold/40 text-gold-2",
  warn: "border-warn/40 text-warn",
  bad: "border-bad/40 text-bad",
};

export function Badge({ tone = "neutral", children, dot }: { tone?: Tone; children: ReactNode; dot?: boolean }) {
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 text-xs ${tones[tone]}`}>
      {dot && <span className={`size-1.5 rounded-full bg-current ${tone === "teal" ? "animate-pulse-soft" : ""}`} />}
      {children}
    </span>
  );
}
