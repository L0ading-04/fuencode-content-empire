import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { Plus, Users, X } from "lucide-react";
import { PageHeader } from "../components/ui/PageHeader";
import { Panel } from "../components/ui/Panel";
import { Button } from "../components/ui/Button";
import { Badge } from "../components/ui/Badge";
import { EmptyState } from "../components/ui/EmptyState";
import { PlatformMark } from "../components/ui/PlatformMark";
import { PLATFORMS, type PlatformId } from "../lib/platforms";
import { LANGUAGES, SUGGESTED_NICHES } from "../lib/niches";
import { listAccounts } from "../lib/data";
import { supabaseConfigured } from "../lib/supabase";
import type { Account } from "../lib/types";

type PlatformFilter = PlatformId | "all";

export default function Accounts() {
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [platform, setPlatform] = useState<PlatformFilter>("all");
  const [niche, setNiche] = useState("all");
  const [creating, setCreating] = useState(false);

  useEffect(() => { listAccounts().then(setAccounts); }, []);

  const niches = useMemo(() => Array.from(new Set([...SUGGESTED_NICHES, ...accounts.map((a) => a.niche)])), [accounts]);
  const visible = accounts.filter((a) => (platform === "all" || a.platform === platform) && (niche === "all" || a.niche === niche));

  return (
    <>
      <PageHeader
        n="02 · My Accounts"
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
        <select id="niche" value={niche} onChange={(e) => setNiche(e.target.value)} className="rounded-lg border border-line bg-coal-2 px-3 py-2 text-sm text-paper">
          <option value="all">Todas las temáticas</option>
          {niches.map((n) => <option key={n} value={n}>{n}</option>)}
        </select>
      </div>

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
                <Link to={`/accounts/${a.id}`} className="flex items-center gap-4 px-2 py-3 hover:bg-graphite-2">
                  <PlatformMark id={a.platform} />
                  <span className="flex-1"><span className="text-paper">{a.name}</span> <span className="text-sm text-fog">@{a.handle}</span></span>
                  <span className="text-sm text-fog-2">{a.niche}</span>
                  <Badge tone={a.status === "active" ? "teal" : "neutral"} dot={a.status === "active"}>{a.status}</Badge>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </Panel>

      {creating && <CreateAccountDrawer onClose={() => setCreating(false)} />}
    </>
  );
}

function FilterChip({ active, onClick, children }: { active: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button onClick={onClick} aria-pressed={active} className={`rounded-lg border px-3 py-1.5 text-sm transition-colors ${active ? "border-teal/50 bg-graphite-2 text-paper" : "border-line text-fog hover:text-paper"}`}>
      {children}
    </button>
  );
}

const field = "w-full rounded-lg border border-line bg-coal-2 px-3 py-2 text-paper placeholder:text-fog/60 focus:border-gold/60 focus:outline-none";

function CreateAccountDrawer({ onClose }: { onClose: () => void }) {
  const [name, setName] = useState("");
  const [platform, setPlatform] = useState<PlatformId>("instagram");
  const valid = name.trim().length >= 2;

  return (
    <div className="fixed inset-0 z-50" role="dialog" aria-modal="true" aria-labelledby="create-title">
      <div className="absolute inset-0 bg-black/60" onClick={onClose} />
      <form
        onSubmit={(e) => e.preventDefault()}
        className="absolute inset-y-0 right-0 flex w-full max-w-md flex-col border-l border-line bg-graphite animate-rise"
      >
        <div className="flex items-center justify-between border-b border-line px-6 py-4">
          <h2 id="create-title" className="font-display text-xl">Nueva cuenta</h2>
          <button type="button" aria-label="Cerrar" onClick={onClose} className="rounded-md p-1.5 text-fog hover:text-paper"><X size={18} /></button>
        </div>
        <div className="flex-1 space-y-4 overflow-y-auto px-6 py-5 text-sm">
          <label className="block"><span className="mb-1.5 block text-fog-2">Nombre</span><input className={field} value={name} onChange={(e) => setName(e.target.value)} placeholder="p. ej. Misterios del mundo" /></label>
          <fieldset>
            <legend className="mb-1.5 text-fog-2">Plataforma</legend>
            <div className="grid grid-cols-3 gap-2">
              {PLATFORMS.map((p) => (
                <button type="button" key={p.id} onClick={() => setPlatform(p.id)} aria-pressed={platform === p.id}
                  className={`flex items-center justify-center rounded-lg border py-2.5 ${platform === p.id ? "border-teal/60 bg-graphite-2" : "border-line hover:border-line-strong"}`}>
                  <PlatformMark id={p.id} withName />
                </button>
              ))}
            </div>
          </fieldset>
          <label className="block"><span className="mb-1.5 block text-fog-2">Nicho</span>
            <input className={field} list="niche-list" placeholder="Escribe o elige una temática" />
            <datalist id="niche-list">{SUGGESTED_NICHES.map((n) => <option key={n} value={n} />)}</datalist>
          </label>
          <label className="block"><span className="mb-1.5 block text-fog-2">Idioma</span>
            <select className={field}>{LANGUAGES.map((l) => <option key={l.code} value={l.code}>{l.name}</option>)}</select>
          </label>
          <label className="block"><span className="mb-1.5 block text-fog-2">Público objetivo</span><input className={field} placeholder="Quién debe ver este contenido" /></label>
          <label className="block"><span className="mb-1.5 block text-fog-2">Estrategia</span><textarea rows={3} className={field} placeholder="Formato, tono, frecuencia, objetivos" /></label>
        </div>
        <div className="border-t border-line px-6 py-4">
          {!supabaseConfigured && <p className="mb-3 text-xs text-warn">Guardar se activa al conectar la base de datos (Fase 3). No se guarda nada en el navegador.</p>}
          <div className="flex justify-end gap-2">
            <Button type="button" variant="ghost" onClick={onClose}>Cancelar</Button>
            <Button type="submit" variant="gold" disabled={!valid || !supabaseConfigured}>Guardar cuenta</Button>
          </div>
        </div>
      </form>
    </div>
  );
}
