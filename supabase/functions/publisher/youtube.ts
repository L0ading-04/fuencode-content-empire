// YouTube directo: permiso del canal, subida y estado. Sin base de datos; `fetch` se puede sustituir en las pruebas.

const SCOPES = "https://www.googleapis.com/auth/youtube.upload https://www.googleapis.com/auth/youtube.readonly";
const API = "https://www.googleapis.com/youtube/v3";
export const STATE_MS = 3 * 24 * 3600_000;

export interface Client { id: string; secret: string }

/** Error de Google con un texto que Thomas puede leer en el panel. */
export class YoutubeError extends Error {}

const hex = (b: ArrayBuffer) => [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, "0")).join("");
async function sign(text: string, key: string): Promise<string> {
  const k = await crypto.subtle.importKey("raw", new TextEncoder().encode(key), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  return hex(await crypto.subtle.sign("HMAC", k, new TextEncoder().encode(`youtube:${text}`)));
}

/** El `state` dice para qué cuenta es el permiso; va firmado y caduca. */
export async function makeState(account: string, key: string, now: number): Promise<string> {
  const body = `${account}.${now + STATE_MS}`;
  return `${body}.${await sign(body, key)}`;
}
export async function readState(state: string, key: string, now: number): Promise<string | null> {
  const [account, until, mac] = state.split(".");
  if (!account || !until || !mac || Number.isNaN(Number(until)) || Number(until) < now) return null;
  return (await sign(`${account}.${until}`, key)) === mac ? account : null;
}

export const consentUrl = (client: Client, redirect: string, state: string) =>
  `https://accounts.google.com/o/oauth2/v2/auth?${new URLSearchParams({
    client_id: client.id, redirect_uri: redirect, response_type: "code", scope: SCOPES,
    access_type: "offline", prompt: "consent select_account", state,
  })}`;

async function token(client: Client, params: Record<string, string>): Promise<{ access_token: string; refresh_token?: string; scope?: string }> {
  const res = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST", signal: AbortSignal.timeout(20_000),
    body: new URLSearchParams({ client_id: client.id, client_secret: client.secret, ...params }),
  });
  const out = await res.json().catch(() => null);
  if (out?.error === "invalid_grant") throw new YoutubeError("El permiso de YouTube ha caducado. Hay que volver a conectar el canal.");
  if (out?.error === "invalid_client") throw new YoutubeError("Google no reconoce las claves de la aplicación.");
  if (!res.ok || !out?.access_token) throw new Error(`Google ${res.status}: ${out?.error ?? "sin respuesta"}`);
  return out;
}

export async function exchange(client: Client, redirect: string, code: string): Promise<{ access: string; refresh: string }> {
  const t = await token(client, { grant_type: "authorization_code", code, redirect_uri: redirect });
  const granted = (t.scope ?? "").split(" ");
  if (!SCOPES.split(" ").every((s) => granted.includes(s))) throw new YoutubeError("Faltan permisos. Vuelve a abrir el enlace y marca las dos casillas.");
  if (!t.refresh_token) throw new YoutubeError("Google no ha dado un permiso duradero. Vuelve a abrir el enlace.");
  return { access: t.access_token, refresh: t.refresh_token };
}
export const refresh = async (client: Client, refreshToken: string) => (await token(client, { grant_type: "refresh_token", refresh_token: refreshToken })).access_token;

async function api<T>(access: string, path: string): Promise<T> {
  const res = await fetch(`${API}/${path}`, { headers: { Authorization: `Bearer ${access}` }, signal: AbortSignal.timeout(20_000) });
  const out = await res.json().catch(() => null);
  if (!res.ok || !out) throw new Error(`YouTube ${res.status}: ${out?.error?.message ?? "sin respuesta"}`);
  return out as T;
}

export async function myChannel(access: string): Promise<{ id: string; title: string }> {
  const { items } = await api<{ items?: { id: string; snippet: { title: string } }[] }>(access, "channels?part=snippet&mine=true");
  if (!items?.[0]) throw new YoutubeError("Esa cuenta de Google no tiene canal de YouTube. Vuelve a abrir el enlace y elige el canal.");
  return { id: items[0].id, title: items[0].snippet.title };
}

/** Primer paso: YouTube revisa los datos y da la dirección de subida. Aquí todavía no existe el vídeo. */
export async function startUpload(access: string, body: unknown, size: number): Promise<string> {
  const res = await fetch("https://www.googleapis.com/upload/youtube/v3/videos?uploadType=resumable&part=snippet,status", {
    method: "POST", body: JSON.stringify(body), signal: AbortSignal.timeout(30_000),
    headers: { Authorization: `Bearer ${access}`, "Content-Type": "application/json; charset=UTF-8", "X-Upload-Content-Type": "video/mp4", "X-Upload-Content-Length": String(size) },
  });
  const url = res.headers.get("location");
  if (res.ok && url) return url;
  const out = await res.json().catch(() => null);
  throw new YoutubeError(`YouTube no lo aceptó: ${out?.error?.message ?? `error ${res.status}`}`.slice(0, 500));
}

/** Segundo paso: envía el archivo. Desde aquí el vídeo puede existir aunque se corte la conexión. */
export async function sendFile(url: string, file: Blob): Promise<string> {
  const res = await fetch(url, { method: "PUT", body: file, headers: { "Content-Type": "video/mp4" }, signal: AbortSignal.timeout(100_000) });
  const out = await res.json().catch(() => null);
  if (!res.ok || !out?.id) throw new Error(`Subida a YouTube ${res.status}: ${out?.error?.message ?? "sin respuesta"}`);
  return out.id;
}

export interface VideoStatus { uploadStatus: string; privacyStatus: string; failureReason?: string; rejectionReason?: string }
export async function videoStatus(access: string, id: string): Promise<VideoStatus | null> {
  const { items } = await api<{ items?: { status: VideoStatus }[] }>(access, `videos?part=status&id=${encodeURIComponent(id)}`);
  return items?.[0]?.status ?? null;
}

/** "Publicado" solo cuando YouTube ha terminado de procesarlo con la privacidad pedida. */
export function videoOutcome(s: VideoStatus | null, wanted: string, ageMs: number, maxMs: number): { kind: "wait" | "published" } | { kind: "failed"; error: string } {
  if (s?.uploadStatus === "processed") {
    if (s.privacyStatus !== wanted) return { kind: "failed", error: `YouTube lo ha dejado en «${s.privacyStatus}», no en «${wanted}». Cámbialo en YouTube Studio.` };
    return { kind: "published" };
  }
  if (s && s.uploadStatus !== "uploaded") return { kind: "failed", error: `YouTube no lo aceptó: ${s.rejectionReason ?? s.failureReason ?? s.uploadStatus}` };
  if (ageMs > maxMs) return { kind: "failed", error: "YouTube lleva más de 2 horas sin terminar el vídeo. Míralo en YouTube Studio antes de repetir." };
  return { kind: "wait" };
}
