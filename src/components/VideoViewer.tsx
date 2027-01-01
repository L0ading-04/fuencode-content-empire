import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { Link } from "react-router-dom";
import { Check, ChevronLeft, ChevronRight, Download, ExternalLink, Link2, Pencil, Send, Trash2, X } from "lucide-react";
import { Button } from "./ui/Button";
import { PlatformMark } from "./ui/PlatformMark";
import { VideoThumb } from "./VideoThumb";
import { posterOf } from "./Folder3D";
import { field } from "./AccountForm";
import { approveVideo, cancelPublication, decideContent, latestApproval, linkPublication, publishNow, reschedule, schedulePublication, sendToReview, videoUrl } from "../lib/data";
import { DAY_TAKEN, MODES, VISIBILITY, dayTaken, fmtWhen, nextSlot, panelUrl, toLocalInput, visibility, type Entry } from "../lib/library";
import { useLibrary } from "../lib/useLibrary";
import { platformById } from "../lib/platforms";
import type { Account, PublishMode } from "../lib/types";
import { Segmented } from "./ui/Segmented";

interface Props { entry: Entry; account: Account; position: string; onPrev?: () => void; onNext?: () => void; onClose: () => void; /** Tras decidir: pasa al siguiente o cierra. */ onDone: () => void; onEdit: () => void }

