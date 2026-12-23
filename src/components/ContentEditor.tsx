import { useEffect, useState } from "react";
import { X, Send, Check, Ban, CalendarClock, Archive, Trash2, Link2 } from "lucide-react";
import { Button } from "./ui/Button";
import { Badge } from "./ui/Badge";
import { PlatformMark } from "./ui/PlatformMark";
import { field } from "./AccountForm";
import { PIPELINE_STEPS } from "../lib/agents";
import { VideoField } from "./VideoField";
import { archiveContent, cancelPublication, decideContent, linkPublication, schedulePublication, sendToReview, updateContent } from "../lib/data";
import type { Account, ContentItem, ContentStatus, Publication } from "../lib/types";

export const CONTENT_STATUS: Record<ContentStatus, { label: string; tone: "neutral" | "gold" | "teal" | "bad" }> = {
  in_progress: { label: "En curso", tone: "neutral" },
  in_review: { label: "En revisión", tone: "gold" },
  approved: { label: "Aprobada", tone: "teal" },
  rejected: { label: "Rechazada", tone: "bad" },
  archived: { label: "Archivada", tone: "neutral" },
};

const fmtDateTime = (iso: string) => new Date(iso).toLocaleString("es-ES", { dateStyle: "medium", timeStyle: "short" });

interface Props {
  item: ContentItem;
  account: Account | undefined;
  publications: Publication[];
  onClose: () => void;
  onChange: (item: ContentItem) => void;
  onArchived: (id: string) => void;
  onPublications: (pubs: Publication[]) => void;
}

