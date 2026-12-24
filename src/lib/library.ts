// Biblioteca: ordena piezas y publicaciones en carpetas por cuenta y estado. Lógica pura, sin red.
import type { Account, ContentItem, Publication } from "./types";

export type FolderState = "review" | "scheduled" | "published" | "draft";
export const FOLDER_STATES: { id: FolderState; label: string; one: string; empty: string }[] = [
  { id: "review", label: "Por aprobar", one: "por aprobar", empty: "No tienes nada pendiente de aprobar." },
  { id: "scheduled", label: "Programados", one: "programados", empty: "Los vídeos que apruebes esperan aquí su hora de publicación." },
  { id: "published", label: "Publicados", one: "publicados", empty: "Aquí llegan los vídeos cuando la red confirma que están publicados." },
  { id: "draft", label: "En preparación", one: "en preparación", empty: "Ideas y vídeos a medias, y los que pidas cambiar." },
];

export interface Entry {
  key: string;
  accountId: string;
  title: string;
  state: FolderState;
  item: ContentItem | null;
  pub: Publication | null;
  /** Aviso que necesita a Thomas. */
  problem: string | null;
  sortAt: string;
}

/** El publicador no saca vídeos con más de 2 horas de retraso, para que no salgan de golpe. */
export const LATE_MS = 2 * 3600_000;

/** Ruta de un archivo servido por el panel de la VPS; null si la app se ve fuera de él. */
export function panelUrl(file: string | null | undefined): string | null {
  if (!file || typeof location === "undefined" || !location.pathname.startsWith("/os/")) return null;
  return `/os/videos/${file}`;
}

function pubProblem(p: Publication, now: number): string | null {
  if (p.status === "failed") return p.error || "La red ha rechazado el vídeo";
  if (p.status === "scheduled" && p.scheduledAt && Date.parse(p.scheduledAt) < now - LATE_MS) return "Hora pasada: elige otra";
  return null;
}

export function buildEntries(items: ContentItem[], pubs: Publication[], now = Date.now()): Entry[] {
  const byItem = new Map(items.map((i) => [i.id, i]));
  const out: Entry[] = [];
  const covered = new Set<string>();
  for (const p of pubs) {
    const item = p.contentItemId ? byItem.get(p.contentItemId) ?? null : null;
    // Una pieza devuelta a edición manda sobre la programación antigua.
    if (item && item.status !== "approved" && p.status !== "published") continue;
    if (item) covered.add(item.id);
    const done = p.status === "published" || (p.status === "approved" && Boolean(p.externalUrl));
    out.push({ key: p.id, accountId: p.accountId, title: p.title, state: done ? "published" : "scheduled", item, pub: p, problem: pubProblem(p, now), sortAt: p.publishedAt ?? p.scheduledAt ?? "" });
  }
  for (const i of items) {
    if (covered.has(i.id) && i.status === "approved") continue;
    const hasVideo = Boolean(i.video || i.panel);
    const state: FolderState = i.status === "in_review" ? "review" : i.status === "approved" && hasVideo ? "scheduled" : "draft";
    const problem = i.status === "approved" ? (hasVideo ? "Sin hora: elige cuándo sale" : "Guion aprobado, falta el vídeo") : i.status === "rejected" ? "Pediste cambios" : null;
    out.push({ key: i.id, accountId: i.accountId, title: i.title, state, item: i, pub: null, problem, sortAt: i.updatedAt });
  }
  return out;
}

/** Entradas de una carpeta: lo programado por fecha ascendente; el resto, lo último primero. */
export function inFolder(entries: Entry[], state: FolderState, accountId?: string): Entry[] {
  const list = entries.filter((e) => e.state === state && (!accountId || e.accountId === accountId));
  return list.sort((a, b) => (state === "scheduled" ? a.sortAt.localeCompare(b.sortAt) : b.sortAt.localeCompare(a.sortAt)));
}

/** Primero las carpetas con algo por aprobar, luego las que tienen vídeos y al final las vacías. */
export function sortFolders(accounts: Account[], entries: Entry[]): Account[] {
  const n = (id: string, s?: FolderState) => entries.filter((e) => e.accountId === id && (!s || e.state === s)).length;
  const rank = (a: Account) => (n(a.id, "review") ? 0 : n(a.id) ? 1 : 2);
  return [...accounts].sort((a, b) => rank(a) - rank(b) || a.createdAt.localeCompare(b.createdAt));
}

/** Próximas 18:00 sin otro vídeo de la misma cuenta ese día. */
export function nextSlot(pubs: Publication[], accountId: string, now = new Date()): Date {
  const busy = new Set(pubs.filter((p) => p.accountId === accountId && p.scheduledAt && p.status !== "failed").map((p) => new Date(p.scheduledAt!).toDateString()));
  const d = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 18);
  while (d.getTime() < now.getTime() + 30 * 60_000 || busy.has(d.toDateString())) d.setDate(d.getDate() + 1);
  return d;
}

const two = (n: number) => String(n).padStart(2, "0");
/** Valor para <input type="datetime-local"> en la hora de este dispositivo. */
export const toLocalInput = (d: Date) => `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())}T${two(d.getHours())}:${two(d.getMinutes())}`;

export const fmtWhen = (iso: string) => new Date(iso).toLocaleString("es-ES", { weekday: "short", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });

const COLORS = ["#4aa3ff", "#ffb340", "#35c98f", "#ff7a66", "#35c4d7", "#d9b36a"];
/** Color de carpeta estable: por orden de creación de la cuenta. */
export function folderColor(accounts: Account[], id: string): string {
  const order = [...accounts].sort((a, b) => a.createdAt.localeCompare(b.createdAt) || a.id.localeCompare(b.id));
  return COLORS[Math.max(0, order.findIndex((a) => a.id === id)) % COLORS.length];
}
