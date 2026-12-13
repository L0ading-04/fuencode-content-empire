import type { PlatformId } from "../../lib/platforms";
import { nicheIcon, paletteFor } from "../../lib/visual";

const RING: Record<PlatformId, string> = {
  instagram: "conic-gradient(from 210deg, #f58529, #dd2a7b, #f58529)",
  tiktok: "conic-gradient(from 210deg, #25f4ee, #fe2c55, #25f4ee)",
  youtube: "conic-gradient(from 210deg, #ff3d3d, #ff8a65, #ff3d3d)",
};
const SIZES = { xs: "size-7", sm: "size-10", md: "size-14", xl: "size-24 sm:size-28" } as const;
const ICON = { xs: 13, sm: 18, md: 24, xl: 44 } as const;

/**
 * Foto de perfil de la cuenta. Mientras no esté conectada a la red (Fase 6) se dibuja una
 * imagen generada con su nicho; cuando la API dé la foto real, se usa `src`.
 */
export function Avatar({ name, niche, platform, src, size = "sm", ring = true }: { name: string; niche?: string; platform: PlatformId; src?: string | null; size?: keyof typeof SIZES; ring?: boolean }) {
  const [a, b] = paletteFor(name);
  const Icon = nicheIcon(niche);
  return (
    <span className={`relative inline-grid shrink-0 place-items-center rounded-full ${SIZES[size]} ${ring ? "p-[2px]" : ""}`} style={ring ? { background: RING[platform] } : undefined} aria-hidden>
      <span className="grid size-full place-items-center overflow-hidden rounded-full border-2 border-coal" style={{ background: `radial-gradient(90% 90% at 30% 20%, ${a}, ${b} 75%)` }}>
        {src ? <img src={src} alt="" className="size-full object-cover" /> : <Icon size={ICON[size]} className="text-white/90 drop-shadow" strokeWidth={1.6} />}
      </span>
    </span>
  );
}
