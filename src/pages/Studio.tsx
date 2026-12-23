import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { Lightbulb, ShieldCheck, CheckCircle2, Library, Plus, X, Users, Film } from "lucide-react";
import { PageHeader } from "../components/ui/PageHeader";
import { Panel } from "../components/ui/Panel";
import { Segmented } from "../components/ui/Segmented";
import { EmptyState } from "../components/ui/EmptyState";
import { Button } from "../components/ui/Button";
import { Badge } from "../components/ui/Badge";
import { PlatformMark } from "../components/ui/PlatformMark";
import { field } from "../components/AccountForm";
import { ContentEditor, CONTENT_STATUS } from "../components/ContentEditor";
import { AGENT_ROLES, PIPELINE_STEPS } from "../lib/agents";
import { createContent, listAccounts, listContent, listPublications } from "../lib/data";
import type { Account, ContentItem, Publication } from "../lib/types";

const TABS = [
  { value: "work", label: "En curso", icon: Lightbulb, empty: "Crea una idea para empezar. Cuando actives el agente, también podrá proponerlas él." },
  { value: "review", label: "Revisión", icon: ShieldCheck, empty: "Aquí aparecen las piezas que envíes a revisión. Nada se programa sin tu visto bueno." },
  { value: "approved", label: "Aprobadas", icon: CheckCircle2, empty: "Las piezas que apruebes aparecerán aquí para programarlas." },
  { value: "library", label: "Biblioteca", icon: Library, empty: "Todo el contenido de tus cuentas, en cualquier estado." },
] as const;
type Tab = (typeof TABS)[number]["value"];

const inTab = (c: ContentItem, tab: Tab) =>
  tab === "work" ? c.status === "in_progress" || c.status === "rejected"
  : tab === "review" ? c.status === "in_review"
  : tab === "approved" ? c.status === "approved"
  : true;

