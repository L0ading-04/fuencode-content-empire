import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";

/** Estado vacío honesto: explica por qué no hay datos y qué los traerá. */
export function EmptyState({ icon: Icon, title, body, action, compact }: { icon: LucideIcon; title: string; body: string; action?: ReactNode; compact?: boolean }) {
  return (
    <div className={`flex flex-col items-center justify-center text-center ${compact ? "py-6" : "py-12"}`}>
      <div className="mb-3 grid size-11 place-items-center rounded-full border border-white/10 bg-white/[0.05] text-gold backdrop-blur-md">
        <Icon size={20} strokeWidth={1.6} aria-hidden />
      </div>
      <p className="font-medium text-paper">{title}</p>
      <p className="mt-1 max-w-sm text-sm text-fog">{body}</p>
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}
