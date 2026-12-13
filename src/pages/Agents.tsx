import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { AlertTriangle, History, Inbox, Search, PenLine, Film, LineChart, type LucideIcon } from "lucide-react";
import { PageHeader } from "../components/ui/PageHeader";
import { Panel } from "../components/ui/Panel";
import { Badge } from "../components/ui/Badge";
import { Stat } from "../components/ui/Stat";
import { EmptyState } from "../components/ui/EmptyState";
import { AGENT_ROLES, type AgentRole } from "../lib/agents";
import { MODELS } from "../lib/models";
import { listAccounts, listAgentTasks, listAgents } from "../lib/data";
import { fmtUsd } from "../lib/format";
import type { Account, Agent, AgentTask, TaskStatus } from "../lib/types";
import { PlatformMark } from "../components/ui/PlatformMark";
import { MessageSquare } from "lucide-react";

const ROLE_ICON: Record<AgentRole, LucideIcon> = { researcher: Search, creative: PenLine, producer: Film, analyst: LineChart };

const COLUMNS: { status: TaskStatus; label: string }[] = [
  { status: "queued", label: "En cola" },
  { status: "running", label: "Trabajando" },
  { status: "needs_human", label: "Necesita tu intervención" },
  { status: "done", label: "Terminadas" },
];

export default function Agents() {
  const [tasks, setTasks] = useState<AgentTask[]>([]);
  const [agents, setAgents] = useState<Agent[]>([]);
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    Promise.all([listAgentTasks(), listAgents(), listAccounts()])
      .then(([t, a, c]) => { setTasks(t); setAgents(a); setAccounts(c); })
      .catch((e: Error) => setError(e.message));
  }, []);
  const accountOf = (id: string | null) => accounts.find((a) => a.id === id);
  const monthStart = new Date(new Date().getFullYear(), new Date().getMonth(), 1).getTime();
  const agentMonth = (id: string) => tasks.filter((t) => t.agentId === id && t.startedAt && new Date(t.startedAt).getTime() >= monthStart).reduce((s, t) => s + t.costUsd, 0);

  const byRole = (r: AgentRole) => tasks.filter((t) => t.role === r);
  const failed = tasks.filter((t) => t.status === "failed");
  const finished = tasks.filter((t) => t.status === "done").slice(0, 8);
  const spend = tasks.filter((t) => t.startedAt && new Date(t.startedAt).getTime() >= monthStart).reduce((s, t) => s + t.costUsd, 0);
  const accountAgents = agents.filter((a) => a.role === "account");

  return (
    <>
      <PageHeader n="03 · AI Agents" title="Equipo de agentes" lead="Quién trabaja, en qué cuenta, desde cuándo y si necesita tu intervención. Solo se muestra actividad real registrada." />

      {error && <p role="alert" className="mb-4 text-sm text-bad">No se pudieron cargar los agentes: {error}</p>}

      <Panel title="Agentes de cuenta" meta={`${accountAgents.length} agentes`} className="mb-6">
        {accountAgents.length === 0 ? (
          <EmptyState compact icon={MessageSquare} title="Ningún agente de cuenta todavía" body="Cada cuenta tiene su agente. Se activa la primera vez que abres la pestaña Agente de una cuenta." />
        ) : (
          <ul className="divide-y divide-line">
            {accountAgents.map((a) => {
              const acc = accountOf(a.accountId);
              const running = tasks.some((t) => t.agentId === a.id && t.status === "running");
              return (
                <li key={a.id}>
                  <Link to={`/accounts/${a.accountId}`} className="flex flex-wrap items-center gap-4 px-2 py-3 hover:bg-graphite-2">
                    {acc && <PlatformMark id={acc.platform} />}
                    <span className="flex-1"><span className="text-paper">{a.name}</span> <span className="text-sm text-fog">· {MODELS.find((m) => m.id === a.model)?.name ?? a.model}</span></span>
                    <span className="num text-sm text-fog-2">{fmtUsd(agentMonth(a.id))} / {fmtUsd(a.budgetMonthlyUsd)} mes</span>
                    {running ? <Badge tone="teal" dot>Trabajando</Badge> : a.active ? <Badge>Disponible</Badge> : <Badge tone="warn">Desactivado</Badge>}
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
      </Panel>

      <p className="mb-3 text-[13px] font-semibold tracking-wide text-fog-2 uppercase">Equipo de producción · Fase 5</p>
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
        <Panel title="Historial">{finished.length === 0 ? <EmptyState compact icon={History} title="Sin historial" body="Cada tarea terminada queda registrada con su resultado." /> : (
          <ul className="space-y-2 text-sm">{finished.map((t) => <li key={t.id} className="flex justify-between gap-3"><span className="truncate text-fog-2">{t.title}</span><span className="num shrink-0 text-fog">{fmtUsd(t.costUsd)}</span></li>)}</ul>)}
        </Panel>
        <Panel title="Errores">{failed.length === 0 ? <EmptyState compact icon={AlertTriangle} title="Sin errores" body="Los fallos de agentes e integraciones aparecerán aquí." /> : (
          <ul className="space-y-2 text-sm">{failed.slice(0, 8).map((t) => <li key={t.id}><p className="truncate text-fog-2">{t.title}</p><p className="truncate text-xs text-bad">{t.error}</p></li>)}</ul>)}
        </Panel>
        <Panel title="Consumo y costes">
          <div className="grid grid-cols-2 gap-4">
            <Stat label="Gasto IA (mes)" value={tasks.length ? fmtUsd(spend) : null} accent="gold" />
            <Stat label="Tareas" value={tasks.length ? String(tasks.length) : null} hint={tasks.length ? `${failed.length} con error` : undefined} />
          </div>
          <p className="mt-4 flex items-center gap-2 text-xs text-fog"><Inbox size={14} /> Los presupuestos por agente se configuran en Settings.</p>
        </Panel>
      </div>
    </>
  );
}
