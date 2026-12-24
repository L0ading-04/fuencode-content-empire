import { Link } from "react-router-dom";
import { ChevronRight, FolderCheck } from "lucide-react";
import { PageHeader } from "../components/ui/PageHeader";
import { EmptyState } from "../components/ui/EmptyState";
import { PlatformMark } from "../components/ui/PlatformMark";
import { EntryBrowser } from "../components/EntryBrowser";
import { FOLDER_STATES, inFolder, sortFolders, type FolderState } from "../lib/library";
import { useLibrary } from "../lib/useLibrary";

const LEAD: Partial<Record<FolderState, string>> = {
  review: "Abre un vídeo, míralo y apruébalo. Se publica solo a la hora que elijas.",
  scheduled: "Vídeos aprobados que esperan su hora.",
  published: "Lo que ya está en tus redes.",
};

/** Todos los vídeos de un estado, separados por cuenta. */
export default function Collection({ state }: { state: FolderState }) {
  const { accounts, entries, loading, error } = useLibrary();
  const meta = FOLDER_STATES.find((s) => s.id === state)!;
  const groups = sortFolders(accounts, entries).map((a) => ({
    accountId: a.id, entries: inFolder(entries, state, a.id),
    header: <h2 className="mb-4"><Link to={`/carpeta/${a.id}?ver=${state}`} className="flex max-w-full items-center gap-2 font-display text-base hover:text-gold-2 sm:text-lg"><PlatformMark id={a.platform} /><span className="truncate">{a.name}</span><ChevronRight size={18} className="shrink-0 text-fog" aria-hidden /></Link></h2>,
  })).filter((g) => g.entries.length);
  return (
    <>
      <PageHeader title={meta.label} lead={LEAD[state] ?? ""} />
      {error && <p role="alert" className="mb-4 text-bad">{error}</p>}
      {groups.length ? <EntryBrowser groups={groups} /> : !loading && !error && <EmptyState icon={FolderCheck} title={state === "review" ? "Todo al día" : "Nada por aquí"} body={meta.empty} />}
    </>
  );
}
