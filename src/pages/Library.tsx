import { Link } from "react-router-dom";
import { ChevronRight, FolderPlus } from "lucide-react";
import { PageHeader } from "../components/ui/PageHeader";
import { EmptyState } from "../components/ui/EmptyState";
import { Folder3D, posterOf } from "../components/Folder3D";
import { VideoThumb } from "../components/VideoThumb";
import { folderColor, inFolder, sortFolders } from "../lib/library";
import { useLibrary } from "../lib/useLibrary";

/** Inicio: una carpeta por cuenta y, arriba, lo que espera aprobación. */
export default function Library() {
  const { accounts, entries, loading, error } = useLibrary();
  const pending = inFolder(entries, "review");
  const problems = entries.filter((e) => e.state === "scheduled" && e.problem);
  return (
    <>
      <PageHeader title="Carpetas" lead="Una por cuenta. El número rojo son los vídeos que esperan tu aprobación." actions={
        <Link to="/accounts" state={{ create: true }} className="inline-flex items-center gap-2 rounded-xl border border-white/15 bg-white/[0.06] px-3.5 py-2 text-sm hover:bg-white/10"><FolderPlus size={17} />Nueva carpeta</Link>
      } />
      {error && <p role="alert" className="mb-4 text-bad">{error}</p>}
      {pending.length > 0 && (
        <Link to="/por-aprobar" className="surface tilt mb-8 flex items-center gap-5 p-4 sm:p-5" data-tilt="3">
          <span className="flex shrink-0 -space-x-7" aria-hidden>
            {pending.slice(0, 3).map((e) => {
              const a = accounts.find((x) => x.id === e.accountId);
              return <VideoThumb key={e.key} size="md" title={e.title} niche={a?.niche} platform={a?.platform ?? "youtube"} thumbnailUrl={posterOf(e)} />;
            })}
          </span>
          <span className="min-w-0 flex-1">
            <span className="block font-display text-xl leading-tight">{pending.length === 1 ? "1 vídeo por aprobar" : `${pending.length} vídeos por aprobar`}</span>
            <span className="mt-1 block text-sm text-fog-2">Míralos y elige cuándo salen</span>
          </span>
          <ChevronRight className="shrink-0 text-fog-2" size={22} aria-hidden />
        </Link>
      )}
      {problems.length > 0 && <Link to="/programados" className="mb-8 block rounded-2xl border border-warn/40 bg-warn/10 px-4 py-3 text-warn">{problems.length === 1 ? "1 vídeo programado necesita" : `${problems.length} vídeos programados necesitan`} que lo revises</Link>}
      {accounts.length > 0 ? (
        <ul className="grid grid-cols-2 gap-x-5 gap-y-9 sm:grid-cols-3 sm:gap-x-8 xl:grid-cols-4">
          {sortFolders(accounts, entries).map((a) => <li key={a.id} className="animate-rise"><Folder3D account={a} color={folderColor(accounts, a.id)} entries={entries.filter((e) => e.accountId === a.id)} /></li>)}
        </ul>
      ) : !loading && !error && <EmptyState icon={FolderPlus} title="Todavía no hay carpetas" body="Crea una cuenta y tendrá aquí su carpeta." />}
    </>
  );
}
