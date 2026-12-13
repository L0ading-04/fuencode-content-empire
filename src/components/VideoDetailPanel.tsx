import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { BadgeCheck, CalendarClock, Eye, FileText, Flame, Heart, MessageCircle, Share2, X } from "lucide-react";
import { Avatar } from "./ui/Avatar";
import { Badge } from "./ui/Badge";
import { PlatformMark } from "./ui/PlatformMark";
import { Sparkline } from "./ui/Sparkline";
import { VideoThumb } from "./VideoThumb";
import { getVideoDetail } from "../lib/data";
import { useDemo } from "../lib/demo";
import { fmtCompact, fmtUsd } from "../lib/format";
import { PLATFORMS } from "../lib/platforms";
import type { RankedVideo } from "../lib/money";
import type { Account, VideoDetail } from "../lib/types";

const fmtDateTime = (iso: string | null | undefined) => (iso ? new Date(iso).toLocaleString("es-ES", { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" }) : "—");
const fmtDay = (iso: string) => new Date(`${iso.slice(0, 10)}T12:00:00`).toLocaleDateString("es-ES", { day: "numeric", month: "short", year: "numeric" });

/** Ficha completa de un vídeo: se abre al pulsar cualquier vídeo. En móvil ocupa toda la pantalla. */
export function VideoDetailPanel({ video, account, onClose }: { video: RankedVideo; account?: Account; onClose: () => void }) {
  const demo = useDemo();
  const [detail, setDetail] = useState<VideoDetail | null>(null);
  const [failed, setFailed] = useState(false);
  const pub = video.publication;
  useEffect(() => {
    setDetail(null); setFailed(false);
    getVideoDetail(pub).then(setDetail).catch(() => setFailed(true));
  }, [pub]);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const interactions = video.likes + video.comments + video.shares;
  const platformName = PLATFORMS.find((p) => p.id === pub.platform)?.name ?? pub.platform;
  const numbers = [
    { icon: Eye, label: "Vistas", value: fmtCompact(video.views) },
    { icon: Heart, label: "Me gusta", value: fmtCompact(video.likes) },
    { icon: MessageCircle, label: "Comentarios", value: fmtCompact(video.comments) },
    { icon: Share2, label: "Compartidos", value: fmtCompact(video.shares) },
  ];

  // Portal al <body>: los paneles animados usan transform y "atraparían" un position: fixed.
  return createPortal(
    <div className="fixed inset-0 z-[60] flex items-end justify-center sm:items-center sm:p-6" role="dialog" aria-modal="true" aria-labelledby="video-title">
      <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={onClose} />
      <div className="glass-strong relative flex max-h-full w-full max-w-4xl flex-col overflow-hidden border border-white/10 animate-rise sm:max-h-[90vh] sm:rounded-3xl">
        <div className="flex items-center gap-3 border-b border-white/10 px-5 py-3">
          {account ? <Avatar size="xs" name={account.name} niche={account.niche} platform={account.platform} /> : <PlatformMark id={pub.platform} />}
          <span className="min-w-0 flex-1 truncate text-sm text-fog-2">{account?.name ?? "Cuenta"} · {platformName}</span>
          {demo && <span className="font-mono text-xs text-gold">DEMO</span>}
          <button aria-label="Cerrar" onClick={onClose} className="rounded-md p-1.5 text-fog hover:text-paper"><X size={18} /></button>
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto p-5 sm:p-6">
          <div className="grid gap-6 md:grid-cols-[220px_1fr]">
            <div className="mx-auto w-28 sm:w-44 md:w-full">
              <VideoThumb size="fill" title={pub.title} niche={account?.niche} platform={pub.platform} />
            </div>

            <div className="min-w-0">
              <h2 id="video-title" className="font-display text-2xl leading-tight sm:text-3xl">{pub.title}</h2>
              <div className="mt-2 flex flex-wrap items-center gap-2">
                <Badge tone="teal" dot>Publicado · confirmado por la API</Badge>
                {video.vsAccount >= 2 && <Badge tone="gold"><Flame size={12} aria-hidden /> ×{video.vsAccount} la media de la cuenta</Badge>}
              </div>

              <dl className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
                {numbers.map((n) => (
                  <div key={n.label} className="tile p-3">
                    <dt className="flex items-center gap-1.5 text-xs text-fog"><n.icon size={13} aria-hidden />{n.label}</dt>
                    <dd className="num mt-1 font-display text-2xl text-paper">{n.value}</dd>
                  </div>
                ))}
              </dl>

              <div className="mt-5 grid gap-4 sm:grid-cols-2">
                <Meter label="Interacción" value={video.engagement} max={20} hint={`${fmtCompact(interactions)} interacciones / ${fmtCompact(video.views)} vistas`} />
                <Meter label="% del vídeo visto (media)" value={video.retentionPct} max={100} hint={video.retentionPct === null ? "La red no da este dato" : undefined} />
              </div>
            </div>
          </div>

          <section className="mt-6">
            <h3 className="mb-2 text-[13px] font-semibold tracking-wide text-fog-2 uppercase">Evolución de vistas</h3>
            {!detail ? <p className="text-sm text-fog">{failed ? "No se pudo cargar." : "Cargando…"}</p>
              : detail.viewsHistory.length < 2 ? <p className="text-sm text-fog">Todavía no hay varias mediciones de este vídeo.</p>
              : <Sparkline points={detail.viewsHistory} height={120} label={`Vistas desde ${fmtDay(detail.viewsHistory[0].d)}`} />}
          </section>

          <div className="mt-6 grid gap-6 md:grid-cols-2">
            <section>
              <h3 className="mb-3 flex items-center gap-2 text-[13px] font-semibold tracking-wide text-fog-2 uppercase"><CalendarClock size={14} aria-hidden />Fechas y datos</h3>
              <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 text-sm">
                <dt className="text-fog">Programado</dt><dd className="text-paper">{fmtDateTime(pub.scheduledAt)}</dd>
                <dt className="text-fog">Publicado</dt><dd className="text-paper">{fmtDateTime(pub.publishedAt)}</dd>
                <dt className="text-fog">Cifras medidas</dt><dd className="text-paper">{fmtDay(video.capturedOn)} · {video.source === "demo" ? "demo" : video.source}</dd>
                <dt className="text-fog">Coste de producción</dt><dd className="text-paper">{detail?.costUsd != null ? fmtUsd(detail.costUsd) : "—"}</dd>
                <dt className="text-fog">Aprobación</dt>
                <dd className="text-paper">{detail?.approval
                  ? <span className="inline-flex items-center gap-1.5"><BadgeCheck size={14} className="text-teal" aria-hidden />{detail.approval.decision === "approved" ? "Aprobado" : "Rechazado"} el {fmtDateTime(detail.approval.decidedAt)}</span>
                  : "—"}</dd>
                {detail?.approval?.note && <><dt className="text-fog">Nota</dt><dd className="text-fog-2">{detail.approval.note}</dd></>}
              </dl>
            </section>

            <section>
              <h3 className="mb-3 flex items-center gap-2 text-[13px] font-semibold tracking-wide text-fog-2 uppercase"><FileText size={14} aria-hidden />Idea y guion</h3>
              {!detail?.content ? <p className="text-sm text-fog">Este vídeo no está enlazado a una pieza de Content Studio.</p> : (
                <div className="space-y-3 text-sm">
                  {detail.content.idea && <p className="text-fog-2">{detail.content.idea}</p>}
                  {detail.content.script && <pre className="tile whitespace-pre-wrap p-3 font-sans text-paper">{detail.content.script}</pre>}
                  {detail.content.visualPrompts.length > 0 && (
                    <ul className="flex flex-wrap gap-2">{detail.content.visualPrompts.map((v) => <li key={v} className="rounded-lg border border-white/10 px-2 py-1 text-xs text-fog-2">{v}</li>)}</ul>
                  )}
                </div>
              )}
            </section>
          </div>
        </div>
      </div>
    </div>,
    document.body,
  );
}

function Meter({ label, value, max, hint }: { label: string; value: number | null; max: number; hint?: string }) {
  return (
    <div>
      <p className="flex items-baseline justify-between text-sm"><span className="text-fog">{label}</span><span className="num font-medium text-paper">{value === null ? "—" : `${value}%`}</span></p>
      <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-white/[0.07]">
        <div className="h-full rounded-full bg-gold" style={{ width: `${value === null ? 0 : Math.min(100, (value / max) * 100)}%` }} />
      </div>
      {hint && <p className="mt-1 text-xs text-fog">{hint}</p>}
    </div>
  );
}
