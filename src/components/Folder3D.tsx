import { Link } from "react-router-dom";
import { VideoThumb } from "./VideoThumb";
import { PlatformMark } from "./ui/PlatformMark";
import { FOLDER_STATES, panelUrl, type Entry } from "../lib/library";
import { nicheIcon } from "../lib/visual";
import type { Account } from "../lib/types";

const POSES = [{ left: "8%", r: "-7deg", y: "0%" }, { left: "35%", r: "1.5deg", y: "-7%" }, { left: "61%", r: "8deg", y: "-1%" }];

export const posterOf = (e: Entry) => panelUrl(e.item?.panel?.poster);

/** Carpeta de una cuenta: se abre al pasar el ratón y enseña sus últimos vídeos. */
export function Folder3D({ account, entries, color }: { account: Account; entries: Entry[]; color: string }) {
  const Icon = nicheIcon(account.niche);
  const count = (s: string) => entries.filter((e) => e.state === s).length;
  const pending = count("review");
  const peek = [...entries].sort((a, b) => Number(b.state === "review") - Number(a.state === "review")).slice(0, 3);
  const poses = peek.length === 1 ? [POSES[1]] : POSES;
  const detail = FOLDER_STATES.filter((s) => s.id !== "review" && count(s.id)).map((s) => `${count(s.id)} ${s.one}`).join(" · ");
  return (
    <Link to={`/carpeta/${account.id}`} className="block rounded-2xl text-center" aria-label={`${account.name}: ${pending ? `${pending} por aprobar` : "nada por aprobar"}`}>
      <span className="folder" style={{ "--fc": color } as React.CSSProperties}>
        <span className="folder-back" />
        {peek.map((e, i) => {
          const p = poses[i];
          return <span key={e.key} className="folder-paper" style={{ left: p.left, "--r": p.r, "--y": p.y } as React.CSSProperties}><VideoThumb size="fill" title={e.title} niche={account.niche} platform={account.platform} thumbnailUrl={posterOf(e)} /></span>;
        })}
        <span className="folder-front grid place-items-center"><Icon className="size-[26%] text-white/85" strokeWidth={1.6} aria-hidden /></span>
        {pending > 0 && <span className="num top-0 right-0 z-10 grid h-7 min-w-7 translate-x-1 place-items-center rounded-full border-2 border-white/80 bg-[#ff3b30] px-1.5 text-sm font-semibold text-white" aria-hidden>{pending}</span>}
      </span>
      <span className="mt-3 flex items-center justify-center gap-2 font-semibold text-paper"><PlatformMark id={account.platform} /><span className="truncate">{account.name}</span></span>
      <span className={`mt-0.5 block text-[13px] ${pending ? "font-medium text-gold-2" : "text-fog-2"}`}>{pending ? `${pending} por aprobar` : detail || "Vacía"}</span>
    </Link>
  );
}