export function ContentEditor({ item, account, publications, onClose, onChange, onArchived, onPublications }: Props) {
  const [v, setV] = useState({ title: item.title, idea: item.idea, script: item.script, prompts: item.visualPrompts.join("\n"), stage: item.stage });
  const [note, setNote] = useState("");
  const [when, setWhen] = useState("");
  const [link, setLink] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    setV({ title: item.title, idea: item.idea, script: item.script, prompts: item.visualPrompts.join("\n"), stage: item.stage });
  }, [item]);

  const dirty = v.title !== item.title || v.idea !== item.idea || v.script !== item.script || v.prompts !== item.visualPrompts.join("\n") || v.stage !== item.stage;
  const scheduled = publications.filter((p) => p.contentItemId === item.id);

  async function run(fn: () => Promise<void>) {
    setBusy(true); setError(null); setSaved(false);
    try { await fn(); } catch (e) { setError(e instanceof Error ? e.message : "No se pudo completar"); } finally { setBusy(false); }
  }

  const save = () => run(async () => {
    onChange(await updateContent(item, { title: v.title, idea: v.idea, script: v.script, visualPrompts: v.prompts.split("\n"), stage: v.stage }));
    setSaved(true);
  });

  const status = CONTENT_STATUS[item.status];

  return (
    <div className="fixed inset-0 z-50" role="dialog" aria-modal="true" aria-labelledby="content-title">
      <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={onClose} />
      <div className="absolute inset-y-0 right-0 flex w-full max-w-xl flex-col border-l border-white/10 glass-strong animate-rise">
        <div className="flex items-start justify-between gap-3 border-b border-white/10 px-6 py-4">
          <div className="min-w-0">
            <h2 id="content-title" className="truncate font-display text-xl">{item.title}</h2>
            <p className="mt-1 flex items-center gap-2 text-sm text-fog">
              {account && <PlatformMark id={account.platform} />}{account?.name ?? "Cuenta"} · <Badge tone={status.tone}>{status.label}</Badge>
            </p>
          </div>
          <button type="button" aria-label="Cerrar" onClick={onClose} className="rounded-md p-1.5 text-fog hover:text-paper"><X size={18} /></button>
        </div>

        <div className="min-h-0 flex-1 space-y-4 overflow-y-auto px-6 py-5 text-sm">
          <VideoField item={item} disabled={dirty} onChange={onChange} />
          <label className="block"><span className="mb-1.5 block text-fog-2">Título</span>
            <input className={field} value={v.title} maxLength={140} onChange={(e) => setV({ ...v, title: e.target.value })} /></label>
          <label className="block"><span className="mb-1.5 block text-fog-2">Etapa</span>
            <select className={field} value={v.stage} onChange={(e) => setV({ ...v, stage: Number(e.target.value) })}>
              {PIPELINE_STEPS.map((s, i) => <option key={s} value={i + 1}>{String(i + 1).padStart(2, "0")} · {s}</option>)}
            </select></label>
          <label className="block"><span className="mb-1.5 block text-fog-2">Idea</span>
            <textarea className={`${field} min-h-20`} value={v.idea} onChange={(e) => setV({ ...v, idea: e.target.value })} placeholder="De qué va, por qué engancha y qué la hace original." /></label>
          <label className="block"><span className="mb-1.5 block text-fog-2">Guion</span>
            <textarea className={`${field} min-h-40`} value={v.script} onChange={(e) => setV({ ...v, script: e.target.value })} placeholder={"Gancho (primeros 3 segundos)\nDesarrollo\nLlamada a la acción"} /></label>
          <label className="block"><span className="mb-1.5 block text-fog-2">Prompts visuales (uno por línea)</span>
            <textarea className={`${field} min-h-24`} value={v.prompts} onChange={(e) => setV({ ...v, prompts: e.target.value })} placeholder="Escena 1: ..." /></label>

          <div className="flex flex-wrap items-center gap-2">
            <Button variant="gold" disabled={busy || !dirty} onClick={save}>Guardar cambios</Button>
            {saved && !dirty && <span className="text-fog" role="status">Guardado</span>}
            {item.status !== "in_progress" && dirty && <span className="text-warn">Al guardar, la pieza vuelve a "En curso" y necesitará otra aprobación.</span>}
          </div>

          {(item.status === "in_progress" || item.status === "rejected") && (
            <section className="tile p-4">
              <h3 className="font-medium text-paper">Revisión humana</h3>
              <p className="mt-1 text-fog">Cuando el guion o el vídeo estén listos, envíala a revisión. Nada se programa sin tu aprobación.</p>
              <Button className="mt-3" disabled={busy || dirty} onClick={() => run(async () => onChange(await sendToReview(item)))}><Send size={16} />Enviar a revisión</Button>
              {dirty && <p className="mt-2 text-fog">Guarda los cambios antes de enviarla.</p>}
            </section>
          )}

          {item.status === "in_review" && (
            <section className="tile !border-gold/40 p-4">
              <h3 className="font-medium text-paper">¿Apruebas esta pieza?</h3>
              <label className="mt-3 block"><span className="mb-1.5 block text-fog-2">Nota (opcional)</span>
                <input className={field} value={note} onChange={(e) => setNote(e.target.value)} placeholder="Qué cambiar o por qué la apruebas" /></label>
              <div className="mt-3 flex gap-2">
                <Button variant="gold" disabled={busy || dirty} onClick={() => run(async () => onChange(await decideContent(item, "approved", note)))}><Check size={16} />Aprobar</Button>
                <Button disabled={busy || dirty} onClick={() => run(async () => onChange(await decideContent(item, "rejected", note)))}><Ban size={16} />Rechazar</Button>
              </div>
            </section>
          )}

          {item.status === "approved" && account && (
            <section className="tile !border-teal/40 p-4">
              <h3 className="font-medium text-paper">Programar</h3>
              <p className="mt-1 text-fog">Queda en el calendario como programada. Se publicará de verdad cuando conectemos la cuenta (Fase 6); hasta entonces no sale nada.</p>
              <div className="mt-3 flex flex-wrap items-end gap-2">
                <label className="block"><span className="mb-1.5 block text-fog-2">Fecha y hora</span>
                  <input type="datetime-local" className={field} value={when} onChange={(e) => setWhen(e.target.value)} /></label>
                <Button variant="gold" disabled={busy || !when || dirty} onClick={() => run(async () => {
                  const pub = await schedulePublication(item, account, new Date(when));
                  onPublications([...publications, pub]); setWhen("");
                })}><CalendarClock size={16} />Programar</Button>
              </div>
              <form className="mt-4 border-t border-line pt-4" onSubmit={(e) => { e.preventDefault(); void run(async () => {
                const target = scheduled.find((p) => p.status !== "published");
                const pub = await linkPublication(item, account, target, link);
                onPublications([...publications.filter((p) => p.id !== pub.id), pub]); setLink("");
              }); }}>
                <label className="block"><span className="mb-1.5 block text-fog-2">¿Ya la has subido tú? Pega el enlace del vídeo</span>
                  <input className={field} value={link} onChange={(e) => setLink(e.target.value)} placeholder="https://" /></label>
                <Button type="submit" className="mt-2" disabled={busy || !link.trim() || dirty}><Link2 size={16} />Enlazar vídeo</Button>
              </form>
            </section>
          )}

          {scheduled.length > 0 && (
            <section>
              <h3 className="mb-2 font-medium text-paper">{scheduled.some((p) => p.scheduledAt) ? "En el calendario" : "En la red"}</h3>
              <ul className="space-y-2">
                {scheduled.map((p) => (
                  <li key={p.id} className="flex items-center justify-between gap-2 rounded-lg border border-line px-3 py-2">
                    <span>{p.scheduledAt ? `${fmtDateTime(p.scheduledAt)} · ` : ""}{p.status === "published" ? "Publicada" : p.externalUrl ? "Enlazada, sin confirmar por la red" : "Programada"}{p.externalUrl && <> · <a className="text-gold hover:underline" href={p.externalUrl} target="_blank" rel="noreferrer">Ver</a></>}</span>
                    {p.status !== "published" && (
                      <Button variant="ghost" aria-label={p.scheduledAt ? `Cancelar programación de ${fmtDateTime(p.scheduledAt)}` : "Quitar el enlace"} disabled={busy}
                        onClick={() => run(async () => { await cancelPublication(p); onPublications(publications.filter((x) => x.id !== p.id)); })}><Trash2 size={16} />{p.scheduledAt ? "Cancelar" : "Quitar"}</Button>
                    )}
                  </li>
                ))}
              </ul>
            </section>
          )}

          {error && <p role="alert" className="text-bad">{error}</p>}
        </div>

        <div className="flex justify-between border-t border-white/10 px-6 py-3">
          <Button variant="ghost" disabled={busy || scheduled.length > 0} title={scheduled.length > 0 ? "Cancela antes la programación" : undefined}
            onClick={() => run(async () => { await archiveContent(item); onArchived(item.id); })}><Archive size={16} />Archivar</Button>
          <Button onClick={onClose}>Cerrar</Button>
        </div>
      </div>
    </div>
  );
}
