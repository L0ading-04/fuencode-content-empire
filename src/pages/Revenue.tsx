import { useEffect, useMemo, useState } from "react";
import { Receipt, Coins, ChevronLeft, ChevronRight, Trash2 } from "lucide-react";
import { PageHeader } from "../components/ui/PageHeader";
import { Panel } from "../components/ui/Panel";
import { Stat } from "../components/ui/Stat";
import { EmptyState } from "../components/ui/EmptyState";
import { Button } from "../components/ui/Button";
import { Badge } from "../components/ui/Badge";
import { field } from "../components/AccountForm";
import { addCost, addRevenue, deleteCost, deleteRevenue, listAccounts, listCosts, listPublications, listRevenues } from "../lib/data";
import { currentMonth, monthOf, summarize } from "../lib/money";
import { fmtUsd } from "../lib/format";
import type { Account, Cost, CostCategory, Publication, Revenue as RevenueRow } from "../lib/types";

const CATEGORY: Record<CostCategory, string> = { ai: "IA (agentes)", voice: "Voz", video: "Vídeo", infrastructure: "Infraestructura", tool: "Herramienta", other: "Otro" };
const MANUAL_CATEGORIES = (Object.keys(CATEGORY) as CostCategory[]).filter((c) => c !== "ai") as Exclude<CostCategory, "ai">[];
const today = () => new Date().toISOString().slice(0, 10);
const shiftMonth = (m: string, d: number) => { const [y, mo] = m.split("-").map(Number); const x = new Date(y, mo - 1 + d, 1); return currentMonth(x); };
const monthLabel = (m: string) => { const [y, mo] = m.split("-").map(Number); const s = new Date(y, mo - 1, 1).toLocaleDateString("es-ES", { month: "long", year: "numeric" }); return s.charAt(0).toUpperCase() + s.slice(1); };

