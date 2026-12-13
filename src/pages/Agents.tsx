import { useEffect, useState } from "react";
import { AlertTriangle, History, Inbox, Search, PenLine, Film, LineChart, type LucideIcon } from "lucide-react";
import { PageHeader } from "../components/ui/PageHeader";
import { Panel } from "../components/ui/Panel";
import { Badge } from "../components/ui/Badge";
import { Stat } from "../components/ui/Stat";
import { EmptyState } from "../components/ui/EmptyState";
import { AGENT_ROLES, type AgentRole } from "../lib/agents";
import { MODELS } from "../lib/models";
import { listAgentTasks } from "../lib/data";
import { fmtUsd } from "../lib/format";
import type { AgentTask, TaskStatus } from "../lib/types";

const ROLE_ICON: Record<AgentRole, LucideIcon> = { researcher: Search, creative: PenLine, producer: Film, analyst: LineChart };

const COLUMNS: { status: TaskStatus; label: string }[] = [
  { status: "queued", label: "En cola" },
  { status: "running", label: "Trabajando" },
  { status: "needs_human", label: "Necesita tu intervención" },
  { status: "done", label: "Terminadas" },
];

export default function Agents() {
  const [tasks, setTasks] = useState<AgentTask[]>([]);
  useEffect(() => { listAgentTasks().then(setTasks); }, []);

  const byRole = (r: AgentRole) => tasks.filter((t) => t.role === r);
  const failed = tasks.filter((t) => t.status === "failed");
  const spend = tasks.reduce((s, t) => s + t.costUsd, 0);

  return (
    <>
      <PageHeader n="03 · AI Agents" title="Equipo de agentes" lead="Quién trabaja, en qué cuenta, desde cuándo y si necesita tu intervención. Solo se muestra actividad real registrada." />

      <div className="mb-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {AGENT_ROLES.map((r) => {
          const Icon = ROLE_ICON[r.id];
          const running = byRole(r.id).find((t) => t.status === "running");
          const model = MODELS.find((m) => m.id === r.defaultModel)!;
          return (
            <Panel key={r.id} className="!p-4">
              <div className="flex items-start justify-between">
                <div className={`grid size-10 place-items-center rounded-lg border ${running ? "border-teal/50 text-teal" : "border-line text-fog-2"}`}><Icon size={18} strokeWidth={1.6} /></div>
                {running ? <Badge tone="teal" dot>Trabajando</Badge> : <Badge>Sin tareas</Badge>}
              </div>
              <p className="mt-3 font-medium">{r.name}</p>
              <p className="mt-1 text-sm text-fog">{r.mission}</p>
              <p className="mt-3 border-t border-line pt-3 font-mono text-[11px] text-fog">{model.name} · pasos {r.steps.join(", ")}</p>
            </Panel>
          );
        })}
      </div>

      <Panel title="Tablero de tareas" meta={`${tasks.length} tareas`} className="mb-6">
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-4">
          {COLUMNS.map((c) => {
            const items = tasks.filter((t) => t.status === c.status);
            return (
              <div key={c.status} className="rounded-lg border border-line bg-coal-2 p-3">
                <p className="mb-2 flex items-center justify-between text-sm text-fog-2">{c.label}<span className="num text-fog">{items.length}</span></p>
                {items.length === 0 ? <p className="py-6 text-center text-xs text-fog/70">Vacío</p> : items.map((t) => <p key={t.id} className="rounded-md bg-graphite-2 p-2 text-sm">{t.title}</p>)}
              </div>
            );
          })}
        </div>
      </Panel>

      <div className="grid gap-6 lg:grid-cols-3">
        <Panel title="Historial"><EmptyState compact icon={History} title="Sin historial" body="Cada tarea terminada queda registrada con su resultado." /></Panel>
        <Panel title="Errores"><EmptyState compact icon={AlertTriangle} title={failed.length ? `${failed.length} errores` : "Sin errores"} body="Los fallos de agentes e integraciones aparecerán aquí." /></Panel>
        <Panel title="Consumo y costes">
          <div className="grid grid-cols-2 gap-4">
            <Stat label="Gasto IA (mes)" value={tasks.length ? fmtUsd(spend) : null} accent="gold" />
            <Stat label="Tareas" value={tasks.length ? String(tasks.length) : null} />
          </div>
          <p className="mt-4 flex items-center gap-2 text-xs text-fog"><Inbox size={14} /> Los presupuestos por agente se configuran en Settings.</p>
        </Panel>
      </div>
    </>
  );
}
