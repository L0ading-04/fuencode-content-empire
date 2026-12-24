import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Activity, Check, Circle } from "lucide-react";
import { PageHeader } from "../components/ui/PageHeader";
import { Panel } from "../components/ui/Panel";
import { Stat } from "../components/ui/Stat";
import { EmptyState } from "../components/ui/EmptyState";
import { listAccounts, listActivity, listAgents, listCosts, listMetrics, listPublications, listRevenues, listVideoStats } from "../lib/data";
import { TopVideos, LatestVideos } from "../components/VideoBoard";
import { LivePanel } from "../components/LivePanel";
import { useDemo } from "../lib/demo";
import { supabaseConfigured } from "../lib/supabase";
import { currentMonth, latestMetrics, rankVideos, summarize, type RankedVideo } from "../lib/money";
import { fmtUsd } from "../lib/format";
import type { Account, Agent, AuditEntry, Cost, MetricSnapshot, Publication, Revenue } from "../lib/types";

const ACTION_LABEL: Record<string, string> = {
  "account.create": "Cuenta creada", "account.update": "Cuenta editada", "account.delete": "Cuenta eliminada",
  "content.create": "Idea creada", "content.review": "Enviada a revisión", "content.approved": "Pieza aprobada", "content.rejected": "Pieza rechazada", "content.archive": "Pieza archivada",
  "publication.schedule": "Publicación programada", "publication.reschedule": "Hora cambiada", "publication.published": "Publicada", "publication.cancel": "Programación cancelada",
  "cost.create": "Gasto añadido", "cost.delete": "Gasto borrado", "revenue.create": "Ingreso añadido", "revenue.delete": "Ingreso borrado", "metric.create": "Cifras apuntadas",
};
const describe = (e: AuditEntry) => {
  const d = e.details as Record<string, unknown>;
  const what = (d.title ?? d.name ?? d.description ?? d.source ?? "") as string;
  return `${ACTION_LABEL[e.action] ?? e.action}${what ? `: ${what}` : ""}`;
};

export default function Overview() {
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [agents, setAgents] = useState<Agent[]>([]);
  const [pubs, setPubs] = useState<Publication[]>([]);
  const [costs, setCosts] = useState<Cost[]>([]);
  const [revenues, setRevenues] = useState<Revenue[]>([]);
  const [metrics, setMetrics] = useState<MetricSnapshot[]>([]);
  const [activity, setActivity] = useState<AuditEntry[]>([]);
  const [videos, setVideos] = useState<RankedVideo[]>([]);
  const demo = useDemo();
  useEffect(() => {
    // Cada bloque falla por separado: si uno no carga, el resto se ve igual.
    listAccounts().then(setAccounts).catch(() => setAccounts([]));
    listAgents().then(setAgents).catch(() => undefined);
    listPublications().then(setPubs).catch(() => undefined);
    listCosts().then(setCosts).catch(() => undefined);
    listRevenues().then(setRevenues).catch(() => undefined);
    listMetrics().then(setMetrics).catch(() => undefined);
    listActivity().then(setActivity).catch(() => undefined);
    listVideoStats().then((v) => setVideos(rankVideos(v))).catch(() => undefined);
  }, []);
  const money = summarize(currentMonth(), revenues, costs, pubs);
  const hasMoney = money.revenue > 0 || money.cost > 0;
  const latest = [...latestMetrics(metrics).values()];
  const total = (k: "followers" | "views") => { const v = latest.map((m) => m[k]).filter((x): x is number => x !== null); return v.length ? v.reduce((a, b) => a + b, 0).toLocaleString("es-ES") : null; };
  const published = pubs.filter((p) => p.status === "published").length;

  const active = accounts.filter((a) => a.status === "active").length;
  const connected = accounts.filter((a) => a.connected).length;

  // Cada paso refleja un estado real comprobable, no un progreso decorativo.
  const setup = [
    { done: supabaseConfigured, label: "Conectar la base de datos", hint: "Fase 3 · Supabase", to: "/settings" },
    { done: accounts.length > 0, label: "Crear la primera cuenta", hint: "Fase 3", to: "/accounts" },
    { done: agents.length > 0, label: "Activar el primer agente", hint: "Fase 4 · abre el chat de una cuenta (necesita la clave de Claude)", to: "/agents" },
    { done: connected > 0, label: "Conectar Instagram, TikTok o YouTube", hint: "Fase 6 · OAuth oficial", to: "/settings" },
  ];

  return (
    <>
      <PageHeader title="Central de operaciones" lead="El estado de todas tus cuentas, agentes y beneficios en un vistazo." />

      {demo && <LivePanel />}

      <Panel className="mb-6">
        <div className="grid grid-cols-2 gap-x-6 gap-y-7 sm:grid-cols-4">
          <Stat label="Cuentas activas" value={accounts.length ? String(active) : null} accent="teal" />
          <Stat label="Seguidores" value={total("followers")} />
          <Stat label="Visualizaciones" value={total("views")} />
          <Stat label="Publicaciones" value={pubs.length ? String(published) : null} hint="Confirmadas por API" />
          <Stat label="Ingresos (mes)" value={hasMoney ? fmtUsd(money.revenue) : null} accent="gold" />
          <Stat label="Gastos (mes)" value={hasMoney ? fmtUsd(money.cost) : null} />
          <Stat label="Beneficio neto" value={hasMoney ? fmtUsd(money.net) : null} accent="gold" />
        </div>
        <p className="mt-6 border-t border-line pt-4 text-xs text-fog">
          — significa sin datos todavía. Las cifras salen de lo que registras, del coste real de los agentes y, más adelante, de las APIs oficiales; nunca de estimaciones.
        </p>
      </Panel>

      <div className="mb-6 grid gap-6 lg:grid-cols-2">
        <TopVideos videos={videos} accounts={accounts} />
        <LatestVideos videos={videos} accounts={accounts} />
      </div>

      <div className="grid gap-6 lg:grid-cols-5">
        <Panel title="Puesta en marcha" className="lg:col-span-2">
          <ol className="space-y-1">
            {setup.map((s) => (
              <li key={s.label}>
                <Link to={s.to} className="flex items-start gap-3 rounded-lg px-2 py-2.5 hover:bg-white/[0.05] rounded-xl">
                  {s.done ? <Check size={18} className="mt-0.5 text-teal" aria-label="Hecho" /> : <Circle size={18} className="mt-0.5 text-fog/60" aria-label="Pendiente" />}
                  <span>
                    <span className={s.done ? "text-fog line-through" : "text-paper"}>{s.label}</span>
                    <span className="block text-xs text-fog">{s.hint}</span>
                  </span>
                </Link>
              </li>
            ))}
          </ol>
        </Panel>

        <Panel title="Actividad reciente" className="lg:col-span-3">
          {activity.length === 0 ? (
            <EmptyState icon={Activity} title="Sin actividad" body="Aquí aparecerán las tareas de los agentes, aprobaciones y publicaciones a medida que ocurran." />
          ) : (
            <ul className="divide-y divide-line text-sm">
              {activity.map((e) => (
                <li key={e.id} className="flex items-center gap-3 py-2">
                  <span className="min-w-0 flex-1 truncate">{describe(e)}</span>
                  <span className="shrink-0 text-xs text-fog">{e.actor === "agent" ? "Agente · " : ""}{new Date(e.createdAt).toLocaleString("es-ES", { dateStyle: "short", timeStyle: "short" })}</span>
                </li>
              ))}
            </ul>
          )}
        </Panel>
      </div>
    </>
  );
}
