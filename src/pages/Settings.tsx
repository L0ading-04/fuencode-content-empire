import { useState } from "react";
import { Check, Minus } from "lucide-react";
import { PageHeader } from "../components/ui/PageHeader";
import { Panel } from "../components/ui/Panel";
import { Segmented } from "../components/ui/Segmented";
import { Badge } from "../components/ui/Badge";
import { PlatformMark } from "../components/ui/PlatformMark";
import { PLATFORMS } from "../lib/platforms";
import { MODELS, estimateCost } from "../lib/models";
import { supabaseConfigured } from "../lib/supabase";
import { fmtUsd } from "../lib/format";

type Tab = "connections" | "models" | "budgets" | "security" | "users";

export default function Settings() {
  const [tab, setTab] = useState<Tab>("connections");
  return (
    <>
      <PageHeader n="08 · Settings" title="Configuración" lead="Conexiones, modelos de IA, presupuestos y seguridad." />
      <div className="mb-5 overflow-x-auto">
        <Segmented label="Secciones de configuración" value={tab} onChange={setTab} options={[
          { value: "connections", label: "Conexiones y APIs" },
          { value: "models", label: "Modelos de IA" },
          { value: "budgets", label: "Presupuestos y agentes" },
          { value: "security", label: "Seguridad" },
          { value: "users", label: "Usuarios" },
        ]} />
      </div>
      {tab === "connections" && <Connections />}
      {tab === "models" && <Models />}
      {tab === "budgets" && <Budgets />}
      {tab === "security" && <Security />}
      {tab === "users" && <Panel title="Usuarios"><p className="text-sm text-fog-2">El acceso es con Supabase Auth y cada usuario solo ve sus datos. Tras crear tu acceso conviene desactivar los registros nuevos en Supabase. La gestión de más usuarios y roles se añadirá cuando la necesites.</p></Panel>}
    </>
  );
}

function Connections() {
  return (
    <div className="space-y-4">
      <Panel title="Base de datos">
        <div className="flex items-center justify-between">
          <p>Supabase <span className="text-sm text-fog">· persistencia, autenticación y almacenamiento</span></p>
          {supabaseConfigured ? <Badge tone="teal" dot>Conectado</Badge> : <Badge>No configurado · Fase 3</Badge>}
        </div>
      </Panel>
      {PLATFORMS.map((p) => (
        <Panel key={p.id}>
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="flex items-center gap-3"><PlatformMark id={p.id} /><div><p className="font-medium">{p.name}</p><p className="text-sm text-fog">{p.api}</p></div></div>
            <Badge>No conectado · Fase 6</Badge>
          </div>
          <div className="mt-4 grid gap-4 text-sm md:grid-cols-3">
            <div><p className="mb-1 text-xs tracking-wide text-fog uppercase">Requisitos</p><ul className="space-y-1 text-fog-2">{p.requirements.map((r) => <li key={r}>· {r}</li>)}</ul></div>
            <div><p className="mb-1 text-xs tracking-wide text-fog uppercase">Límites</p><p className="text-fog-2">{p.limits}</p></div>
            <div><p className="mb-1 text-xs tracking-wide text-warn uppercase">A tener en cuenta</p><p className="text-fog-2">{p.caveat}</p></div>
          </div>
        </Panel>
      ))}
    </div>
  );
}

function Models() {
  const [model, setModel] = useState(MODELS[1].id);
  const [inTok, setInTok] = useState(20000);
  const [outTok, setOutTok] = useState(3000);
  const cost = estimateCost(model, inTok, outTok);
  const input = "w-full rounded-lg border border-line bg-coal-2 px-3 py-2 text-paper num";
  return (
    <div className="grid gap-6 lg:grid-cols-5">
      <Panel title="Modelos disponibles" meta="USD por millón de tokens" className="lg:col-span-3">
        <table className="w-full text-sm">
          <thead><tr className="text-left text-xs text-fog"><th className="pb-2 font-normal">Modelo</th><th className="pb-2 text-right font-normal">Entrada</th><th className="pb-2 text-right font-normal">Salida</th></tr></thead>
          <tbody className="divide-y divide-line">
            {MODELS.map((m) => (
              <tr key={m.id}><td className="py-3"><p>{m.name}</p><p className="text-xs text-fog">{m.use}</p></td><td className="num text-right">{fmtUsd(m.inputPerM)}</td><td className="num text-right">{fmtUsd(m.outputPerM)}</td></tr>
            ))}
          </tbody>
        </table>
      </Panel>
      <Panel title="Calculadora de coste por tarea" className="lg:col-span-2">
        <div className="space-y-3 text-sm">
          <label className="block"><span className="mb-1 block text-fog-2">Modelo</span><select className={input} value={model} onChange={(e) => setModel(e.target.value)}>{MODELS.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}</select></label>
          <label className="block"><span className="mb-1 block text-fog-2">Tokens de entrada</span><input type="number" min={0} className={input} value={inTok} onChange={(e) => setInTok(Math.max(0, Number(e.target.value)))} /></label>
          <label className="block"><span className="mb-1 block text-fog-2">Tokens de salida</span><input type="number" min={0} className={input} value={outTok} onChange={(e) => setOutTok(Math.max(0, Number(e.target.value)))} /></label>
          <p className="border-t border-line pt-3"><span className="text-fog">Coste estimado</span> <span data-testid="cost" className="num ml-2 font-display text-2xl text-gold-2">{fmtUsd(cost)}</span></p>
        </div>
      </Panel>
    </div>
  );
}

function Budgets() {
  return (
    <Panel title="Presupuestos por agente">
      <p className="text-sm text-fog-2">En la Fase 4 cada agente tendrá un límite diario y mensual. Al alcanzarlo, sus tareas se detienen y te pide autorización. El coste de cada llamada a Claude se registra con sus tokens.</p>
    </Panel>
  );
}

const SECURITY: [string, boolean][] = [
  ["Solo claves públicas de Supabase en el navegador", true],
  ["Publicación siempre con aprobación humana", true],
  ["Secretos (Claude, tokens OAuth) en Edge Functions, nunca en el cliente", false],
  ["Separación de datos por usuario y cuenta con RLS (probado)", true],
  ["Registro de acciones sobre cuentas (audit log)", true],
  ["Acceso solo con sesión iniciada (Supabase Auth)", true],
  ["Límites de consumo por agente", false],
];

function Security() {
  return (
    <Panel title="Controles de seguridad">
      <ul className="space-y-2 text-sm">
        {SECURITY.map(([label, done]) => (
          <li key={label} className="flex items-center gap-3">
            {done ? <Check size={16} className="text-teal" /> : <Minus size={16} className="text-fog" />}
            <span className={done ? "text-paper" : "text-fog-2"}>{label}</span>
            {!done && <span className="text-xs text-fog">pendiente</span>}
          </li>
        ))}
      </ul>
    </Panel>
  );
}
