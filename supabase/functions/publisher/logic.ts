// Lógica pura del publicador (sin red ni base de datos).

export const WINDOW_MS = 2 * 3600_000;
const LOST_MS = 15 * 60_000;
const NO_LINK_MS = 30 * 60_000;

/** Título y descripción que acepta YouTube: sin < ni >, 100 y 5.000 caracteres. */
export const clean = (v: unknown, max: number): string =>
  (typeof v === "string" ? [...v.replace(/[<>]/g, "").trim()].slice(0, max).join("") : "");

/** Id de un vídeo de YouTube a partir de su enlace; null si no es de YouTube. */
export function youtubeId(url: string | null | undefined): string | null {
  return url?.match(/^https?:\/\/(?:(?:www\.|m\.)?youtube\.com\/(?:watch\?(?:.*&)?v=|shorts\/)|youtu\.be\/)([\w-]{11})(?![\w-])/)?.[1] ?? null;
}

const day = (d: string | number) => new Date(d).toLocaleDateString("en-CA", { timeZone: "Europe/Madrid" });
/** El plan gratis de Buffer solo publica un Short al día por canal. */
export const sameDay = (a: string | number, b: string | number) => day(a) === day(b);

export function postInput(p: { title: string; description: unknown; channelId: string; assetId: string; privacy: string; category: string }) {
  return {
    channelId: p.channelId, text: clean(p.description, 5000), schedulingType: "automatic", mode: "shareNow", aiAssisted: true,
    assets: [{ video: { id: p.assetId } }],
    metadata: { youtube: { title: clean(p.title, 100), type: "short", privacy: p.privacy, categoryId: p.category, madeForKids: false, isAiGenerated: true } },
  };
}

/** Datos del vídeo para la API de YouTube. */
export const videoBody = (p: { title: string; description: unknown; privacy: string; category: string }) => ({
  snippet: { title: clean(p.title, 100), description: clean(p.description, 4900), categoryId: p.category },
  status: { privacyStatus: p.privacy, selfDeclaredMadeForKids: false, containsSyntheticMedia: true },
});

export interface BufferPost { status: string; sentAt: string | null; externalLink: string | null; error: { message: string } | null }
export type Outcome =
  | { kind: "wait" }
  | { kind: "failed"; error: string }
  | { kind: "published"; id: string; url: string | null; at: string };

/** Qué hacer con un envío ya entregado a Buffer. "Publicado" solo cuando Buffer lo confirma. */
export function outcome(post: BufferPost, postId: string, claimedAt: string, now: number): Outcome {
  const age = now - Date.parse(claimedAt);
  if (post.status === "error") return { kind: "failed", error: `YouTube no lo aceptó: ${post.error?.message ?? "sin detalle"}`.slice(0, 500) };
  if (post.status === "sent") {
    if (!post.externalLink && age < NO_LINK_MS) return { kind: "wait" };
    return { kind: "published", id: youtubeId(post.externalLink) ?? postId, url: post.externalLink, at: post.sentAt ?? new Date(now).toISOString() };
  }
  if (age > WINDOW_MS) return { kind: "failed", error: "Buffer lleva más de 2 horas sin publicarlo. Míralo en Buffer antes de repetir." };
  return { kind: "wait" };
}

/** Se cortó a medias y no sabemos si Buffer lo recibió: no se reintenta solo, para no duplicar. */
export const lost = (claimedAt: string, now: number) => now - Date.parse(claimedAt) > LOST_MS;
