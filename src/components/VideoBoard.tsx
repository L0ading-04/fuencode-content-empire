import { useState } from "react";
import { Film, Flame, Trophy } from "lucide-react";
import { Panel } from "./ui/Panel";
import { EmptyState } from "./ui/EmptyState";
import { PlatformMark } from "./ui/PlatformMark";
import { VideoThumb } from "./VideoThumb";
import { Avatar } from "./ui/Avatar";
import type { RankedVideo } from "../lib/money";
import type { Account } from "../lib/types";

import { fmtCompact } from "../lib/format";
import { VideoDetailPanel } from "./VideoDetailPanel";
export { fmtCompact };
const fmtDate = (iso: string | null) => (iso ? new Date(iso).toLocaleDateString("es-ES", { day: "numeric", month: "short" }) : "—");

const EMPTY = "Cuando conectes las redes (Fase 6) aparecerán aquí tus vídeos publicados con sus vistas. Para ver un ejemplo, activa el modo demo en el menú.";

/** Fila de un vídeo: posición, red, título, cuenta, vistas y señal de éxito. */
function VideoRow({ v, rank, account, onOpen }: { v: RankedVideo; rank?: number; account?: Account; onOpen: () => void }) {
  const hit = v.vsAccount >= 2;
  return (
    <li>
     <button type="button" onClick={onOpen} aria-label={`Ver detalle: ${v.publication.title}`} className="flex w-full items-center gap-3 rounded-xl px-2 py-2.5 text-left transition-colors hover:bg-white/[0.05] focus-visible:bg-white/[0.05]">
      {rank !== undefined && <span className={`num w-6 text-center font-display text-lg ${rank <= 3 ? "text-gold-2" : "text-fog"}`}>{rank}</span>}
      <VideoThumb title={v.publication.title} niche={account?.niche} platform={v.publication.platform} />
      <span className="min-w-0 flex-1">
        <span className="flex items-center gap-2">{account ? <Avatar size="xs" name={account.name} niche={account.niche} platform={account.platform} /> : <PlatformMark id={v.publication.platform} />}<span className="truncate text-paper">{v.publication.title}</span></span>
        <span className="block truncate text-xs text-fog">{account?.name ?? "Cuenta"} · {fmtDate(v.publication.publishedAt)} · {v.engagement}% interacción{v.retentionPct !== null ? ` · ${v.retentionPct}% visto` : ""}</span>
      </span>
      <span className="text-right">
        <span className="num block font-medium text-paper">{fmtCompact(v.views)}</span>
        <span className={`block text-xs ${hit ? "text-teal" : "text-fog"}`}>{hit ? <span className="inline-flex items-center gap-1"><Flame size={12} aria-hidden />×{v.vsAccount} su media</span> : "vistas"}</span>
      </span>
     </button>
    </li>
  );
}

export function TopVideos({ videos, accounts, limit = 5, title = "Vídeos que han triunfado" }: { videos: RankedVideo[]; accounts: Account[]; limit?: number; title?: string }) {
  const byId = new Map(accounts.map((a) => [a.id, a]));
  const [open, setOpen] = useState<RankedVideo | null>(null);
  return (
    <Panel title={title} meta={videos.length ? `${videos.length} vídeos publicados` : undefined}>
      {videos.length === 0 ? <EmptyState compact icon={Trophy} title="Sin vídeos publicados" body={EMPTY} /> : (
        <ol className="-mx-2">{videos.slice(0, limit).map((v, i) => <VideoRow key={v.publication.id} v={v} rank={i + 1} account={byId.get(v.publication.accountId)} onOpen={() => setOpen(v)} />)}</ol>
      )}
      {open && <VideoDetailPanel video={open} account={byId.get(open.publication.accountId)} onClose={() => setOpen(null)} />}
    </Panel>
  );
}

export function LatestVideos({ videos, accounts, limit = 5 }: { videos: RankedVideo[]; accounts: Account[]; limit?: number }) {
  const byId = new Map(accounts.map((a) => [a.id, a]));
  const [open, setOpen] = useState<RankedVideo | null>(null);
  const latest = [...videos].sort((a, b) => (b.publication.publishedAt ?? "").localeCompare(a.publication.publishedAt ?? "")).slice(0, limit);
  return (
    <Panel title="Últimos vídeos subidos">
      {latest.length === 0 ? <EmptyState compact icon={Film} title="Nada subido todavía" body={EMPTY} /> : (
        <ul className="-mx-2">{latest.map((v) => <VideoRow key={v.publication.id} v={v} account={byId.get(v.publication.accountId)} onOpen={() => setOpen(v)} />)}</ul>
      )}
      {open && <VideoDetailPanel video={open} account={byId.get(open.publication.accountId)} onClose={() => setOpen(null)} />}
    </Panel>
  );
}