export default function Studio() {
  const [tab, setTab] = useState<Tab>("work");
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [items, setItems] = useState<ContentItem[]>([]);
  const [pubs, setPubs] = useState<Publication[]>([]);
  const [accountFilter, setAccountFilter] = useState("all");
  const [openId, setOpenId] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);

  useEffect(() => {
    Promise.all([listAccounts(), listContent(), listPublications()])
      .then(([a, c, p]) => { setAccounts(a); setItems(c); setPubs(p); })
      .catch((e) => setLoadError(e instanceof Error ? e.message : "No se pudo cargar el contenido"));
  }, []);

  const byAccount = useMemo(() => new Map(accounts.map((a) => [a.id, a])), [accounts]);
  const scoped = items.filter((c) => accountFilter === "all" || c.accountId === accountFilter);
  const visible = scoped.filter((c) => inTab(c, tab));
  const active = scoped.filter((c) => c.status !== "archived");
  const perStage = PIPELINE_STEPS.map((_, i) => active.filter((c) => c.stage === i + 1 && c.status !== "approved").length);
  const roleOf = (step: number) => AGENT_ROLES.find((r) => r.steps.includes(step))!;
  const current = TABS.find((t) => t.value === tab)!;
  const open = items.find((c) => c.id === openId);
  const upsert = (c: ContentItem) => setItems((xs) => xs.some((x) => x.id === c.id) ? xs.map((x) => (x.id === c.id ? c : x)) : [c, ...xs]);

  return (
    <>
      <PageHeader n="04 · Content Studio" title="Estudio de contenido" lead="De la idea a la publicación en 12 pasos, con revisión humana antes de programar nada." />

      <Panel title="Pipeline de producción" meta={`${active.filter((c) => c.status !== "approved").length} piezas en curso`} className="mb-6">
        <ol className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-6">
          {PIPELINE_STEPS.map((s, i) => (
            <li key={s} className="tile p-3">
              <p className="font-mono text-xs text-gold">{String(i + 1).padStart(2, "0")}</p>
              <p className="mt-1 text-sm leading-snug text-paper">{s}</p>
              <p className="mt-2 text-xs text-fog">{roleOf(i + 1).name} · <span className="num" data-testid={`stage-${i + 1}`}>{perStage[i]}</span></p>
            </li>
          ))}
        </ol>
      </Panel>

      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div className="overflow-x-auto"><Segmented label="Secciones del estudio" value={tab} onChange={setTab} options={TABS.map(({ value, label }) => ({ value, label }))} /></div>
        <div className="flex items-center gap-2">
          <label className="sr-only" htmlFor="studio-account">Cuenta</label>
          <select id="studio-account" className={`${field} w-auto`} value={accountFilter} onChange={(e) => setAccountFilter(e.target.value)}>
            <option value="all">Todas las cuentas</option>
            {accounts.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
          </select>
          <Button variant="gold" disabled={accounts.length === 0} onClick={() => setCreating(true)}><Plus size={16} />Nueva idea</Button>
        </div>
      </div>

      {loadError && <p role="alert" className="mb-4 text-bad">{loadError}</p>}

      <Panel>
        {accounts.length === 0 ? (
          <EmptyState icon={Users} title="Primero crea una cuenta" body="Cada pieza de contenido pertenece a una cuenta." action={<Link to="/accounts" className="text-gold hover:underline">Ir a Mis cuentas</Link>} />
        ) : visible.length === 0 ? (
          <EmptyState icon={current.icon} title={`${current.label}: vacío`} body={current.empty} />
        ) : (
          <ul className="divide-y divide-line">
            {visible.map((c) => {
              const acc = byAccount.get(c.accountId);
              const st = CONTENT_STATUS[c.status];
              const when = pubs.find((p) => p.contentItemId === c.id && p.scheduledAt);
              return (
                <li key={c.id}>
                  <button type="button" onClick={() => setOpenId(c.id)} className="flex w-full items-center gap-3 px-1 py-3 text-left hover:bg-white/[0.04]">
                    {acc && <PlatformMark id={acc.platform} />}
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-paper">{c.title}</span>
                      <span className="block truncate text-xs text-fog">{acc?.name} · {String(c.stage).padStart(2, "0")} {PIPELINE_STEPS[c.stage - 1]}{when?.scheduledAt ? ` · programada ${new Date(when.scheduledAt).toLocaleDateString("es-ES")}` : ""}</span>
                    </span>
                    {c.video && <Film size={16} className="shrink-0 text-gold" aria-label="Con vídeo" />}
                    <Badge tone={st.tone}>{st.label}</Badge>
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </Panel>

      {creating && (
        <NewIdeaDrawer accounts={accounts} defaultAccount={accountFilter === "all" ? accounts[0]?.id ?? "" : accountFilter}
          onClose={() => setCreating(false)}
          onCreated={(c) => { upsert(c); setCreating(false); setTab("work"); setOpenId(c.id); }} />
      )}
      {open && (
        <ContentEditor item={open} account={byAccount.get(open.accountId)} publications={pubs}
          onClose={() => setOpenId(null)} onChange={upsert} onPublications={setPubs}
          onArchived={(id) => { setItems((xs) => xs.filter((x) => x.id !== id)); setOpenId(null); }} />
      )}
    </>
  );
}

function NewIdeaDrawer({ accounts, defaultAccount, onClose, onCreated }: { accounts: Account[]; defaultAccount: string; onClose: () => void; onCreated: (c: ContentItem) => void }) {
  const [accountId, setAccountId] = useState(defaultAccount);
  const [title, setTitle] = useState("");
  const [idea, setIdea] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true); setError(null);
    try { onCreated(await createContent(accountId, title, idea)); }
    catch (err) { setError(err instanceof Error ? err.message : "No se pudo guardar"); setBusy(false); }
  }

  return (
    <div className="fixed inset-0 z-50" role="dialog" aria-modal="true" aria-labelledby="idea-title">
      <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={onClose} />
      <form onSubmit={submit} className="absolute inset-y-0 right-0 flex w-full max-w-md flex-col border-l border-white/10 glass-strong animate-rise">
        <div className="flex items-center justify-between border-b border-white/10 px-6 py-4">
          <h2 id="idea-title" className="font-display text-xl">Nueva idea</h2>
          <button type="button" aria-label="Cerrar" onClick={onClose} className="rounded-md p-1.5 text-fog hover:text-paper"><X size={18} /></button>
        </div>
        <div className="min-h-0 flex-1 space-y-4 overflow-y-auto px-6 py-5 text-sm">
          <label className="block"><span className="mb-1.5 block text-fog-2">Cuenta</span>
            <select className={field} value={accountId} onChange={(e) => setAccountId(e.target.value)}>
              {accounts.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
            </select></label>
          <label className="block"><span className="mb-1.5 block text-fog-2">Título</span>
            <input className={field} value={title} maxLength={140} onChange={(e) => setTitle(e.target.value)} placeholder="p. ej. El faro que nadie se atreve a visitar" /></label>
          <label className="block"><span className="mb-1.5 block text-fog-2">Idea</span>
            <textarea className={`${field} min-h-28`} value={idea} onChange={(e) => setIdea(e.target.value)} placeholder="De qué va y por qué engancha. Siempre contenido original." /></label>
          {error && <p role="alert" className="text-bad">{error}</p>}
        </div>
        <div className="flex justify-end gap-2 border-t border-white/10 px-6 py-3">
          <Button type="button" variant="ghost" onClick={onClose}>Cancelar</Button>
          <Button type="submit" variant="gold" disabled={busy || !title.trim() || !accountId}>Guardar idea</Button>
        </div>
      </form>
    </div>
  );
}
