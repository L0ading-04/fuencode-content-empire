import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Activity, Check, Circle } from "lucide-react";
import { PageHeader } from "../components/ui/PageHeader";
import { Panel } from "../components/ui/Panel";
import { Stat } from "../components/ui/Stat";
import { EmptyState } from "../components/ui/EmptyState";
import { listAccounts } from "../lib/data";
import { supabaseConfigured } from "../lib/supabase";
import type { Account } from "../lib/types";

export default function Overview() {
  const [accounts, setAccounts] = useState<Account[]>([]);
  useEffect(() => { listAccounts().then(setAccounts).catch(() => setAccounts([])); }, []);

  const active = accounts.filter((a) => a.status === "active").length;
  const connected = accounts.filter((a) => a.connected).length;

  // Cada paso refleja un estado real comprobable, no un progreso decorativo.
  const setup = [
    { done: supabaseConfigured, label: "Conectar la base de datos", hint: "Fase 3 · Supabase", to: "/settings" },
    { done: accounts.length > 0, label: "Crear la primera cuenta", hint: "Fase 3", to: "/accounts" },
    { done: false, label: "Activar el primer agente", hint: "Fase 4 · Claude", to: "/agents" },
    { done: connected > 0, label: "Conectar Instagram, TikTok o YouTube", hint: "Fase 6 · OAuth oficial", to: "/settings" },
  ];

  return (
    <>
      <PageHeader n="01 · Overview" title="Central de operaciones" lead="El estado de todas tus cuentas, agentes y beneficios en un vistazo." />

      <Panel className="mb-6">
        <div className="grid grid-cols-2 gap-x-6 gap-y-7 sm:grid-cols-4 xl:grid-cols-7">
          <Stat label="Cuentas activas" value={accounts.length ? String(active) : null} accent="teal" />
          <Stat label="Seguidores" value={null} />
          <Stat label="Visualizaciones" value={null} />
          <Stat label="Publicaciones" value={null} />
          <Stat label="Ingresos" value={null} accent="gold" />
          <Stat label="Gastos" value={null} />
          <Stat label="Beneficio neto" value={null} accent="gold" />
        </div>
        <p className="mt-6 border-t border-line pt-4 text-xs text-fog">
          — significa sin datos todavía. Las cifras llegarán de las APIs oficiales y del registro de costes; nunca se muestran estimaciones como datos reales.
        </p>
      </Panel>

      <div className="grid gap-6 lg:grid-cols-5">
        <Panel title="Puesta en marcha" className="lg:col-span-2">
          <ol className="space-y-1">
            {setup.map((s) => (
              <li key={s.label}>
                <Link to={s.to} className="flex items-start gap-3 rounded-lg px-2 py-2.5 hover:bg-graphite-2">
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
          <EmptyState icon={Activity} title="Sin actividad" body="Aquí aparecerán las tareas de los agentes, aprobaciones y publicaciones a medida que ocurran." />
        </Panel>
      </div>
    </>
  );
}
