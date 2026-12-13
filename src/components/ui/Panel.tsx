import type { ReactNode } from "react";

export function Panel({ title, meta, children, className = "" }: { title?: string; meta?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <section className={`surface p-5 animate-rise ${className}`}>
      {(title || meta) && (
        <div className="mb-4 flex items-center justify-between gap-3">
          {title && <h2 className="text-[13px] font-semibold tracking-wide text-fog-2 uppercase">{title}</h2>}
          {meta && <div className="text-sm text-fog">{meta}</div>}
        </div>
      )}
      {children}
    </section>
  );
}
