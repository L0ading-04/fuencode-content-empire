// Edge Function: publica en la red lo que Thomas ha aprobado.
// - Si la cuenta tiene youtube_channel_id, lo sube directamente a YouTube; si no, pasa por Buffer.
// - La llama pg_cron (private.call_publisher) con una clave interna guardada en Vault, por eso verify_jwt = false.
// - Usa service_role, que salta RLS. Solo envía si hay aprobación positiva y la cuenta está conectada.
// - BUFFER_API_KEY, YOUTUBE_CLIENT_ID y YOUTUBE_CLIENT_SECRET son secretos de la función: no pasan por el navegador ni por la base de datos.
// - El GET es la vuelta de Google al dar permiso a un canal: solo vale con un `state` firmado aquí.
import { createClient } from "npm:@supabase/supabase-js@2.120.0";
import { type BufferPost, clean, lost, outcome, postInput, sameDay, videoBody, WINDOW_MS } from "./logic.ts";
import * as yt from "./youtube.ts";

declare const EdgeRuntime: { waitUntil(p: Promise<unknown>): void };

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });
const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false } });
const bufferKey = () => Deno.env.get("BUFFER_API_KEY")?.trim() ?? "";
const youtubeClient = (): yt.Client | null => {
  const id = Deno.env.get("YOUTUBE_CLIENT_ID")?.trim(), secret = Deno.env.get("YOUTUBE_CLIENT_SECRET")?.trim();
  return id && secret ? { id, secret } : null;
};
const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const redirect = `${Deno.env.get("SUPABASE_URL")}/functions/v1/publisher`;
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

function check(error: { message: string } | null) {
  if (error) throw new Error(error.message);
}

/** Error con un texto que Thomas puede leer en el panel. */
class Readable extends Error {}

async function buffer<T>(query: string, variables: Record<string, unknown> = {}): Promise<T> {
  const res = await fetch("https://api.buffer.com", {
    method: "POST", headers: { Authorization: `Bearer ${bufferKey()}`, "Content-Type": "application/json" },
    body: JSON.stringify({ query, variables }), signal: AbortSignal.timeout(30_000),
  });
  if (res.status === 401) throw new Readable("Buffer no reconoce la clave. Hay que crear otra.");
  const out = await res.json().catch(() => null) as { data?: T; errors?: { message: string }[] } | null;
  if (!res.ok || out?.errors?.length || !out?.data) throw new Error(`Buffer ${res.status}: ${out?.errors?.map((e) => e.message).join("; ") ?? "sin respuesta"}`);
  return out.data;
}

interface Org { id: string; channels: { id: string; name: string; service: string }[] }
async function organizations(): Promise<Org[]> {
  const { account } = await buffer<{ account: { organizations: { id: string }[] } }>("query { account { organizations { id } } }");
  const orgs: Org[] = [];
  for (const { id } of account.organizations) {
    const { channels } = await buffer<{ channels: Org["channels"] }>("query($i: ChannelsInput!) { channels(input: $i) { id name service } }", { i: { organizationId: id } });
    orgs.push({ id, channels });
  }
  return orgs;
}

const b64 = (s: string) => btoa(String.fromCharCode(...new TextEncoder().encode(s)));

/** Sube el vídeo a Buffer y espera a que esté listo. Devuelve el id del archivo. */
async function uploadVideo(path: string, organizationId: string): Promise<string> {
  const { data: file, error } = await db.storage.from("videos").download(path);
  if (error || !file) throw new Readable("No encuentro el archivo del vídeo. Vuelve a aprobarlo en el panel.");
  const res = await fetch("https://uploads.buffer.com/uploads", {
    method: "POST", body: file, signal: AbortSignal.timeout(90_000),
    headers: {
      Authorization: `Bearer ${bufferKey()}`, "Tus-Resumable": "1.0.0", "Content-Type": "application/offset+octet-stream",
      "Upload-Length": String(file.size), "Upload-Metadata": `filename ${b64(path.split("/").pop()!)},organizationId ${b64(organizationId)}`,
    },
  });
  if (res.status !== 201) throw new Error(`Subida a Buffer ${res.status}: ${(await res.text()).slice(0, 200)}`);
  const asset = await res.json() as { id: string; status: string };
  let status = asset.status;
  for (const wait of [5_000, 10_000, 15_000]) {
    if (status !== "processing") break;
    await sleep(wait);
    const { assets } = await buffer<{ assets: { edges: { node: { id: string; status: string } }[] } }>(
      "query($i: AssetsInput!) { assets(input: $i) { edges { node { id status } } } }", { i: { organizationId, ids: [asset.id] } });
    status = assets.edges.find((e) => e.node.id === asset.id)?.node.status ?? status;
  }
  if (status !== "ready") throw new Readable("Buffer no ha podido preparar el vídeo. Vuelve a programarlo.");
  return asset.id;
}

