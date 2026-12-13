import { useState, type FormEvent } from "react";
import { Button } from "./ui/Button";
import { PlatformMark } from "./ui/PlatformMark";
import { PLATFORMS } from "../lib/platforms";
import { LANGUAGES, SUGGESTED_NICHES } from "../lib/niches";
import { supabaseConfigured } from "../lib/supabase";
import type { AccountInput, AccountStatus } from "../lib/types";

export const field = "w-full rounded-lg border border-line bg-coal-2 px-3 py-2 text-paper placeholder:text-fog/60 focus:border-gold/60 focus:outline-none";

const STATUSES: { value: AccountStatus; label: string }[] = [
  { value: "draft", label: "Borrador" },
  { value: "active", label: "Activa" },
  { value: "paused", label: "Pausada" },
];

/** Formulario de cuenta reutilizado para crear y para configurar. */
export function AccountForm({ initial, submitLabel, onSubmit, onCancel, lockPlatform }: {
  initial: AccountInput;
  submitLabel: string;
  onSubmit: (v: AccountInput) => Promise<void>;
  onCancel?: () => void;
  lockPlatform?: boolean;
}) {
  const [v, setV] = useState(initial);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const set = <K extends keyof AccountInput>(k: K, val: AccountInput[K]) => setV((x) => ({ ...x, [k]: val }));
  const valid = v.name.trim().length >= 2 && v.name.trim().length <= 80;

  async function submit(e: FormEvent) {
    e.preventDefault();
    setBusy(true); setError(null);
    try { await onSubmit(v); } catch (err) { setError((err as Error).message); } finally { setBusy(false); }
  }

  return (
    <form onSubmit={submit} className="flex h-full flex-col">
      <div className="flex-1 space-y-4 overflow-y-auto text-sm">
        <label className="block"><span className="mb-1.5 block text-fog-2">Nombre</span><input className={field} value={v.name} onChange={(e) => set("name", e.target.value)} placeholder="p. ej. Misterios del mundo" maxLength={80} /></label>
        <label className="block"><span className="mb-1.5 block text-fog-2">Usuario en la plataforma</span><input className={field} value={v.handle} onChange={(e) => set("handle", e.target.value)} placeholder="@usuario (opcional)" maxLength={60} /></label>
        <fieldset disabled={lockPlatform}>
          <legend className="mb-1.5 text-fog-2">Plataforma{lockPlatform && <span className="ml-2 text-xs text-fog">(no se puede cambiar)</span>}</legend>
          <div className="grid grid-cols-3 gap-2">
            {PLATFORMS.map((p) => (
              <button type="button" key={p.id} onClick={() => set("platform", p.id)} aria-pressed={v.platform === p.id}
                className={`flex items-center justify-center rounded-lg border py-2.5 disabled:opacity-60 ${v.platform === p.id ? "border-teal/60 bg-graphite-2" : "border-line hover:border-line-strong"}`}>
                <PlatformMark id={p.id} withName />
              </button>
            ))}
          </div>
        </fieldset>
        <label className="block"><span className="mb-1.5 block text-fog-2">Nicho</span>
          <input className={field} list="niche-list" value={v.niche} onChange={(e) => set("niche", e.target.value)} placeholder="Escribe o elige una temática" />
          <datalist id="niche-list">{SUGGESTED_NICHES.map((n) => <option key={n} value={n} />)}</datalist>
        </label>
        <div className="grid grid-cols-2 gap-3">
          <label className="block"><span className="mb-1.5 block text-fog-2">Idioma</span>
            <select className={field} value={v.language} onChange={(e) => set("language", e.target.value)}>{LANGUAGES.map((l) => <option key={l.code} value={l.code}>{l.name}</option>)}</select>
          </label>
          <label className="block"><span className="mb-1.5 block text-fog-2">Estado</span>
            <select className={field} value={v.status} onChange={(e) => set("status", e.target.value as AccountStatus)}>{STATUSES.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}</select>
          </label>
        </div>
        <label className="block"><span className="mb-1.5 block text-fog-2">Público objetivo</span><input className={field} value={v.audience} onChange={(e) => set("audience", e.target.value)} placeholder="Quién debe ver este contenido" /></label>
        <label className="block"><span className="mb-1.5 block text-fog-2">Estrategia</span><textarea rows={4} className={field} value={v.strategy} onChange={(e) => set("strategy", e.target.value)} placeholder="Formato, tono, frecuencia, objetivos" /></label>
      </div>
      <div className="mt-5 border-t border-line pt-4">
        {!supabaseConfigured && <p className="mb-3 text-xs text-warn">Guardar requiere la base de datos configurada.</p>}
        {error && <p role="alert" className="mb-3 text-sm text-bad">{error}</p>}
        <div className="flex justify-end gap-2">
          {onCancel && <Button type="button" variant="ghost" onClick={onCancel}>Cancelar</Button>}
          <Button type="submit" variant="gold" disabled={!valid || busy || !supabaseConfigured}>{busy ? "Guardando…" : submitLabel}</Button>
        </div>
      </div>
    </form>
  );
}

export const STATUS_LABEL: Record<AccountStatus, string> = { draft: "Borrador", active: "Activa", paused: "Pausada" };
