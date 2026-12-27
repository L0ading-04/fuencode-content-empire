import { useState } from "react";
import { ContentEditor } from "./ContentEditor";
import { EntryGrid } from "./EntryGrid";
import { VideoViewer } from "./VideoViewer";
import { useLibrary } from "../lib/useLibrary";
import type { Entry } from "../lib/library";

/** Grupos de vídeos (de una cuenta, o de todas si no se dice cuál) con su vista rápida y su editor. El orden de los grupos es el de la vista rápida. */
export function EntryBrowser({ groups }: { groups: { accountId?: string; entries: Entry[]; header?: React.ReactNode }[] }) {
  const { accounts, entries: all, pubs, reload } = useLibrary();
  const [openKey, setOpenKey] = useState<string | null>(null);
  const [editId, setEditId] = useState<string | null>(null);
  const column = groups.length > 1 && groups.every((g) => g.accountId && g.entries.length <= 2);
  const flat = groups.flatMap((g) => g.entries);
  const i = flat.findIndex((e) => e.key === openKey);
  const open = flat[i];
  const account = accounts.find((a) => a.id === open?.accountId);
  const editing = all.find((e) => e.item?.id === editId)?.item;
  const after = flat[i + 1]?.key ?? flat[i - 1]?.key ?? null;

  return (
    <>
      <div className={column ? "grid grid-cols-2 gap-x-4 gap-y-10 sm:grid-cols-3 sm:gap-x-6 lg:grid-cols-4" : "space-y-10"}>
        {groups.map((g, n) => (
          <section key={g.accountId ?? n} className="min-w-0">
            {g.header}
            <EntryGrid column={column} entries={g.entries} account={accounts.find((a) => a.id === g.accountId)} accounts={accounts} onOpen={(e) => setOpenKey(e.key)} />
          </section>
        ))}
      </div>
      {open && account && !editing && (
        <VideoViewer key={open.key} entry={open} account={account} position={flat.length > 1 ? `${i + 1} de ${flat.length}` : ""}
          onPrev={i > 0 ? () => setOpenKey(flat[i - 1].key) : undefined} onNext={i < flat.length - 1 ? () => setOpenKey(flat[i + 1].key) : undefined}
          onClose={() => setOpenKey(null)} onDone={() => setOpenKey(open.state === "review" ? after : null)} onEdit={() => setEditId(open.item!.id)} />
      )}
      {editing && (
        <ContentEditor item={editing} account={accounts.find((a) => a.id === editing.accountId)} publications={pubs}
          onClose={() => { setEditId(null); setOpenKey(null); }} onChange={() => void reload()} onPublications={() => void reload()}
          onArchived={() => { setEditId(null); setOpenKey(null); void reload(); }} />
      )}
    </>
  );
}
