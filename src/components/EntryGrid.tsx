import { useState } from "react";
import { Button } from "./ui/Button";
import { VideoThumb } from "./VideoThumb";
import { posterOf } from "./Folder3D";
import { VISIBILITY, fmtWhen, visibility, type Entry } from "../lib/library";
import type { Account } from "../lib/types";

const PAGE = 24;

/** Vídeos de una carpeta en miniaturas verticales. */
export function EntryGrid({ entries, account, accounts, onOpen, column }: { /** Vídeos de varias cuentas mezclados: cada uno dice de cuál es. */ accounts?: Account[]; /** Una sola columna: varios grupos pequeños se ponen uno al lado del otro. */ column?: boolean; entries: Entry[]; account: Account | undefined; onOpen: (e: Entry) => void }) {
  const [shown, setShown] = useState(PAGE);
  return (
    <>
      <ul className={column ? "space-y-6" : "grid grid-cols-2 gap-x-4 gap-y-6 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5"}>
        {entries.slice(0, shown).map((e) => {
          const owner = account ?? accounts?.find((a) => a.id === e.accountId);
          const at = e.pub?.publishedAt ?? e.pub?.scheduledAt;
          return (
            <li key={e.key} className="lift">
              <button type="button" onClick={() => onOpen(e)} className="tilt block w-full rounded-2xl text-left">
                <VideoThumb size="fill" title={e.title} niche={owner?.niche} platform={owner?.platform ?? "youtube"} thumbnailUrl={posterOf(e)} />
                <span className="mt-2.5 line-clamp-2 text-[15px] leading-snug font-medium text-paper">{e.title}</span>
                {!account && owner && <span className="mt-1 block truncate text-[13px] text-fog">{owner.name}</span>}
                {e.sending ? <span className="mt-1 block text-[13px] text-teal">Enviándose ahora</span> : e.problem ? <span className="mt-1 line-clamp-2 text-[13px] text-warn">{e.problem}</span> : at && <span className="mt-1 block text-[13px] text-fog-2">{fmtWhen(at)}</span>}
                {e.pub?.status === "published" && visibility(e.pub, owner) !== "public" && <span className="block text-[13px] text-warn">{VISIBILITY[visibility(e.pub, owner)]}</span>}
              </button>
            </li>
          );
        })}
      </ul>
      {entries.length > shown && <div className="mt-6 text-center"><Button onClick={() => setShown(shown + PAGE)}>Ver más ({entries.length - shown})</Button></div>}
    </>
  );
}
