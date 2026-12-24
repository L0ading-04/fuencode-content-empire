import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { listAccounts, listContent, listPublications } from "./data";
import { useDemo } from "./demo";
import { buildEntries, type Entry } from "./library";
import type { Account, Publication } from "./types";

interface Library { accounts: Account[]; entries: Entry[]; pubs: Publication[]; loading: boolean; error: string | null; reload: () => Promise<void> }
const Ctx = createContext<Library | null>(null);

/** Carpetas compartidas por la barra lateral y las páginas; se refrescan al volver a la app. */
export function LibraryProvider({ children, refreshKey }: { children: ReactNode; refreshKey: string }) {
  const demo = useDemo();
  const [state, setState] = useState<Omit<Library, "reload">>({ accounts: [], entries: [], pubs: [], loading: true, error: null });
  const reload = useCallback(async () => {
    try {
      const [accounts, items, pubs] = await Promise.all([listAccounts(), listContent(), listPublications()]);
      setState({ accounts, entries: buildEntries(items, pubs), pubs, loading: false, error: null });
    } catch (e) {
      setState((s) => ({ ...s, loading: false, error: e instanceof Error ? e.message : "No se pudieron cargar tus carpetas" }));
    }
  }, []);
  useEffect(() => { void reload(); }, [reload, demo, refreshKey]);
  useEffect(() => {
    const onShow = () => { if (document.visibilityState === "visible") void reload(); };
    document.addEventListener("visibilitychange", onShow);
    return () => document.removeEventListener("visibilitychange", onShow);
  }, [reload]);
  const value = useMemo(() => ({ ...state, reload }), [state, reload]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useLibrary(): Library {
  const v = useContext(Ctx);
  if (!v) throw new Error("useLibrary necesita LibraryProvider");
  return v;
}
