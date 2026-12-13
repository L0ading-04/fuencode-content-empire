import { Film, Flame, Trophy } from "lucide-react";
import { Panel } from "./ui/Panel";
import { EmptyState } from "./ui/EmptyState";
import { PlatformMark } from "./ui/PlatformMark";
import { VideoThumb } from "./VideoThumb";
import { Avatar } from "./ui/Avatar";
import type { RankedVideo } from "../lib/money";
import type { Account } from "../lib/types";

export const fmtCompact = (n: number) => new Intl.NumberFormat("es-ES", { notation: "compact", maximumFractionDigits: 1 }).format(n);
const fmtDate = (iso: string | null) => (iso ? new Date(iso).toLocaleDateString("es-ES", { day: "numeric", month: "short" }) : "—");

const EMPTY = "Cuando conectes las redes (Fase 6) aparecerán aquí tus vídeos publicados con sus vistas. Para ver un ejemplo, activa el modo demo en el menú.";

/** Fila de un vídeo: posición, red, título, cuenta, vistas y señal de éxito. */
function VideoRow({ v, rank, account }: { v: RankedVideo; rank?: number; account?: Account }) {
  const hit = v.vsAccount >= 2;
  return (
    <li className="flex items-center gap-3 rounded-xl px-2 py-2.5 transition-colors hover:bg-white/[0.04]">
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
    </li>
  );
}

export function TopVideos({ videos, accounts, limit = 5, title = "Vídeos que han triunfado" }: { videos: RankedVideo[]; accounts: Account[]; limit?: number; title?: string }) {
  const byId = new Map(accounts.map((a) => [a.id, a]));
  return (
    <Panel title={title} meta={videos.length ? `${videos.length} vídeos publicados` : undefined}>
      {videos.length === 0 ? <EmptyState compact icon={Trophy} title="Sin vídeos publicados" body={EMPTY} /> : (
        <ol className="-mx-2">{videos.slice(0, limit).map((v, i) => <VideoRow key={v.publication.id} v={v} rank={i + 1} account={byId.get(v.publication.accountId)} />)}</ol>
      )}
    </Panel>
  );
}

export function LatestVideos({ videos, accounts, limit = 5 }: { videos: RankedVideo[]; accounts: Account[]; limit?: number }) {
  const byId = new Map(accounts.map((a) => [a.id, a]));
  const latest = [...videos].sort((a, b) => (b.publication.publishedAt ?? "").localeCompare(a.publication.publishedAt ?? "")).slice(0, limit);
  return (
    <Panel title="Últimos vídeos subidos">
      {latest.length === 0 ? <EmptyState compact icon={Film} title="Nada subido todavía" body={EMPTY} /> : (
        <ul className="-mx-2">{latest.map((v) => <VideoRow key={v.publication.id} v={v} account={byId.get(v.publication.accountId)} />)}</ul>
      )}
    </Panel>
  );
}
