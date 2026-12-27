import { useRef, useState } from "react";
import { Link, useParams, useSearchParams } from "react-router-dom";
import { CalendarCheck2, ChevronLeft, CircleCheckBig, Clock3, LineChart, PencilLine, SearchX, Upload, type LucideIcon } from "lucide-react";
import { EmptyState } from "../components/ui/EmptyState";
import { Badge } from "../components/ui/Badge";
import { Button } from "../components/ui/Button";
import { PlatformMark } from "../components/ui/PlatformMark";
import { EntryBrowser } from "../components/EntryBrowser";
import { createContent, sendToReview, uploadVideo } from "../lib/data";
import { FOLDER_STATES, inFolder, type FolderState } from "../lib/library";
import { useLibrary } from "../lib/useLibrary";

const ICONS: Record<FolderState, LucideIcon> = { review: Clock3, scheduled: CalendarCheck2, published: CircleCheckBig, draft: PencilLine };

/** Carpeta de una cuenta, con sus vídeos separados por estado. */
export default function Folder() {
  const { id = "" } = useParams();
  const [params, setParams] = useSearchParams();
  const { accounts, entries, loading, reload } = useLibrary();
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const account = accounts.find((a) => a.id === id);
  if (!account) return loading ? null : <EmptyState icon={SearchX} title="Carpeta no encontrada" body="Puede que hayas borrado esta cuenta." action={<Link to="/" className="text-gold hover:underline">Ver tus carpetas</Link>} />;

  const counts = FOLDER_STATES.map((s) => ({ ...s, n: inFolder(entries, s.id, id).length }));
  const asked = params.get("ver");
  const current = counts.find((s) => s.id === asked) ?? counts.find((s) => s.n > 0) ?? counts[0];
  const list = inFolder(entries, current.id, id);

  async function upload(file: File | undefined) {
    if (!file || busy) return;
    setBusy(true); setError(null);
    try {
      const item = await createContent(id, file.name.replace(/\.\w+$/, "").replace(/[-_]+/g, " ").slice(0, 100), "");
      await sendToReview(await uploadVideo(item, file));
      setParams({ ver: "review" }, { replace: true });
    } catch (e) { setError(e instanceof Error ? e.message : "No se pudo subir el vídeo"); }
    finally { await reload(); setBusy(false); if (input.current) input.current.value = ""; }
  }

  return (
    <>
      <Link to="/" className="-ml-1.5 inline-flex items-center gap-0.5 py-1 text-gold hover:text-gold-2"><ChevronLeft size={20} />Mis vídeos</Link>
      <header className="mt-1 mb-6 flex flex-wrap items-end justify-between gap-4 animate-rise">
        <div className="min-w-0">
          <h1 className="font-display text-[30px] leading-tight sm:text-[34px]">{account.name}</h1>
          <p className="mt-2 flex flex-wrap items-center gap-2 text-sm text-fog-2"><PlatformMark id={account.platform} withName /><Badge tone={account.connected ? "teal" : "warn"} dot>{account.connected ? "Conectada" : "Sin conectar"}</Badge>{account.connected && account.publishPrivacy && account.publishPrivacy !== "public" && <Badge tone="warn">{account.publishPrivacy === "private" ? "Publica en privado" : "Publica oculto"}</Badge>}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link to={`/accounts/${id}`} className="inline-flex items-center gap-2 rounded-xl border border-white/15 bg-white/[0.06] px-3.5 py-2 text-sm hover:bg-white/10"><LineChart size={16} />Resultados</Link>
          <input ref={input} type="file" accept="video/mp4,video/quicktime,video/webm" className="sr-only" tabIndex={-1} aria-label="Archivo de vídeo" onChange={(e) => void upload(e.target.files?.[0])} />
          <Button disabled={busy} onClick={() => input.current?.click()}><Upload size={16} />{busy ? "Subiendo…" : "Subir vídeo"}</Button>
        </div>
      </header>
      {error && <p role="alert" className="mb-4 text-bad">{error}</p>}

      <div role="tablist" aria-label="Carpetas de la cuenta" className="mb-8 grid grid-cols-2 gap-3 lg:grid-cols-4">
        {counts.map((s) => {
          const Icon = ICONS[s.id], active = s.id === current.id, alert = s.id === "review" && s.n > 0;
          return (
            <button key={s.id} type="button" role="tab" aria-selected={active} onClick={() => setParams({ ver: s.id }, { replace: true })}
              className={`tile flex flex-col gap-3 p-4 text-left transition-colors ${active ? "!border-white/40 !bg-white/[0.16]" : "hover:!bg-white/[0.09]"}`}>
              <span className="flex w-full items-center justify-between">
                <span className={`grid size-9 place-items-center rounded-full ${alert ? "bg-[#ff3b30] text-white" : "bg-white/12 text-paper"}`}><Icon size={18} aria-hidden /></span>
                <span className="num font-display text-2xl">{s.n}</span>
              </span>
              <span className="text-[15px] font-medium text-paper">{s.label}</span>
            </button>
          );
        })}
      </div>

      {list.length ? <EntryBrowser key={current.id} groups={[{ accountId: id, entries: list }]} /> : <EmptyState icon={ICONS[current.id]} title={current.label} body={current.empty} />}
    </>
  );
}