export default function Revenue() {
  const [month, setMonth] = useState(() => currentMonth());
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [costs, setCosts] = useState<Cost[]>([]);
  const [revenues, setRevenues] = useState<RevenueRow[]>([]);
  const [pubs, setPubs] = useState<Publication[]>([]);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    Promise.all([listAccounts(), listCosts(), listRevenues(), listPublications()])
      .then(([a, c, r, p]) => { setAccounts(a); setCosts(c); setRevenues(r); setPubs(p); })
      .catch((e) => setError(e instanceof Error ? e.message : "No se pudieron cargar los datos"));
  }, []);

  const s = useMemo(() => summarize(month, revenues, costs, pubs), [month, revenues, costs, pubs]);
  const name = (id: string | null) => (id ? accounts.find((a) => a.id === id)?.name ?? "Cuenta eliminada" : "General (sin cuenta)");
  const hasMoney = s.revenue > 0 || s.cost > 0;
  const monthCosts = costs.filter((c) => monthOf(c.occurredOn) === month);
  const monthRevenues = revenues.filter((r) => monthOf(r.occurredOn) === month);

  async function remove(fn: () => Promise<void>) {
    setError(null);
    try { await fn(); } catch (e) { setError(e instanceof Error ? e.message : "No se pudo borrar"); }
  }

  return (
    <>
      <PageHeader n="07 · Revenue & Costs" title="Ingresos y costes" lead="Rentabilidad real por cuenta: lo que entra, lo que cuesta cada vídeo y lo que queda." actions={
        <div className="flex items-center gap-1">
          <Button variant="ghost" aria-label="Mes anterior" onClick={() => setMonth((m) => shiftMonth(m, -1))}><ChevronLeft size={18} /></Button>
          <span className="min-w-36 text-center" aria-live="polite">{monthLabel(month)}</span>
          <Button variant="ghost" aria-label="Mes siguiente" onClick={() => setMonth((m) => shiftMonth(m, 1))}><ChevronRight size={18} /></Button>
        </div>
      } />

      {error && <p role="alert" className="mb-4 text-bad">{error}</p>}

      <Panel className="mb-6">
        <div className="grid grid-cols-2 gap-6 sm:grid-cols-3">
          <Stat label="Ingresos (mes)" value={hasMoney ? fmtUsd(s.revenue) : null} accent="gold" />
          <Stat label="Gastos (mes)" value={hasMoney ? fmtUsd(s.cost) : null} />
          <Stat label="Beneficio neto" value={hasMoney ? fmtUsd(s.net) : null} accent="gold" />
          <Stat label="Vídeos publicados" value={String(s.published)} hint="Solo confirmados por la API" />
          <Stat label="Coste por vídeo" value={s.costPerVideo === null ? null : fmtUsd(s.costPerVideo)} />
          <Stat label="Margen" value={s.margin === null ? null : `${s.margin}%`} accent="teal" hint={s.margin === null ? "Sin ingresos este mes" : undefined} />
        </div>
      </Panel>

      <Panel title="Por cuenta" className="mb-6">
        {s.byAccount.length === 0 ? (
          <EmptyState compact icon={Coins} title="Sin movimientos este mes" body="Añade un ingreso o un gasto abajo. El coste de los agentes se apunta solo." />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="text-left text-fog"><tr><th className="py-2 font-normal">Cuenta</th><th className="py-2 text-right font-normal">Ingresos</th><th className="py-2 text-right font-normal">Gastos</th><th className="py-2 text-right font-normal">Neto</th><th className="py-2 text-right font-normal">Coste/vídeo</th></tr></thead>
              <tbody className="divide-y divide-line">
                {s.byAccount.map((a) => (
                  <tr key={a.accountId ?? "general"}>
                    <td className="py-2">{name(a.accountId)}</td>
                    <td className="num py-2 text-right">{fmtUsd(a.revenue)}</td>
                    <td className="num py-2 text-right">{fmtUsd(a.cost)}</td>
                    <td className={`num py-2 text-right ${a.net < 0 ? "text-bad" : "text-gold-2"}`}>{fmtUsd(a.net)}</td>
                    <td className="num py-2 text-right text-fog">{a.costPerVideo === null ? "—" : fmtUsd(a.costPerVideo)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Panel>

      <div className="grid gap-6 lg:grid-cols-2">
        <Panel title="Ingresos">
          <RevenueForm accounts={accounts} onAdded={(r) => { setRevenues((xs) => [r, ...xs]); setMonth(monthOf(r.occurredOn)); }} />
          {monthRevenues.length === 0 ? <EmptyState compact icon={Coins} title="Sin ingresos este mes" body="Programas de creadores, patrocinios o afiliación, por cuenta." /> : (
            <ul className="mt-4 divide-y divide-line text-sm">
              {monthRevenues.map((r) => (
                <li key={r.id} className="flex items-center gap-3 py-2">
                  <span className="min-w-0 flex-1"><span className="block truncate">{r.source}</span><span className="block text-xs text-fog">{name(r.accountId)} · {r.occurredOn}</span></span>
                  <span className="num text-gold-2">{fmtUsd(r.amountUsd)}</span>
                  <Button variant="ghost" aria-label={`Borrar ingreso ${r.source}`} onClick={() => remove(async () => { await deleteRevenue(r); setRevenues((xs) => xs.filter((x) => x.id !== r.id)); })}><Trash2 size={16} /></Button>
                </li>
              ))}
            </ul>
          )}
        </Panel>

        <Panel title="Gastos">
          <CostForm accounts={accounts} onAdded={(c) => { setCosts((xs) => [c, ...xs]); setMonth(monthOf(c.occurredOn)); }} />
          {monthCosts.length === 0 ? <EmptyState compact icon={Receipt} title="Sin gastos este mes" body="Claude se apunta solo por cada mensaje del agente. Añade aquí Supabase, n8n, voz o vídeo." /> : (
            <ul className="mt-4 divide-y divide-line text-sm">
              {monthCosts.map((c) => (
                <li key={c.id} className="flex items-center gap-3 py-2">
                  <span className="min-w-0 flex-1"><span className="block truncate">{c.description}</span><span className="block text-xs text-fog">{name(c.accountId)} · {c.occurredOn}</span></span>
                  <Badge tone={c.agentTaskId ? "teal" : "neutral"}>{c.agentTaskId ? "Automático" : CATEGORY[c.category]}</Badge>
                  <span className="num">{fmtUsd(c.amountUsd)}</span>
                  {!c.agentTaskId && <Button variant="ghost" aria-label={`Borrar gasto ${c.description}`} onClick={() => remove(async () => { await deleteCost(c); setCosts((xs) => xs.filter((x) => x.id !== c.id)); })}><Trash2 size={16} /></Button>}
                </li>
              ))}
            </ul>
          )}
        </Panel>
      </div>
    </>
  );
}

function useForm() {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const run = async (fn: () => Promise<void>) => {
    setBusy(true); setError(null);
    try { await fn(); } catch (e) { setError(e instanceof Error ? e.message : "No se pudo guardar"); } finally { setBusy(false); }
  };
  return { busy, error, run };
}

function RevenueForm({ accounts, onAdded }: { accounts: Account[]; onAdded: (r: RevenueRow) => void }) {
  const [v, setV] = useState({ accountId: "", source: "", amount: "", date: today() });
  const f = useForm();
  const accountId = v.accountId || accounts[0]?.id || "";
  if (accounts.length === 0) return <p className="text-sm text-fog">Crea una cuenta para registrar ingresos.</p>;
  return (
    <form className="grid gap-2 text-sm sm:grid-cols-2" onSubmit={(e) => { e.preventDefault(); f.run(async () => {
      onAdded(await addRevenue({ accountId, source: v.source, amountUsd: Number(v.amount), occurredOn: v.date }));
      setV({ ...v, source: "", amount: "" });
    }); }}>
      <label><span className="sr-only">Cuenta del ingreso</span><select aria-label="Cuenta del ingreso" className={field} value={accountId} onChange={(e) => setV({ ...v, accountId: e.target.value })}>{accounts.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}</select></label>
      <input aria-label="Origen del ingreso" className={field} placeholder="Origen (p. ej. TikTok Creator Rewards)" value={v.source} onChange={(e) => setV({ ...v, source: e.target.value })} />
      <input aria-label="Importe del ingreso en dólares" className={field} type="number" min="0" step="0.01" placeholder="Importe ($)" value={v.amount} onChange={(e) => setV({ ...v, amount: e.target.value })} />
      <input aria-label="Fecha del ingreso" className={field} type="date" value={v.date} onChange={(e) => setV({ ...v, date: e.target.value })} />
      <div className="flex items-center gap-3 sm:col-span-2">
        <Button type="submit" variant="gold" disabled={f.busy || !v.source.trim() || !v.amount}>Añadir ingreso</Button>
        {f.error && <span role="alert" className="text-bad">{f.error}</span>}
      </div>
    </form>
  );
}

function CostForm({ accounts, onAdded }: { accounts: Account[]; onAdded: (c: Cost) => void }) {
  const [v, setV] = useState<{ accountId: string; category: Exclude<CostCategory, "ai">; description: string; amount: string; date: string }>({ accountId: "", category: "tool", description: "", amount: "", date: today() });
  const f = useForm();
  return (
    <form className="grid gap-2 text-sm sm:grid-cols-2" onSubmit={(e) => { e.preventDefault(); f.run(async () => {
      onAdded(await addCost({ accountId: v.accountId || null, category: v.category, description: v.description, amountUsd: Number(v.amount), occurredOn: v.date }));
      setV({ ...v, description: "", amount: "" });
    }); }}>
      <select aria-label="Cuenta del gasto" className={field} value={v.accountId} onChange={(e) => setV({ ...v, accountId: e.target.value })}>
        <option value="">General (todas)</option>
        {accounts.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
      </select>
      <select aria-label="Tipo de gasto" className={field} value={v.category} onChange={(e) => setV({ ...v, category: e.target.value as Exclude<CostCategory, "ai"> })}>
        {MANUAL_CATEGORIES.map((c) => <option key={c} value={c}>{CATEGORY[c]}</option>)}
      </select>
      <input aria-label="Descripción del gasto" className={field} placeholder="Descripción (p. ej. n8n Starter)" value={v.description} onChange={(e) => setV({ ...v, description: e.target.value })} />
      <input aria-label="Importe del gasto en dólares" className={field} type="number" min="0" step="0.01" placeholder="Importe ($)" value={v.amount} onChange={(e) => setV({ ...v, amount: e.target.value })} />
      <input aria-label="Fecha del gasto" className={field} type="date" value={v.date} onChange={(e) => setV({ ...v, date: e.target.value })} />
      <div className="flex items-center gap-3">
        <Button type="submit" variant="gold" disabled={f.busy || !v.description.trim() || !v.amount}>Añadir gasto</Button>
        {f.error && <span role="alert" className="text-bad">{f.error}</span>}
      </div>
    </form>
  );
}
