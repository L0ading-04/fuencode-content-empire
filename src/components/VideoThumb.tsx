import { Coins, Eye, Landmark, Lightbulb, Plane, Play, Sparkles, type LucideIcon } from "lucide-react";
import type { PlatformId } from "../lib/platforms";

// Miniatura generada (sin imágenes externas): degradado "cinematográfico" estable por título,
// icono según el nicho y duración. Cuando la API dé la miniatura real, se mostrará esa.
const PALETTES = [
  ["#3a2a12", "#c9a45c", "#0f1114"], ["#0b3b3a", "#2dd4bf", "#0a0b0d"], ["#3b1a14", "#ef6b5b", "#0f1114"],
  ["#1d2a3a", "#7fb4e6", "#0a0b0d"], ["#2c2a10", "#e3c88f", "#0f1114"], ["#123024", "#5fd39a", "#0a0b0d"],
];
const ICONS: [RegExp, LucideIcon][] = [
  [/miste|ocult|terror|enigma/i, Eye], [/curios|dato|ciencia/i, Lightbulb], [/histor/i, Landmark],
  [/finan|dinero|millon|ahorro/i, Coins], [/viaj|turis/i, Plane],
];
const hash = (s: string) => { let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); return h >>> 0; };

export function VideoThumb({ title, niche, platform, thumbnailUrl, size = "sm" }: { title: string; niche?: string; platform: PlatformId; thumbnailUrl?: string | null; size?: "sm" | "md" }) {
  const h = hash(title);
  const [a, b, c] = PALETTES[h % PALETTES.length];
  const Icon = ICONS.find(([re]) => re.test(niche ?? ""))?.[1] ?? Sparkles;
  const dims = size === "md" ? "h-24 w-[68px]" : "h-14 w-10";
  return (
    <span className={`relative inline-block shrink-0 overflow-hidden rounded-lg border border-white/10 shadow-[0_6px_16px_-8px_rgb(0_0_0/0.8)] ${dims}`} aria-hidden>
      {thumbnailUrl ? <img src={thumbnailUrl} alt="" className="size-full object-cover" /> : (
        <span className="absolute inset-0" style={{ background: `radial-gradient(120% 80% at ${20 + (h % 60)}% 10%, ${b}cc, transparent 60%), linear-gradient(160deg, ${a}, ${c})` }}>
          <Icon className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 text-white/80" size={size === "md" ? 26 : 16} strokeWidth={1.5} />
          <span className="absolute inset-x-0 bottom-0 h-1/2 bg-gradient-to-t from-black/70 to-transparent" />
        </span>
      )}
      <Play className="absolute top-1 left-1 fill-white/90 text-white/90" size={size === "md" ? 12 : 8} />
      <span className="sr-only">{platform}</span>
    </span>
  );
}
