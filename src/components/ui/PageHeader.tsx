import type { ReactNode } from "react";

export function PageHeader({ n, title, lead, actions }: { n: string; title: string; lead: string; actions?: ReactNode }) {
  return (
    <header className="mb-8 flex flex-wrap items-end justify-between gap-4 animate-rise">
      <div className="max-w-2xl">
        <p className="font-mono text-xs tracking-[0.2em] text-gold">{n}</p>
        <h1 className="mt-1 font-display text-[34px] leading-tight font-medium text-paper">{title}</h1>
        <p className="mt-2 text-fog-2">{lead}</p>
      </div>
      {actions && <div className="flex items-center gap-2">{actions}</div>}
    </header>
  );
}
