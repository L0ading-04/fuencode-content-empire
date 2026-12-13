import { useEffect, useMemo, useState } from "react";
import { BarChart3, Trash2 } from "lucide-react";
import { PageHeader } from "../components/ui/PageHeader";
import { Panel } from "../components/ui/Panel";
import { Stat } from "../components/ui/Stat";
import { EmptyState } from "../components/ui/EmptyState";
import { Button } from "../components/ui/Button";
import { Badge } from "../components/ui/Badge";
import { PlatformMark } from "../components/ui/PlatformMark";
import { field } from "../components/AccountForm";
import { addMetric, deleteMetric, listAccounts, listMetrics, listVideoStats } from "../lib/data";
import { TopVideos } from "../components/VideoBoard";
import { Segmented } from "../components/ui/Segmented";
import { latestMetrics, rankVideos, type RankedVideo } from "../lib/money";
import type { Account, MetricSnapshot } from "../lib/types";

const KEYS = [
  { k: "followers", label: "Seguidores" },
  { k: "views", label: "Visualizaciones" },
  { k: "likes", label: "Me gusta" },
  { k: "comments", label: "Comentarios" },
  { k: "shares", label: "Compartidos" },
] as const;
type Key = (typeof KEYS)[number]["k"];

const fmtN = (n: number | null) => (n === null ? "—" : n.toLocaleString("es-ES"));
const today = () => new Date().toISOString().slice(0, 10);

export default function Analytics() {
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [rows, setRows] = useState<MetricSnapshot[]>([]);
  const [selected, setSelected] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [videos, setVideos] = useState<RankedVideo[]>([]);
  const [period, setPeriod] = useState<"30" | "90" | "all">("30");

  useEffect(() => {
    listVideoStats().then((v) => setVideos(rankVideos(v))).catch(() => undefined);
    Promise.all([listAccounts(), listMetrics()])
      .then(([a, m]) => { setAccounts(a); setRows(m); })
      .catch((e) => setError(e instanceof Error ? e.message : "No se pudieron cargar las métricas"));
  }, []);

  const latest = useMemo(() => latestMetrics(rows), [rows]);
  const sum = (k: Key) => { const vals = [...latest.values()].map((m) => m[k]).filter((x): x is number => x !== null); return vals.length ? vals.reduce((a, b) => a + b, 0) : null; };
  const accountId = selected || accounts[0]?.id || "";
  const since = period === "all" ? "" : new Date(Date.now() - Number(period) * 86_400_000).toISOString();
  const ranked = rankVideos(videos.filter((v) => (v.publication.publishedAt ?? "") >= since));
  const history = rows.filter((r) => r.accountId === accountId).sort((a, b) => b.capturedOn.localeCompare(a.capturedOn));

  return (
    <>
      <PageHeader n="06 · Analytics" title="Rendimiento" lead="Cifras reales de tus cuentas. Hasta conectar las redes (Fase 6), las apuntas tú copiándolas de cada app; se marcan como manuales." />
      {error && <p role="alert" className="mb-4 text-bad">{error}</p>}

      <Panel className="mb-6">
        <div className="grid grid-cols-2 gap-6 sm:grid-cols-5">
          {KEYS.map(({ k, label }) => { const v = sum(k); return <Stat key={k} label={`${label} (total)`} value={v === null ? null : fmtN(v)} />; })}
        </div>
        <p className="mt-4 border-t border-line pt-3 text-xs text-fog">Suma de la última foto de cada cuenta.</p>
      </Panel>

      <div className="mb-3 flex justify-end">
        <Segmented label="Periodo del ranking" value={period} onChange={setPeriod} options={[{ value: "30", label: "30 días" }, { value: "90", label: "90 días" }, { value: "all", label: "Todo" }]} />
      </div>
      <div className="mb-6"><TopVideos videos={ranked} accounts={accounts} limit={15} title="Ranking de vídeos" /></div>

      <Panel title="Comparativa por cuenta" className="mb-6">
        {accounts.length === 0 ? <EmptyState compact icon={BarChart3} title="Sin cuentas" body="Crea una cuenta para registrar sus cifras." /> : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="text-left text-fog"><tr><th className="py-2 font-normal">Cuenta</th>{KEYS.map((x) => <th key={x.k} className="py-2 text-right font-normal">{x.label}</th>)}<th className="py-2 text-right font-normal">Fecha</th></tr></thead>
              <tbody className="divide-y divide-line">
                {accounts.map((a) => { const m = latest.get(a.id); return (
                  <tr key={a.id}>
                    <td className="py-2"><span className="inline-flex items-center gap-2"><PlatformMark id={a.platform} />{a.name}</span></td>
                    {KEYS.map((x) => <td key={x.k} className="num py-2 text-right">{fmtN(m ? m[x.k] : null)}</td>)}
                    <td className="py-2 text-right text-fog">{m ? <>{m.capturedOn} {m.source === "manual" && <Badge>manual</Badge>}</> : "—"}</td>
                  </tr>
                ); })}
              </tbody>
            </table>
          </div>
        )}
      </Panel>

      {accounts.length > 0 && (
        <div className="grid gap-6 lg:grid-cols-2">
          <Panel title="Apuntar cifras de hoy">
            <MetricForm accounts={accounts} accountId={accountId} onAccount={setSelected} onAdded={(m) => setRows((xs) => [...xs, m])} />
          </Panel>
          <Panel title="Historial de la cuenta">
            {history.length === 0 ? <EmptyState compact icon={BarChart3} title="Sin historial" body="Cada vez que apuntes cifras se guarda una foto con su fecha." /> : (
              <ul className="divide-y divide-line text-sm">
                {history.map((h) => (
                  <li key={h.id} className="flex items-center gap-3 py-2">
                    <span className="w-24 text-fog">{h.capturedOn}</span>
                    <span className="num flex-1">{fmtN(h.followers)} seguidores · {fmtN(h.views)} vistas</span>
                    {h.source === "manual" && <Button variant="ghost" aria-label={`Borrar cifras del ${h.capturedOn}`} onClick={async () => {
                      try { await deleteMetric(h); setRows((xs) => xs.filter((x) => x.id !== h.id)); } catch (e) { setError(e instanceof Error ? e.message : "No se pudo borrar"); }
                    }}><Trash2 size={16} /></Button>}
                  </li>
                ))}
              </ul>
            )}
          </Panel>
        </div>
      )}
    </>
  );
}