/** Vista rápida: ver el vídeo y decidir en la misma pantalla. En el móvil ocupa todo. */
export function VideoViewer({ entry, account, position, onPrev, onNext, onClose, onDone, onEdit }: Props) {
  const { pubs, reload } = useLibrary();
  const { item, pub, state } = entry;
  const [src, setSrc] = useState<string | null>(null);
  const [title, setTitle] = useState(entry.title);
  const [description, setDescription] = useState(item?.description ?? "");
  const [when, setWhen] = useState(() => toLocalInput(pub?.scheduledAt && !entry.problem ? new Date(pub.scheduledAt) : nextSlot(pubs, entry.accountId)));
  const [mode, setMode] = useState<PublishMode>(pub?.mode ?? (account.platform === "tiktok" ? "manual" : "auto"));
  const [link, setLink] = useState("");
  const [note, setNote] = useState("");
  const [asking, setAsking] = useState(false);
  const [lastNote, setLastNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const hasVideo = Boolean(item?.video || item?.panel);
  const taken = mode !== "manual" && Boolean(when) && dayTaken(pubs, account, new Date(when), pub?.status === "scheduled" ? pub.id : undefined);
  const seen = visibility(pub, account);
  const network = platformById(account.platform).name;

  useEffect(() => {
    let alive = true;
    const local = panelUrl(item?.panel?.file);
    if (local) setSrc(local);
    else if (item?.video) videoUrl(item.video).then((u) => { if (alive) setSrc(u); }).catch(() => { if (alive) setError("No se pudo cargar el vídeo"); });
    if (item?.status === "rejected") latestApproval(item.id).then((a) => { if (alive) setLastNote(a?.note ?? ""); }).catch(() => undefined);
    return () => { alive = false; };
    // El componente se monta de nuevo con cada vídeo (key en el padre).
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      if (e.target instanceof Element && e.target.closest("input, textarea, video")) return;
      if (e.key === "ArrowLeft") onPrev?.();
      if (e.key === "ArrowRight") onNext?.();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose, onPrev, onNext]);

  async function run(fn: () => Promise<unknown>) {
    setBusy(true); setError(null);
    try { await fn(); await reload(); onDone(); }
    catch (e) { setError(e instanceof Error ? e.message : "No se pudo completar"); setBusy(false); void reload(); }
  }

  const arrow = "grid size-10 place-items-center rounded-full border border-white/15 bg-white/10 text-paper disabled:opacity-30";
  const whenField = (
    <label className="block"><span className="mb-1.5 block text-fog-2">{mode === "manual" ? "Lo subes el" : mode === "semi" ? "Recordármelo el" : "Se publica el"}</span>
      <input type="datetime-local" className={field} value={when} onChange={(e) => setWhen(e.target.value)} />
      {taken && <span role="status" className="mt-1.5 block text-[13px] text-warn">{DAY_TAKEN}</span>}</label>
  );
  const modeField = (
    <div><span className="mb-1.5 block text-fog-2">Cómo sale</span>
      <Segmented<PublishMode> label="Cómo sale" value={mode} onChange={setMode} options={MODES.map((m) => ({ value: m.id, label: m.label }))} />
      <p className="mt-1.5 text-[13px] text-fog-2">{MODES.find((m) => m.id === mode)!.help}</p></div>
  );
  const connection = mode === "manual" ? null : account.connected ? seen !== "public" && (
    <p className="rounded-xl border border-warn/30 bg-warn/10 px-3 py-2 text-[13px] text-fog-2">{seen === "private" ? `Se publicará en privado: solo se ve entrando en ${network} con tu cuenta.` : "Se publicará oculto: solo lo ve quien tenga el enlace."}</p>
  ) : (
    <p className="rounded-xl border border-warn/30 bg-warn/10 px-3 py-2 text-[13px] text-fog-2">{account.name} aún no está conectada a {network}. Si no lo está a esa hora, el vídeo no saldrá y podrás elegir otra.</p>
  );

  return createPortal(
    <div className="fixed inset-0 z-[60] flex items-center justify-center sm:p-6" role="dialog" aria-modal="true" aria-labelledby="viewer-title">
      <div className="absolute inset-0 bg-black/70 backdrop-blur-md" onClick={onClose} />
      <div className="glass-strong relative flex h-full w-full max-w-4xl flex-col overflow-hidden border border-white/10 animate-rise sm:h-auto sm:max-h-full sm:rounded-[28px]">
        <div className="flex items-center gap-3 border-b border-white/10 px-4 py-3">
          <PlatformMark id={account.platform} />
          <p className="min-w-0 flex-1 truncate text-sm text-fog-2"><span className="font-medium text-paper">{account.name}</span>{position && ` · ${position}`}</p>
          <button type="button" aria-label="Vídeo anterior" className={arrow} disabled={!onPrev} onClick={onPrev}><ChevronLeft size={20} /></button>
          <button type="button" aria-label="Vídeo siguiente" className={arrow} disabled={!onNext} onClick={onNext}><ChevronRight size={20} /></button>
          <button type="button" aria-label="Cerrar" className={arrow} onClick={onClose}><X size={18} /></button>
        </div>

        <div className="grid min-h-0 flex-1 gap-6 overflow-y-auto p-4 pb-24 sm:p-6 md:grid-cols-[minmax(0,300px)_1fr] md:pb-6">
          <div className="mx-auto w-[min(100%,calc(56dvh*9/16))] md:w-full">
            {src ? <video src={src} poster={posterOf(entry) ?? undefined} controls playsInline preload="metadata" className="aspect-[9/16] w-full rounded-2xl bg-black" />
              : <VideoThumb size="fill" title={entry.title} niche={account.niche} platform={account.platform} thumbnailUrl={posterOf(entry)} />}
          </div>

          <div className="space-y-4 text-sm">
            <h2 id="viewer-title" className="font-display text-2xl leading-tight">{entry.title}</h2>
            {entry.problem && <p className="text-warn">{entry.problem}{lastNote && `: «${lastNote}»`}</p>}
            {item?.idea && <p className="text-[15px] text-fog-2">{item.idea}</p>}

            {state === "review" && item && (asking ? (
              <>
                <label className="block"><span className="mb-1.5 block text-fog-2">¿Por qué lo rechazas? (opcional)</span>
                  <textarea autoFocus className={`${field} min-h-28`} value={note} onChange={(e) => setNote(e.target.value)} placeholder="Por ejemplo: la voz no me gusta" /></label>
                <div className="flex flex-wrap gap-2">
                  <Button variant="gold" disabled={busy} onClick={() => run(() => decideContent(item, "rejected", note))}>Rechazar</Button>
                  <Button variant="ghost" disabled={busy} onClick={() => setAsking(false)}>Volver</Button>
                </div>
              </>
            ) : hasVideo ? (
              <>
                <label className="block"><span className="mb-1.5 block text-fog-2">Título en {network}</span>
                  <input className={field} value={title} maxLength={100} onChange={(e) => setTitle(e.target.value)} /></label>
                <label className="block"><span className="mb-1.5 block text-fog-2">Descripción</span>
                  <textarea className={`${field} min-h-24`} value={description} maxLength={5000} onChange={(e) => setDescription(e.target.value)} /></label>
                {modeField}{whenField}{connection}
                <div className="flex flex-wrap gap-2">
                  <Button variant="gold" disabled={busy || !when || taken || !title.trim()} onClick={() => run(() => approveVideo(item, account, { title, description, when: new Date(when), mode }))}><Check size={17} />{busy ? "Guardando…" : "Aprobar y programar"}</Button>
                  <Button disabled={busy} onClick={() => setAsking(true)}><X size={16} />Rechazar</Button>
                </div>
              </>
            ) : (
              <>
                {item.script && <p className="tile max-h-72 overflow-y-auto p-4 text-[15px] whitespace-pre-line text-fog-2">{item.script}</p>}
                <div className="flex flex-wrap gap-2">
                  <Button variant="gold" disabled={busy} onClick={() => run(() => decideContent(item, "approved", ""))}><Check size={17} />Aprobar guion</Button>
                  <Button disabled={busy} onClick={() => setAsking(true)}><X size={16} />Rechazar</Button>
                </div>
              </>
            ))}

            {state === "scheduled" && entry.sending && <p className="text-[15px] text-paper">Se está enviando a {network} ahora. Suele tardar unos minutos.</p>}
            {state === "scheduled" && !entry.sending && (
              <>
                {pub?.scheduledAt && !entry.problem && <p className="text-[15px] text-paper">{pub.mode === "manual" ? "Lo subes tú" : pub.mode === "semi" ? "Te espera" : account.connected ? "Se publica" : "Programado para"} {fmtWhen(pub.scheduledAt)}</p>}
                {pub?.mode === "semi" && pub.status === "scheduled" && (
                  <div><Button variant="gold" disabled={busy || !account.connected} onClick={() => run(() => publishNow(pub, account))}><Send size={16} />Publicar ahora</Button>
                    {!account.connected && <p className="mt-1.5 text-[13px] text-fog-2">Podrás pulsarlo cuando {account.name} esté conectada.</p>}</div>
                )}
                {pub?.mode === "manual" && item && (
                  <form className="space-y-2" onSubmit={(e) => { e.preventDefault(); void run(() => linkPublication(item, account, pub, link)); }}>
                    {src && <a className="inline-flex items-center gap-1.5 text-gold hover:underline" href={src} download={item.panel?.file ?? item.video?.name} target="_blank" rel="noreferrer"><Download size={15} />Descargar el vídeo</a>}
                    <label className="block"><span className="mb-1.5 block text-fog-2">¿Ya lo has subido? Pega el enlace</span>
                      <input className={field} value={link} onChange={(e) => setLink(e.target.value)} placeholder="https://" /></label>
                    <Button type="submit" variant="gold" disabled={busy || !link.trim()}><Link2 size={16} />Guardar enlace</Button>
                  </form>
                )}
                {item && modeField}{item && whenField}{connection}
                <div className="flex flex-wrap gap-2">
                  {item && <Button variant={pub && pub.mode && pub.mode !== "auto" ? "ghost" : "gold"} disabled={busy || !when || taken} onClick={() => run(() => (pub ? reschedule(pub, item, account, new Date(when), mode) : schedulePublication(item, account, new Date(when), mode)))}>{pub ? "Guardar cambios" : "Programar"}</Button>}
                  {pub && <Button disabled={busy} onClick={() => run(() => cancelPublication(pub))}><Trash2 size={16} />Quitar de la cola</Button>}
                </div>
              </>
            )}

            {state === "published" && pub && (
              <>
                <p className="text-[15px] text-paper">{pub.publishedAt ? `${VISIBILITY[seen]} ${fmtWhen(pub.publishedAt)}` : "Enlazado a mano, sin confirmar por la red"}</p>
                {pub.publishedAt && seen === "private" && <p className="text-warn">Aún no lo ve el público. Solo se ve entrando en {network} con tu cuenta.</p>}
                {pub.externalUrl && <a className="inline-flex items-center gap-1.5 text-gold hover:underline" href={pub.externalUrl} target="_blank" rel="noreferrer">Ver en {network}<ExternalLink size={15} /></a>}
                <p><Link className="text-gold hover:underline" to={`/accounts/${account.id}`}>Ver resultados de la cuenta</Link></p>
              </>
            )}

            {state === "draft" && item && item.status !== "approved" && (hasVideo || item.script.trim()) && (
              <Button variant="gold" disabled={busy} onClick={() => run(() => sendToReview(item))}><Send size={16} />Pasar a «Por aprobar»</Button>
            )}
            {item && state !== "published" && !entry.sending && <Button variant="ghost" disabled={busy} onClick={onEdit}><Pencil size={15} />Editar guion y vídeo</Button>}
            {error && <p role="alert" className="text-bad">{error}</p>}
          </div>
        </div>
      </div>
    </div>,
    document.body,
  );
}
