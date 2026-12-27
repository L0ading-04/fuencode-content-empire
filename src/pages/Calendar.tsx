import { useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { PageHeader } from "../components/ui/PageHeader";
import { Panel } from "../components/ui/Panel";
import { Segmented } from "../components/ui/Segmented";
import { Button } from "../components/ui/Button";
import { PlatformMark } from "../components/ui/PlatformMark";
import { PLATFORMS, type PlatformId } from "../lib/platforms";
import { addDays, monthGrid, sameDay, weekDays, WEEKDAYS_ES } from "../lib/calendar";
import { fmtMonth, fmtRange } from "../lib/format";
import { VideoViewer } from "../components/VideoViewer";
import { ContentEditor } from "../components/ContentEditor";
import { useLibrary } from "../lib/useLibrary";
import type { PublicationStatus } from "../lib/types";

const STATUS: { s: PublicationStatus; label: string; cls: string }[] = [
  { s: "pending_approval", label: "Pendiente de aprobación", cls: "bg-paper" },
  { s: "scheduled", label: "Programada", cls: "bg-gold" },
  { s: "published", label: "Publicada (confirmada por API)", cls: "bg-teal" },
  { s: "draft", label: "Borrador", cls: "bg-fog" },
];

export default function Calendar() {
  const [view, setView] = useState<"week" | "month">("month");
  const [anchor, setAnchor] = useState(() => new Date());
  const [platforms, setPlatforms] = useState<Set<PlatformId>>(new Set(PLATFORMS.map((p) => p.id)));
  const { accounts, entries, pubs, loading, reload } = useLibrary();
  const [openKey, setOpenKey] = useState<string | null>(null);
  const [editId, setEditId] = useState<string | null>(null);
  const open = entries.find((e) => e.key === openKey);
  const account = accounts.find((a) => a.id === open?.accountId);
  const editing = entries.find((e) => e.item?.id === editId)?.item;
  // Se abre en el mes de lo próximo que sale, no en uno vacío. Solo la primera vez.
  const placed = useRef(false);
  useEffect(() => {
    if (loading || placed.current) return;
    placed.current = true;
    const next = pubs.map((p) => p.scheduledAt).filter((d): d is string => Boolean(d) && Date.parse(d!) >= Date.now()).sort()[0];
    if (next) setAnchor(new Date(next));
  }, [loading, pubs]);

  const today = new Date();
  const days = view === "week" ? weekDays(anchor) : monthGrid(anchor);
  const step = (dir: 1 | -1) => setAnchor((a) => (view === "week" ? addDays(a, 7 * dir) : new Date(a.getFullYear(), a.getMonth() + dir, 1)));
  const toggle = (id: PlatformId) => setPlatforms((s) => { const n = new Set(s); if (n.has(id)) n.delete(id); else n.add(id); return n; });
  const onDay = (d: Date) => pubs.filter((p) => platforms.has(p.platform) && p.scheduledAt && sameDay(new Date(p.scheduledAt), d));

  return (
    <>
      <PageHeader title="Calendario editorial" lead="Lo que has aprobado, colocado en su día. Pulsa un vídeo para verlo o cambiarle la fecha." />

      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <Button variant="ghost" aria-label="Anterior" onClick={() => step(-1)}><ChevronLeft size={18} /></Button>
          <Button variant="outline" onClick={() => setAnchor(new Date())}>Hoy</Button>
          <Button variant="ghost" aria-label="Siguiente" onClick={() => step(1)}><ChevronRight size={18} /></Button>
          <p className="ml-2 font-display text-xl capitalize" aria-live="polite">{view === "week" ? fmtRange(days[0], days[6]) : fmtMonth(anchor)}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {PLATFORMS.map((p) => (
            <button key={p.id} onClick={() => toggle(p.id)} aria-pressed={platforms.has(p.id)} className={`rounded-lg border px-2 py-1 transition-opacity ${platforms.has(p.id) ? "border-line-strong" : "border-line opacity-40"}`}>
              <PlatformMark id={p.id} />
            </button>
          ))}
          <Segmented label="Vista" value={view} onChange={setView} options={[{ value: "week", label: "Semana" }, { value: "month", label: "Mes" }]} />
        </div>
      </div>

      <Panel className="!p-0 overflow-hidden">
        <div className="grid grid-cols-7 border-b border-line">
          {WEEKDAYS_ES.map((w) => <div key={w} className="px-3 py-2 text-xs text-fog">{w}</div>)}
        </div>
        <div className="grid grid-cols-7">
          {days.map((d) => {
            const isToday = sameDay(d, today);
            const outside = view === "month" && d.getMonth() !== anchor.getMonth();
            const items = onDay(d);
            return (
              <div key={d.toISOString()} data-testid="cal-day" className={`border-r border-b border-line p-2 last:border-r-0 ${view === "week" ? "min-h-56" : "min-h-24"} ${outside ? "bg-coal-2/60" : ""}`}>
                <p className={`num inline-grid size-7 place-items-center rounded-full text-sm ${isToday ? "bg-teal font-semibold text-coal" : outside ? "text-fog/50" : "text-fog-2"}`}>{d.getDate()}</p>
                {items.map((p) => (
                  <button key={p.id} type="button" onClick={() => setOpenKey(p.id)} aria-label={`${p.title}, ${STATUS.find((x) => x.s === p.status)?.label ?? p.status}`} className="mt-1 flex w-full items-center gap-1.5 rounded bg-white/[0.07] px-1.5 py-1 text-left text-xs hover:bg-white/[0.14]">
                    <span className={`size-2 shrink-0 rounded-full ${STATUS.find((x) => x.s === p.status)?.cls ?? "bg-fog"}`} aria-hidden /><span className="truncate">{p.title}</span>
                  </button>
                ))}
              </div>
            );
          })}
        </div>
      </Panel>

      <div className="mt-4 flex flex-wrap gap-x-5 gap-y-2 text-xs text-fog">
        {STATUS.map((s) => <span key={s.s} className="inline-flex items-center gap-2"><span className={`size-2 rounded-full ${s.cls}`} />{s.label}</span>)}
        <span className="ml-auto">{pubs.length === 0 ? "Sin publicaciones todavía" : `${pubs.length} publicaciones`}</span>
      </div>
      {open && account && !editing && (
        <VideoViewer key={open.key} entry={open} account={account} position="" onClose={() => setOpenKey(null)} onDone={() => setOpenKey(null)} onEdit={() => setEditId(open.item!.id)} />
      )}
      {editing && (
        <ContentEditor item={editing} account={accounts.find((a) => a.id === editing.accountId)} publications={pubs}
          onClose={() => { setEditId(null); setOpenKey(null); }} onChange={() => void reload()} onPublications={() => void reload()}
          onArchived={() => { setEditId(null); setOpenKey(null); void reload(); }} />
      )}
    </>
  );
}
