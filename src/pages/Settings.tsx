import { useEffect, useState } from "react";
import { listAccounts, listAgents, updateAgent } from "../lib/data";
import type { Account, Agent } from "../lib/types";
import { Button } from "../components/ui/Button";
import { Check, Minus } from "lucide-react";
import { Automation } from "../components/Automation";
import { PageHeader } from "../components/ui/PageHeader";
import { Panel } from "../components/ui/Panel";
import { Segmented } from "../components/ui/Segmented";
import { Badge } from "../components/ui/Badge";
import { PlatformMark } from "../components/ui/PlatformMark";
import { PLATFORMS } from "../lib/platforms";
import { MODELS, estimateCost } from "../lib/models";
import { supabaseConfigured } from "../lib/supabase";
import { fmtUsd } from "../lib/format";
import { THEMES, getTheme, setTheme, type ThemeId } from "../lib/theme";

type Tab = "connections" | "automation" | "models" | "budgets" | "security" | "users" | "look";

export default function Settings() {
  const [tab, setTab] = useState<Tab>("connections");
  return (
    <>
      <PageHeader n="08 · Settings" title="Configuración" lead="Conexiones, modelos de IA, presupuestos y seguridad." />
      <div className="mb-5 overflow-x-auto">
        <Segmented label="Secciones de configuración" value={tab} onChange={setTab} options={[
          { value: "connections", label: "Conexiones y APIs" },
          { value: "automation", label: "Automatización" },
          { value: "models", label: "Modelos de IA" },
          { value: "budgets", label: "Presupuestos y agentes" },
          { value: "security", label: "Seguridad" },
          { value: "users", label: "Usuarios" },
          { value: "look", label: "Apariencia" },
        ]} />
      </div>
      {tab === "look" && <Appearance />}
      {tab === "connections" && <Connections />}
      {tab === "automation" && <Automation />}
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
  const input = "w-full field-glass rounded-xl px-3 py-2 text-paper num";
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
  const [agents, setAgents] = useState<Agent[]>([]);
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    if (!supabaseConfigured) return;
    Promise.all([listAgents(), listAccounts()]).then(([a, c]) => { setAgents(a); setAccounts(c); }).catch((e: Error) => setError(e.message));
  }, []);

  return (
    <Panel title="Presupuestos y modelo por agente">
      <p className="mb-4 text-sm text-fog-2">Cuando un agente alcanza su límite diario o mensual deja de responder hasta que lo subas. Cada respuesta registra sus tokens y su coste.</p>
      {error && <p role="alert" className="mb-3 text-sm text-bad">{error}</p>}
      {agents.length === 0 ? <p className="text-sm text-fog">Aún no hay agentes. Se crean al abrir la pestaña Agente de una cuenta.</p> : (
        <ul className="divide-y divide-line">
          {agents.map((a) => <BudgetRow key={a.id} agent={a} account={accounts.find((c) => c.id === a.accountId)} onSaved={(n) => setAgents((xs) => xs.map((x) => (x.id === n.id ? n : x)))} />)}
        </ul>
      )}
    </Panel>
  );
}

function BudgetRow({ agent, account, onSaved }: { agent: Agent; account?: Account; onSaved: (a: Agent) => void }) {
  const [v, setV] = useState({ model: agent.model, daily: agent.budgetDailyUsd, monthly: agent.budgetMonthlyUsd, active: agent.active });
  const [state, setState] = useState<"idle" | "saving" | "saved" | string>("idle");
  const dirty = v.model !== agent.model || v.daily !== agent.budgetDailyUsd || v.monthly !== agent.budgetMonthlyUsd || v.active !== agent.active;
  const valid = v.daily >= 0 && v.monthly >= 0 && v.daily <= v.monthly;
  const input = "field-glass rounded-xl px-2.5 py-1.5 text-sm text-paper num";
  async function save() {
    setState("saving");
    try { onSaved(await updateAgent(agent.id, { model: v.model, budgetDailyUsd: v.daily, budgetMonthlyUsd: v.monthly, active: v.active })); setState("saved"); }
    catch (e) { setState((e as Error).message); }
  }
  return (
    <li className="flex flex-wrap items-end gap-3 py-4">
      <div className="min-w-48 flex-1"><p className="text-paper">{agent.name}</p><p className="text-xs text-fog">{account?.name ?? "Sin cuenta"}</p></div>
      <label className="text-xs text-fog">Modelo<select aria-label={`Modelo de ${agent.name}`} className={`${input} mt-1 block`} value={v.model} onChange={(e) => setV({ ...v, model: e.target.value })}>{MODELS.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}</select></label>
      <label className="text-xs text-fog">Límite diario ($)<input aria-label={`Límite diario de ${agent.name}`} type="number" min={0} step="0.5" className={`${input} mt-1 block w-24`} value={v.daily} onChange={(e) => setV({ ...v, daily: Number(e.target.value) })} /></label>
      <label className="text-xs text-fog">Límite mensual ($)<input aria-label={`Límite mensual de ${agent.name}`} type="number" min={0} step="1" className={`${input} mt-1 block w-24`} value={v.monthly} onChange={(e) => setV({ ...v, monthly: Number(e.target.value) })} /></label>
      <label className="flex items-center gap-2 pb-2 text-sm text-fog-2"><input type="checkbox" checked={v.active} onChange={(e) => setV({ ...v, active: e.target.checked })} /> Activo</label>
      <Button variant="gold" disabled={!dirty || !valid || state === "saving"} onClick={save}>{state === "saving" ? "Guardando…" : "Guardar"}</Button>
      {!valid && <p className="w-full text-xs text-warn">El límite diario no puede superar al mensual.</p>}
      {state === "saved" && !dirty && <p className="w-full text-xs text-teal">Guardado.</p>}
      {!["idle", "saving", "saved"].includes(state) && <p role="alert" className="w-full text-xs text-bad">{state}</p>}
    </li>
  );
}

const SECURITY: [string, boolean][] = [
  ["Solo claves públicas de Supabase en el navegador", true],
  ["Publicación siempre con aprobación humana", true],
  ["Clave de Claude solo en Edge Functions, nunca en el cliente", true],
  ["Separación de datos por usuario y cuenta con RLS (probado)", true],
  ["Registro de acciones sobre cuentas (audit log)", true],
  ["Acceso solo con sesión iniciada (Supabase Auth)", true],
  ["Límites de consumo diarios y mensuales por agente", true],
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

function Appearance() {
  const [theme, set] = useState<ThemeId>(getTheme());
  return (
    <Panel title="Color de la app">
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {THEMES.map((t) => (
          <button key={t.id} onClick={() => { setTheme(t.id); set(t.id); }} aria-pressed={theme === t.id}
            className={`tile flex items-center gap-3 p-4 text-left transition hover:bg-white/[0.06] ${theme === t.id ? "ring-2 ring-gold" : ""}`}>
            <span className="flex -space-x-1.5" aria-hidden>
              {t.colors.map((c) => <span key={c} className="h-6 w-6 rounded-full border-2 border-coal" style={{ background: c }} />)}
            </span>
            <span className="flex-1 text-sm text-paper">{t.name}</span>
            {theme === t.id && <Check size={16} className="text-gold" aria-hidden />}
          </button>
        ))}
      </div>
      <p className="mt-4 text-sm text-fog-2">El color se guarda en este navegador.</p>
    </Panel>
  );
}
