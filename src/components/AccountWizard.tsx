import { useState } from "react";
import { Sparkles } from "lucide-react";
import { Button } from "./ui/Button";
import { PlatformMark } from "./ui/PlatformMark";
import { field } from "./AccountForm";
import { PLATFORMS } from "../lib/platforms";
import { LANGUAGES } from "../lib/niches";
import { suggestAccounts } from "../lib/data";
import { fmtUsd } from "../lib/format";
import type { AccountProposal } from "../lib/types";

/** Paso 1 del alta con el agente: tema → 5 propuestas. Elegir una NO crea la cuenta: abre el formulario para confirmar. */
export function AccountWizard({ onPick }: { onPick: (p: AccountProposal) => void }) {
  const [topic, setTopic] = useState("");
  const [platform, setPlatform] = useState("");
  const [language, setLanguage] = useState("es");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<{ proposals: AccountProposal[]; costUsd: number } | null>(null);

  async function ask(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true); setError(null);
    try { setResult(await suggestAccounts(topic, platform || null, language)); }
    catch (err) { setError(err instanceof Error ? err.message : "No se pudo consultar al agente"); }
    finally { setBusy(false); }
  }

  return (
    <div className="space-y-4 text-sm">
      <form onSubmit={ask} className="space-y-3">
        <label className="block"><span className="mb-1.5 block text-fog-2">¿De qué tema quieres la cuenta?</span>
          <input className={field} value={topic} maxLength={300} onChange={(e) => setTopic(e.target.value)} placeholder="p. ej. misterios sin resolver de España" /></label>
        <div className="grid grid-cols-2 gap-2">
          <label className="block"><span className="mb-1.5 block text-fog-2">Red</span>
            <select className={field} value={platform} onChange={(e) => setPlatform(e.target.value)}>
              <option value="">Que elija el agente</option>
              {PLATFORMS.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
            </select></label>
          <label className="block"><span className="mb-1.5 block text-fog-2">Idioma</span>
            <select className={field} value={language} onChange={(e) => setLanguage(e.target.value)}>
              {LANGUAGES.map((l) => <option key={l.code} value={l.code}>{l.name}</option>)}
            </select></label>
        </div>
        <Button type="submit" variant="gold" disabled={busy || !topic.trim()}><Sparkles size={16} />{busy ? "Pensando..." : "Proponer nombres"}</Button>
        <p className="text-xs text-fog">Cuesta unos céntimos de Claude y tiene un tope diario de 0,50 $. No crea nada hasta que confirmes.</p>
      </form>

      {error && <p role="alert" className="text-bad">{error}</p>}

      {result && (
        <div>
          <p className="mb-2 text-fog">Elige una propuesta para revisarla y confirmarla{result.costUsd > 0 ? ` · coste ${fmtUsd(result.costUsd)}` : ""}.</p>
          <ul className="space-y-2">
            {result.proposals.map((p) => (
              <li key={`${p.name}-${p.handle}`} className="rounded-lg border border-line bg-coal-2 p-3">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="flex items-center gap-2 font-medium text-paper"><PlatformMark id={p.platform} />{p.name}</p>
                    <p className="text-xs text-fog">@{p.handle} · {p.niche}</p>
                  </div>
                  <Button aria-label={`Elegir ${p.name}`} onClick={() => onPick(p)}>Elegir</Button>
                </div>
                <p className="mt-2 text-fog-2">{p.strategy}</p>
                <p className="mt-1 text-xs text-fog">{p.why}</p>
              </li>
            ))}
          </ul>
          <p className="mt-3 text-xs text-fog">Comprueba en la app de la red que el usuario está libre al registrarla.</p>
        </div>
      )}
    </div>
  );
}
