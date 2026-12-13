import { platformById, type PlatformId } from "../../lib/platforms";

export function PlatformMark({ id, withName }: { id: PlatformId; withName?: boolean }) {
  const p = platformById(id);
  return (
    <span className="inline-flex items-center gap-2">
      <span
        className="grid size-6 place-items-center rounded-md font-mono text-[10px] font-medium text-coal"
        style={{ background: p.colorVar }}
        aria-hidden
      >
        {p.short}
      </span>
      {withName && <span>{p.name}</span>}
    </span>
  );
}
