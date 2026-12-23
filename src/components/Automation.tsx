import { useEffect, useState, type FormEvent } from "react";
import { Copy, Trash2 } from "lucide-react";
import { Button } from "./ui/Button";
import { Panel } from "./ui/Panel";
import { field } from "./AccountForm";
import { createAutomationKey, deleteAutomationKey, listAutomationKeys } from "../lib/data";
import type { AutomationKey } from "../lib/types";

const fmt = (iso: string) => new Date(iso).toLocaleString("es-ES", { dateStyle: "medium", timeStyle: "short" });

/** Ajustes > Automatización: claves con las que n8n guarda borradores y métricas. */
export function Automation() {
  const [keys, setKeys] = useState<AutomationKey[]>([]);
  const [name, setName] = useState("n8n");
  const [secret, setSecret] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const message = (e: unknown) => setError(e instanceof Error ? e.message : "No se pudo completar");
  useEffect(() => { listAutomationKeys().then(setKeys).catch(message); }, []);

  async function run(fn: () => Promise<void>) {
    setBusy(true); setError(null);
    try { await fn(); } catch (e) { message(e); } finally { setBusy(false); }
  }
  const create = (e: FormEvent) => { e.preventDefault(); void run(async () => {
    const r = await createAutomationKey(name);
    setKeys((xs) => [...xs, r.key]); setSecret(r.secret); setCopied(false);
  }); };

  return (
    <Panel title="Claves para n8n">
      <p className="mb-4 text-sm text-fog-2">Con una clave, tus flujos de n8n pueden guardar guiones como borrador y las cifras de YouTube. No pueden aprobar, programar ni publicar.</p>
      {keys.length > 0 && (
        <ul className="mb-4 divide-y divide-line text-sm">
          {keys.map((k) => (
            <li key={k.id} className="flex items-center justify-between gap-3 py-2.5">
              <span><span className="text-paper">{k.name}</span> <span className="text-fog">· {k.lastUsedAt ? `usada el ${fmt(k.lastUsedAt)}` : "sin usar todavía"}</span></span>
              <Button variant="ghost" disabled={busy} aria-label={`Borrar la clave ${k.name}`} onClick={() => run(async () => { await deleteAutomationKey(k); setKeys((xs) => xs.filter((x) => x.id !== k.id)); })}><Trash2 size={16} />Borrar</Button>
            </li>
          ))}
        </ul>
      )}
      {secret && (
        <div className="tile !border-gold/40 mb-4 p-4 text-sm">
          <p className="text-paper">Copia la clave ahora: no se puede volver a ver.</p>
          <div className="mt-2 flex flex-wrap items-center gap-2">
            <code className="min-w-0 flex-1 break-all font-mono text-xs text-gold-2">{secret}</code>
            <Button onClick={() => navigator.clipboard.writeText(secret).then(() => setCopied(true)).catch(() => setError("Selecciónala y cópiala a mano"))}><Copy size={16} />{copied ? "Copiada" : "Copiar"}</Button>
          </div>
          <p className="mt-2 text-fog">En n8n va en una credencial "Header Auth", con el nombre x-automation-key.</p>
        </div>
      )}
      <form onSubmit={create} className="flex flex-wrap items-end gap-2 text-sm">
        <label className="block"><span className="mb-1.5 block text-fog-2">Nombre</span><input className={`${field} w-56`} maxLength={60} value={name} onChange={(e) => setName(e.target.value)} /></label>
        <Button type="submit" variant="gold" disabled={busy || !name.trim()}>Crear clave</Button>
      </form>
      {error && <p role="alert" className="mt-3 text-sm text-bad">{error}</p>}
    </Panel>
  );
}