interface Pub {
  id: string; owner_id: string; account_id: string; title: string; claimed_at: string | null; buffer_post_id: string | null; external_id: string | null; privacy: string | null;
  account: { youtube_channel_id: string | null; buffer_channel_id: string | null; publish_privacy: string; publish_category: string };
  item: { status: string; assets: { description?: string; video?: { path?: string } } } | null;
}
const FIELDS = "id,owner_id,account_id,title,claimed_at,buffer_post_id,external_id,privacy,account:accounts!inner(youtube_channel_id,buffer_channel_id,publish_privacy,publish_category,connected),item:content_items!inner(status,assets),approval:approvals!inner(decision)";

async function finish(p: Pub, values: Record<string, unknown>, action: string, details: Record<string, unknown>) {
  check((await db.from("publications").update(values).eq("id", p.id).eq("status", "scheduled")).error);
  await db.from("audit_log").insert({ owner_id: p.owner_id, account_id: p.account_id, actor: "publisher", action, entity: "publication", entity_id: p.id, details });
}
/** Solo sale lo automático y lo semiautomático que Thomas ya ha confirmado. Lo manual, nunca. */
const READY = "publish_mode.eq.auto,and(publish_mode.eq.semi,confirmed_at.not.is.null)";
const fail = (p: Pub, error: string) => finish(p, { status: "failed", error }, "publication.failed", { error });

async function youtubeAccess(p: Pub): Promise<string> {
  const client = youtubeClient();
  if (!client) throw new Readable("Faltan las claves de la aplicación de Google.");
  const { data, error } = await db.rpc("youtube_token", { account: p.account_id });
  check(error);
  if (!data) throw new Readable("Este canal no ha dado permiso. Hay que volver a conectarlo.");
  return await yt.refresh(client, data as string);
}

async function sendYoutube(p: Pub) {
  let handedOver = false;
  try {
    const path = p.item?.assets.video?.path;
    if (!path) throw new Readable("Esta pieza no tiene vídeo. Vuelve a aprobarla en el panel.");
    if (!clean(p.title, 100)) throw new Readable("Falta el título del vídeo.");
    const access = await youtubeAccess(p);
    const { data: file, error } = await db.storage.from("videos").download(path);
    if (error || !file) throw new Readable("No encuentro el archivo del vídeo. Vuelve a aprobarlo en el panel.");
    const url = await yt.startUpload(access, videoBody({ title: p.title, description: p.item!.assets.description, privacy: p.account.publish_privacy, category: p.account.publish_category }), file.size);
    handedOver = true;
    const id = await yt.sendFile(url, file);
    check((await db.from("publications").update({ external_id: id }).eq("id", p.id)).error);
  } catch (e) {
    console.error("publisher.sendYoutube", p.id, (e as Error).message);
    if (e instanceof Readable || e instanceof yt.YoutubeError) return await fail(p, e.message);
    await fail(p, handedOver ? "Se cortó la subida a YouTube. Mira en YouTube Studio si está antes de repetir." : "No se pudo enviar a YouTube. Vuelve a programarlo.");
  }
}

