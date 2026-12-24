import { useEffect, useMemo, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { Plus, Users, X } from "lucide-react";
import { PageHeader } from "../components/ui/PageHeader";
import { Panel } from "../components/ui/Panel";
import { Button } from "../components/ui/Button";
import { Badge } from "../components/ui/Badge";
import { EmptyState } from "../components/ui/EmptyState";
import { Avatar } from "../components/ui/Avatar";
import { PlatformMark } from "../components/ui/PlatformMark";
import { PLATFORMS, type PlatformId } from "../lib/platforms";
import { SUGGESTED_NICHES } from "../lib/niches";
import { AccountForm, STATUS_LABEL } from "../components/AccountForm";
import { createAccount, listAccounts } from "../lib/data";
import { emptyAccountInput, type Account, type AccountInput } from "../lib/types";
import { AccountWizard } from "../components/AccountWizard";
import { Segmented } from "../components/ui/Segmented";

type PlatformFilter = PlatformId | "all";

export default function Accounts() {
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [platform, setPlatform] = useState<PlatformFilter>("all");
  const [niche, setNiche] = useState("all");
  const [creating, setCreating] = useState(Boolean((useLocation().state as { create?: boolean } | null)?.create));
  const [error, setError] = useState<string | null>(null);
  const navigate = useNavigate();

  useEffect(() => { listAccounts().then(setAccounts).catch((e: Error) => setError(e.message)); }, []);

  const niches = useMemo(() => Array.from(new Set([...SUGGESTED_NICHES, ...accounts.map((a) => a.niche)])), [accounts]);
  const visible = accounts.filter((a) => (platform === "all" || a.platform === platform) && (niche === "all" || a.niche === niche));

  return (
    <>
      <PageHeader
        title="Tus cuentas"
        lead="Cada cuenta es independiente: su nicho, idioma, estrategia, agente, memoria y cuentas de resultados."
        actions={<Button variant="gold" onClick={() => setCreating(true)}><Plus size={16} /> Crear cuenta</Button>}
      />

      <div className="mb-5 flex flex-wrap items-center gap-2">
        <FilterChip active={platform === "all"} onClick={() => setPlatform("all")}>Todas</FilterChip>
        {PLATFORMS.map((p) => (
          <FilterChip key={p.id} active={platform === p.id} onClick={() => setPlatform(p.id)}>
            <PlatformMark id={p.id} withName />
          </FilterChip>
        ))}
        <span className="mx-2 h-5 w-px bg-line" aria-hidden />
        <label className="sr-only" htmlFor="niche">Temática</label>
        <select id="niche" value={niche} onChange={(e) => setNiche(e.target.value)} className="field-glass rounded-xl px-3 py-2 text-sm text-paper">
          <option value="all">Todas las temáticas</option>
          {niches.map((n) => <option key={n} value={n}>{n}</option>)}
        </select>
      </div>

      {error && <p role="alert" className="mb-4 text-sm text-bad">No se pudieron cargar las cuentas: {error}</p>}
      <Panel>
        {visible.length === 0 ? (
          <EmptyState
            icon={Users}
            title={accounts.length ? "Ninguna cuenta con estos filtros" : "Todavía no hay cuentas"}
            body={accounts.length ? "Cambia la plataforma o la temática." : "Empieza creando entre 4 y 6 cuentas. Podrás añadir más cuando quieras."}
            action={!accounts.length && <Button variant="outline" onClick={() => setCreating(true)}><Plus size={16} /> Crear la primera</Button>}
          />
        ) : (
          <ul className="divide-y divide-line">
            {visible.map((a) => (
              <li key={a.id}>
                <Link to={`/accounts/${a.id}`} className="flex items-center gap-4 px-2 py-3 hover:bg-white/[0.05] rounded-xl">
                  <Avatar size="sm" name={a.name} niche={a.niche} platform={a.platform} />
                  <span className="min-w-0 flex-1"><span className="block truncate text-paper">{a.name}</span><span className="flex items-center gap-2 text-sm text-fog"><PlatformMark id={a.platform} />{a.handle && <span className="truncate">@{a.handle}</span>}</span></span>
                  <span className="hidden text-sm text-fog-2 sm:block">{a.niche}</span>
                  <Badge tone={a.status === "active" ? "teal" : "neutral"} dot={a.status === "active"}>{STATUS_LABEL[a.status]}</Badge>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </Panel>

      {creating && <CreateAccountDrawer onClose={() => setCreating(false)} onCreated={(a) => { setAccounts((xs) => [...xs, a]); setCreating(false); navigate(`/accounts/${a.id}`); }} />}
    </>
  );
}

function FilterChip({ active, onClick, children }: { active: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button onClick={onClick} aria-pressed={active} className={`rounded-lg border px-3 py-1.5 text-sm transition-colors ${active ? "border-teal/50 bg-white/[0.07] text-paper" : "border-line text-fog hover:text-paper"}`}>
      {children}
    </button>
  );
}

function CreateAccountDrawer({ onClose, onCreated }: { onClose: () => void; onCreated: (a: Account) => void }) {
  const [mode, setMode] = useState<"agent" | "manual">("agent");
  const [initial, setInitial] = useState<AccountInput>(emptyAccountInput());
  const [picked, setPicked] = useState<string | null>(null);
  return (
    <div className="fixed inset-0 z-50" role="dialog" aria-modal="true" aria-labelledby="create-title">
      <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={onClose} />
      <div className="absolute inset-y-0 right-0 flex w-full max-w-md flex-col border-l border-white/10 glass-strong animate-rise">
        <div className="flex items-center justify-between border-b border-white/10 px-6 py-4">
          <h2 id="create-title" className="font-display text-xl">Nueva cuenta</h2>
          <button type="button" aria-label="Cerrar" onClick={onClose} className="rounded-md p-1.5 text-fog hover:text-paper"><X size={18} /></button>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto px-6 py-5">
          <div className="mb-5"><Segmented label="Cómo crearla" value={mode} onChange={setMode} options={[{ value: "agent", label: "Con el agente" }, { value: "manual", label: "A mano" }]} /></div>
          {mode === "agent" ? (
            <AccountWizard onPick={(p) => {
              setInitial({ ...emptyAccountInput(), name: p.name, handle: p.handle, platform: p.platform, niche: p.niche, audience: p.audience, strategy: p.strategy });
              setPicked(p.name); setMode("manual");
            }} />
          ) : (
            <>
              {picked && <p className="mb-4 tile !border-gold/40 p-3 text-sm text-fog-2">Propuesta del agente: <b className="text-paper">{picked}</b>. Revisa los datos y pulsa "Guardar cuenta" para confirmar.</p>}
              <AccountForm key={picked ?? "blank"} initial={initial} submitLabel="Guardar cuenta" onCancel={onClose}
                onSubmit={async (v) => onCreated(await createAccount(v))} />
            </>
          )}
        </div>
      </div>
    </div>
  );
}
