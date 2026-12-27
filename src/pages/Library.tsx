import { Link } from "react-router-dom";
import { ChevronRight, CircleCheckBig, FolderPlus } from "lucide-react";
import { PageHeader } from "../components/ui/PageHeader";
import { EmptyState } from "../components/ui/EmptyState";
import { EntryBrowser } from "../components/EntryBrowser";
import { Folder3D } from "../components/Folder3D";
import { folderColor, inFolder, sortFolders } from "../lib/library";
import { useLibrary } from "../lib/useLibrary";

/** Vídeos programados que se enseñan en el inicio antes de «Ver todos». */
const NEXT = 8;
const h2 = "font-display text-xl leading-tight text-paper sm:text-2xl";

/** Inicio: los vídeos que esperan aprobación, los próximos en salir y una carpeta por cuenta. */
export default function Library() {
  const { accounts, entries, loading, error } = useLibrary();
  const pending = inFolder(entries, "review");
  const scheduled = inFolder(entries, "scheduled");
  const problems = scheduled.filter((e) => e.problem);
  const ready = !loading && !error;
  const videos = [
    { entries: pending, header: <h2 className={`${h2} mb-4 flex items-center gap-2.5`}>Por aprobar<span className="num grid h-6 min-w-6 place-items-center rounded-full bg-[#ff3b30] px-1.5 font-sans text-sm font-semibold text-white">{pending.length}</span></h2> },
    { entries: scheduled.slice(0, NEXT), header: (
      <div className="mb-4 flex items-baseline justify-between gap-4">
        <h2 className={h2}>Próximos en salir</h2>
        <Link to="/programados" className="inline-flex shrink-0 items-center text-sm text-gold hover:text-gold-2">{scheduled.length > NEXT ? `Ver los ${scheduled.length}` : "Ver programados"}<ChevronRight size={16} aria-hidden /></Link>
      </div>
    ) },
  ].filter((g) => g.entries.length);
  return (
    <>
      <PageHeader title="Mis vídeos" lead="Toca un vídeo para verlo y aprobarlo, rechazarlo o cambiar su fecha." />
      {error && <p role="alert" className="mb-4 text-bad">{error}</p>}
      {ready && pending.length === 0 && accounts.length > 0 && (
        <p className="mb-8 flex items-center gap-3 rounded-2xl border border-white/10 bg-white/[0.04] px-4 py-3 text-paper"><CircleCheckBig size={20} className="shrink-0 text-gold" aria-hidden />No tienes vídeos por aprobar</p>
      )}
      {problems.length > 0 && <Link to="/programados" className="mb-8 block rounded-2xl border border-warn/40 bg-warn/10 px-4 py-3 text-warn">{problems.length === 1 ? "1 vídeo programado necesita" : `${problems.length} vídeos programados necesitan`} que lo revises</Link>}
      {videos.length > 0 && <EntryBrowser groups={videos} />}
      {accounts.length > 0 ? (
        <section className={videos.length ? "mt-14" : ""}>
          <div className="mb-6 flex items-center justify-between gap-4">
            <h2 className={h2}>Carpetas</h2>
            <Link to="/accounts" state={{ create: true }} className="inline-flex shrink-0 items-center gap-2 rounded-xl border border-white/15 bg-white/[0.06] px-3.5 py-2 text-sm hover:bg-white/10"><FolderPlus size={17} />Nueva carpeta</Link>
          </div>
          <ul className="grid grid-cols-2 gap-x-5 gap-y-9 sm:grid-cols-3 sm:gap-x-8 xl:grid-cols-4">
            {sortFolders(accounts, entries).map((a) => <li key={a.id} className="animate-rise"><Folder3D account={a} color={folderColor(accounts, a.id)} entries={entries.filter((e) => e.accountId === a.id)} /></li>)}
          </ul>
        </section>
      ) : ready && <EmptyState icon={FolderPlus} title="Todavía no hay carpetas" body="Crea una cuenta y tendrá aquí su carpeta." action={<Link to="/accounts" state={{ create: true }} className="text-gold hover:text-gold-2">Nueva carpeta</Link>} />}
    </>
  );
}