async function confirmYoutube(p: Pub) {
  const now = Date.now(), id = p.external_id;
  if (!id) {
    if (lost(p.claimed_at!, now)) await fail(p, "El envío se cortó. Mira en YouTube Studio si está antes de repetir.");
    return;
  }
  const s = await yt.videoStatus(await youtubeAccess(p), id);
  const o = yt.videoOutcome(s, p.privacy ?? "private", now - Date.parse(p.claimed_at!), WINDOW_MS);
  if (o.kind === "failed") await fail(p, o.error);
  if (o.kind === "published") await finish(p, { status: "published", external_url: `https://www.youtube.com/watch?v=${id}`, published_at: new Date(now).toISOString(), error: null }, "publication.confirmed", { external_id: id });
}

async function send(p: Pub) {
  // Solo una ejecución se queda con la pieza: la otra no actualiza ninguna fila.
  const now = new Date().toISOString();
  const { data: mine, error } = await db.from("publications").update({ claimed_at: now, privacy: p.account.publish_privacy }).eq("id", p.id).eq("status", "scheduled").is("claimed_at", null).or(READY).select("id");
  check(error);
  if (!mine?.length) return;
  if (p.account.youtube_channel_id) return await sendYoutube(p);
  let handedOver = false;
  try {
    const channel = p.account.buffer_channel_id;
    const org = (await organizations()).find((o) => o.channels.some((c) => c.id === channel));
    if (!channel || !org) throw new Readable("Este canal ya no está conectado en Buffer. Vuelve a conectarlo.");
    const { data: others, error: e } = await db.from("publications").select("claimed_at").eq("account_id", p.account_id).neq("id", p.id).neq("status", "failed").not("claimed_at", "is", null).order("claimed_at", { ascending: false }).limit(1);
    check(e);
    if (others?.[0] && sameDay(others[0].claimed_at, now)) throw new Readable("Buffer gratis solo publica un Short al día por canal. Prográmalo para otro día.");
    const path = p.item?.assets.video?.path;
    if (!path) throw new Readable("Esta pieza no tiene vídeo. Vuelve a aprobarla en el panel.");
    if (!clean(p.title, 100)) throw new Readable("Falta el título del vídeo.");
    const assetId = await uploadVideo(path, org.id);
    const input = postInput({ title: p.title, description: p.item!.assets.description, channelId: channel, assetId, privacy: p.account.publish_privacy, category: p.account.publish_category });
    handedOver = true;
    const { createPost } = await buffer<{ createPost: { post?: { id: string }; message?: string } }>(
      "mutation($i: CreatePostInput!) { createPost(input: $i) { ... on PostActionSuccess { post { id } } ... on MutationError { message } } }", { i: input });
    if (!createPost.post) throw new Readable(`Buffer no lo aceptó: ${createPost.message ?? "sin detalle"}`.slice(0, 500));
    check((await db.from("publications").update({ buffer_post_id: createPost.post.id }).eq("id", p.id)).error);
  } catch (e) {
    console.error("publisher.send", p.id, (e as Error).message);
    if (e instanceof Readable) return await fail(p, e.message);
    // Si el fallo llega después de entregarlo, Buffer puede tenerlo: se avisa y no se repite.
    await fail(p, handedOver ? "Se cortó la conexión con Buffer. Mira en Buffer si se publicó antes de repetir." : "No se pudo enviar a Buffer. Vuelve a programarlo.");
  }
}

async function confirm(p: Pub) {
  const now = Date.now();
  if (!p.buffer_post_id && p.account.youtube_channel_id) return await confirmYoutube(p);
  if (!p.buffer_post_id) {
    if (lost(p.claimed_at!, now)) await fail(p, "El envío se cortó. Mira en Buffer si se publicó antes de repetir.");
    return;
  }
  const { post } = await buffer<{ post: BufferPost }>("query($i: PostInput!) { post(input: $i) { status sentAt externalLink error { message } } }", { i: { id: p.buffer_post_id } });
  const o = outcome(post, p.buffer_post_id, p.claimed_at!, now);
  if (o.kind === "failed") await fail(p, o.error);
  if (o.kind === "published") await finish(p, { status: "published", external_id: o.id, external_url: o.url, published_at: o.at, error: null }, "publication.confirmed", { external_id: o.id });
}

