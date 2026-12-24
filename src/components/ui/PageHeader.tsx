import type { ReactNode } from "react";

export function PageHeader({ title, lead, actions }: { title: string; lead: string; actions?: ReactNode }) {
  return (
    <header className="mb-6 flex flex-wrap items-end justify-between gap-4 animate-rise">
      <div className="max-w-2xl">
        <h1 className="font-display text-[30px] sm:text-[34px] leading-tight font-medium text-paper">{title}</h1>
        <p className="mt-2 text-fog-2">{lead}</p>
      </div>
      {actions && <div className="flex items-center gap-2">{actions}</div>}
    </header>
  );
}
