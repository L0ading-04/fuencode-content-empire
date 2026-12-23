// Lógica pura de la función automation (sin red ni base de datos).

const text = (v: unknown, max: number): string => (typeof v === "string" ? v.trim().slice(0, max) : "");
const count = (v: unknown): number | null => {
  if (v === undefined || v === null || v === "") return null;
  const n = Number(v);
  return Number.isSafeInteger(n) && n >= 0 ? n : null;
};

export async function sha256Hex(value: string): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value));
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

/** Id de un vídeo de YouTube a partir de su enlace; null si no es de YouTube. */
export function youtubeId(url: string | null): string | null {
  if (!url) return null;
  let u: URL;
  try { u = new URL(url); } catch { return null; }
  const host = u.hostname.replace(/^(www|m)\./, "");
  const id = host === "youtu.be" ? u.pathname.slice(1).split("/")[0]
    : host !== "youtube.com" ? null
    : u.pathname === "/watch" ? u.searchParams.get("v")
    : u.pathname.match(/^\/shorts\/([^/]+)/)?.[1];
  return id && /^[\w-]{11}$/.test(id) ? id : null;
}

export interface Draft { title: string; idea: string; script: string; prompts: string[] }

/** Lee el JSON que devuelve Claude (a veces dentro de ```json). Lanza un error si no sirve. */
export function parseDraft(raw: unknown): Draft {
  let v = raw;
  if (typeof v === "string") {
    const start = v.indexOf("{"), end = v.lastIndexOf("}");
    if (start < 0 || end < start) throw new Error("El borrador no contiene JSON");
    try { v = JSON.parse(v.slice(start, end + 1)); } catch { throw new Error("El borrador no es JSON válido"); }
  }
  const o = (v ?? {}) as Record<string, unknown>;
  const draft = {
    title: text(o.title, 140), idea: text(o.idea, 4000), script: text(o.script, 8000),
    prompts: Array.isArray(o.prompts) ? o.prompts.map((p) => text(p, 600)).filter(Boolean).slice(0, 20) : [],
  };
  if (!draft.title || !draft.script) throw new Error("Al borrador le falta el título o el guion");
  return draft;
}

type Stats = Record<string, string | boolean | undefined>;
interface YoutubeItem { id?: string; statistics?: Stats; snippet?: { publishedAt?: string }; status?: { privacyStatus?: string } }

/** Primer resultado de channels.list o videos.list. */
export function youtubeItem(response: unknown): YoutubeItem | null {
  const items = (response as { items?: YoutubeItem[] } | null)?.items;
  return Array.isArray(items) && items[0] ? items[0] : null;
}

export function channelMetrics(item: YoutubeItem) {
  const s = item.statistics ?? {};
  return { followers: s.hiddenSubscriberCount === true ? null : count(s.subscriberCount), views: count(s.viewCount) };
}

export function videoMetrics(item: YoutubeItem) {
  const s = item.statistics ?? {};
  return { views: count(s.viewCount), likes: count(s.likeCount), comments: count(s.commentCount) };
}
