// Utilidades visuales compartidas: imágenes generadas (sin fotos externas) estables por texto.
import { BookHeart, Coins, Cpu, Eye, Hourglass, Landmark, Languages, Lightbulb, Plane, Sparkles, type LucideIcon } from "lucide-react";

export const hash = (s: string) => { let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); return h >>> 0; };

const NICHE_ICONS: [RegExp, LucideIcon][] = [
  [/dios|biblia|fe\b|espirit/i, BookHeart], [/estoic|filosof/i, Hourglass], [/ingl[eé]s|idioma/i, Languages], [/tecnolog|program|ciberseg/i, Cpu],
  [/miste|ocult|terror|enigma/i, Eye], [/curios|dato|ciencia/i, Lightbulb], [/histor/i, Landmark],
  [/finan|dinero|millon|ahorro/i, Coins], [/viaj|turis/i, Plane],
];
export const nicheIcon = (niche?: string): LucideIcon => NICHE_ICONS.find(([re]) => re.test(niche ?? ""))?.[1] ?? Sparkles;

/** Pares de colores para avatares y portadas (sin morados). */
export const AVATAR_PALETTES: [string, string][] = [
  ["#ff8a65", "#7a2e1a"], ["#2dd4bf", "#0b3b3a"], ["#fbbf24", "#6b3f06"], ["#5aa9ff", "#14304f"],
  ["#ef6b5b", "#4a1410"], ["#34d399", "#0b3a28"], ["#e3c88f", "#3a2a12"], ["#22d3ee", "#0c3440"],
];
export const paletteFor = (seed: string) => AVATAR_PALETTES[hash(seed) % AVATAR_PALETTES.length];