function MetricForm({ accounts, accountId, onAccount, onAdded }: { accounts: Account[]; accountId: string; onAccount: (id: string) => void; onAdded: (m: MetricSnapshot) => void }) {
  const [date, setDate] = useState(today());
  const [vals, setVals] = useState<Record<Key, string>>({ followers: "", views: "", likes: "", comments: "", shares: "" });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const parse = (s: string) => (s.trim() === "" ? null : Number(s));

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true); setError(null);
    try {
      onAdded(await addMetric({ accountId, capturedOn: date, followers: parse(vals.followers), views: parse(vals.views), likes: parse(vals.likes), comments: parse(vals.comments), shares: parse(vals.shares) }));
      setVals({ followers: "", views: "", likes: "", comments: "", shares: "" });
    } catch (err) { setError(err instanceof Error ? err.message : "No se pudo guardar"); } finally { setBusy(false); }
  }

  return (
    <form onSubmit={submit} className="grid gap-2 text-sm sm:grid-cols-2">
      <select aria-label="Cuenta de las métricas" className={field} value={accountId} onChange={(e) => onAccount(e.target.value)}>
        {accounts.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
      </select>
      <input aria-label="Fecha de las métricas" type="date" className={field} value={date} onChange={(e) => setDate(e.target.value)} />
      {KEYS.map(({ k, label }) => (
        <input key={k} aria-label={label} type="number" min="0" step="1" className={field} placeholder={label} value={vals[k]} onChange={(e) => setVals({ ...vals, [k]: e.target.value })} />
      ))}
      <div className="flex items-center gap-3 sm:col-span-2">
        <Button type="submit" variant="gold" disabled={busy}>Guardar cifras</Button>
        {error && <span role="alert" className="text-bad">{error}</span>}
      </div>
    </form>
  );
}