async function run() {
  const now = Date.now();
  const pending = await db.from("publications").select(FIELDS).eq("status", "scheduled").not("claimed_at", "is", null).limit(20);
  check(pending.error);
  for (const p of pending.data as unknown as Pub[]) await confirm(p).catch((e) => console.error("publisher.confirm", p.id, e.message));
  const due = await db.from("publications").select(FIELDS).eq("status", "scheduled").is("claimed_at", null).or(READY)
    .lte("scheduled_at", new Date(now).toISOString()).gte("scheduled_at", new Date(now - WINDOW_MS).toISOString())
    .eq("account.connected", true).eq("item.status", "approved").eq("approval.decision", "approved").order("scheduled_at").limit(1);
  check(due.error);
  const next = (due.data as unknown as Pub[])[0];
  if (next) await send(next);
}

/** Vuelta de Google: guarda el permiso del canal. No activa el envío, eso lo decide Thomas aparte. */
async function connectYoutube(url: URL): Promise<Response> {
  const text = (m: string, status = 200) => new Response(m, { status, headers: { "Content-Type": "text/plain; charset=utf-8" } });
  const client = youtubeClient();
  const account = await yt.readState(url.searchParams.get("state") ?? "", serviceKey, Date.now());
  if (!client || !account) return text("Este enlace no vale o ha caducado. Pide otro.", 400);
  const code = url.searchParams.get("code");
  if (!code) return text("No has dado el permiso. Puedes volver a abrir el enlace cuando quieras.", 400);
  try {
    const { access, refresh } = await yt.exchange(client, redirect, code);
    const channel = await yt.myChannel(access);
    check((await db.rpc("youtube_token_save", { account, channel: channel.id, token: refresh })).error);
    const { data: a } = await db.from("accounts").select("owner_id,name").eq("id", account).single();
    if (a) await db.from("audit_log").insert({ owner_id: a.owner_id, account_id: account, actor: "publisher", action: "youtube.authorized", entity: "account", entity_id: account, details: { channel: channel.id, title: channel.title } });
    return text(`Listo. El canal «${channel.title}» queda enlazado con la cuenta «${a?.name ?? ""}» de Empire. Todavía no se envía nada. Ya puedes cerrar esta página.`);
  } catch (e) {
    console.error("publisher.connect", (e as Error).message);
    return text(e instanceof yt.YoutubeError ? e.message : "No se ha podido guardar el permiso. Vuelve a abrir el enlace.", 502);
  }
}

Deno.serve(async (req) => {
  if (req.method === "GET") return await connectYoutube(new URL(req.url));
  if (req.method !== "POST") return json({ error: "Método no permitido" }, 405);
  const { data: ok } = await db.rpc("publisher_key_ok", { k: req.headers.get("x-publisher-key") ?? "" });
  if (ok !== true) return json({ error: "Clave no válida" }, 401);
  const { action, account } = await req.json().catch(() => ({})) as { action?: string; account?: string };
  // Enlace para que Thomas dé permiso a un canal. Sin cuenta, solo dice si están las claves.
  if (action === "youtube-link") {
    const client = youtubeClient();
    if (!client) return json({ error: "Faltan YOUTUBE_CLIENT_ID y YOUTUBE_CLIENT_SECRET" }, 503);
    return json({ redirect, link: account ? yt.consentUrl(client, redirect, await yt.makeState(account, serviceKey, Date.now())) : null });
  }
  // Comprueba la clave de Buffer sin publicar nada.
  if (action === "check") {
    if (!bufferKey()) return json({ error: "Falta BUFFER_API_KEY" }, 503);
    try { return json({ channels: (await organizations()).flatMap((o) => o.channels) }); } catch (e) { return json({ error: (e as Error).message }, 502); }
  }
  if (action !== "run") return json({ error: "Acción desconocida" }, 400);
  EdgeRuntime.waitUntil(run().catch((e) => console.error("publisher.run", e.message)));
  return json({ accepted: true }, 202);
});
