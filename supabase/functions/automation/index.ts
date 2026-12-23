// Edge Function: puerta de entrada para los flujos de n8n.
// - Se autentica con una clave creada en Ajustes > Automatización (cabecera x-automation-key).
//   Por eso se despliega con verify_jwt = false: la comprobación se hace aquí.
// - Usa service_role, que salta RLS: TODAS las consultas filtran por el dueño de la clave.
// - Solo crea borradores y guarda métricas. No aprueba, no programa y no publica nada.
import { createClient } from "npm:@supabase/supabase-js@2.120.0";
import { channelMetrics, parseDraft, sha256Hex, videoMetrics, youtubeId, youtubeItem } from "./logic.ts";
import { costOf, type Usage } from "./prices.ts";

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });

const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false } });

/** Tope diario de los guiones automáticos y máximo de piezas sin revisar por cuenta. */
const DAILY_CAP_USD = 0.5;
const MAX_PENDING = 5;
const COST_LABEL = "Guion automático";

const today = () => new Date().toISOString().slice(0, 10);

function check(error: { message: string } | null) {
  if (error) throw new Error(error.message);
}

async function ownAccount(owner: string, id: unknown) {
  if (typeof id !== "string") return null;
  const { data } = await db.from("accounts").select("id,name").eq("owner_id", owner).eq("id", id).maybeSingle();
  return data;
}

/** Cuentas activas que necesitan un guion hoy, con sus últimos títulos para no repetir. */
async function draftJobs(owner: string) {
  const { data: spent, error: e1 } = await db.from("costs").select("amount_usd").eq("owner_id", owner).eq("occurred_on", today()).like("description", `${COST_LABEL}%`);
  check(e1);
  if ((spent ?? []).reduce((s, c) => s + Number(c.amount_usd), 0) >= DAILY_CAP_USD) return [];
  const { data: accounts, error: e2 } = await db.from("accounts").select("id,name,platform,niche,language,audience,strategy").eq("owner_id", owner).eq("status", "active").order("created_at");
  check(e2);
  const jobs = [];
  for (const a of accounts ?? []) {
    const { data: items, error } = await db.from("content_items").select("title,status").eq("owner_id", owner).eq("account_id", a.id).order("created_at", { ascending: false }).limit(40);
    check(error);
    if ((items ?? []).filter((i) => i.status === "in_progress").length >= MAX_PENDING) continue;
    jobs.push({ accountId: a.id, name: a.name, platform: a.platform, niche: a.niche, language: a.language, audience: a.audience, strategy: a.strategy, recentTitles: (items ?? []).map((i) => i.title) });
  }
  return jobs;
}

/** Consultas que n8n debe hacer a la API de YouTube: un canal por cuenta y un vídeo por enlace. */
async function youtubeJobs(owner: string) {
  const [accounts, pubs] = await Promise.all([
    db.from("accounts").select("id,handle").eq("owner_id", owner).eq("platform", "youtube").eq("status", "active").neq("handle", ""),
    db.from("publications").select("id,external_url").eq("owner_id", owner).eq("platform", "youtube").not("external_url", "is", null),
  ]);
  check(accounts.error); check(pubs.error);
  return [
    ...(accounts.data ?? []).map((a) => ({ kind: "channel", refId: a.id, resource: "channels", part: "statistics", param: "forHandle", value: `@${a.handle.replace(/^@/, "")}` })),
    ...(pubs.data ?? []).flatMap((p) => {
      const id = youtubeId(p.external_url);
      return id ? [{ kind: "video", refId: p.id, resource: "videos", part: "snippet,statistics,status", param: "id", value: id }] : [];
    }),
  ];
}

async function saveDraft(owner: string, body: Record<string, unknown>) {
  const account = await ownAccount(owner, body.accountId);
  if (!account) return json({ error: "Cuenta no encontrada" }, 404);
  // El coste se apunta aunque el borrador no sirva: Claude ya ha cobrado la respuesta.
  const usage = body.usage as Usage | undefined;
  if (usage && Number.isFinite(usage.input_tokens) && Number.isFinite(usage.output_tokens)) {
    const model = String(body.model ?? "");
    const { error } = await db.from("costs").insert({ owner_id: owner, account_id: account.id, category: "ai", description: `${COST_LABEL} (${model.slice(0, 60)})`, amount_usd: costOf(model, usage) });
    check(error);
  }
  let draft;
  try { draft = parseDraft(body.draft); } catch (e) { return json({ error: (e as Error).message }, 422); }
  const { data, error } = await db.from("content_items").insert({
    owner_id: owner, account_id: account.id, title: draft.title, idea: draft.idea, script: draft.script, visual_prompts: draft.prompts, stage: 7,
  }).select("id").single();
  check(error);
  await db.from("audit_log").insert({ owner_id: owner, account_id: account.id, actor: "n8n", action: "content.create", entity: "content", entity_id: data!.id, details: { title: draft.title } });
  return json({ saved: true, id: data!.id, title: draft.title, account: account.name });
}

/** Una foto por día y fuente: si el flujo se repite, sustituye la de hoy. */
async function saveMetric(owner: string, accountId: string, publicationId: string | null, values: Record<string, number | null>) {
  const day = today();
  let old = db.from("metrics").delete().eq("owner_id", owner).eq("account_id", accountId).eq("captured_on", day).eq("source", "youtube");
  old = publicationId ? old.eq("publication_id", publicationId) : old.is("publication_id", null);
  check((await old).error);
  const { error } = await db.from("metrics").insert({ owner_id: owner, account_id: accountId, publication_id: publicationId, captured_on: day, source: "youtube", ...values });
  check(error);
}

async function saveYoutube(owner: string, body: Record<string, unknown>) {
  const item = youtubeItem(body.response);
  if (body.kind === "channel") {
    const account = await ownAccount(owner, body.refId);
    if (!account) return json({ error: "Cuenta no encontrada" }, 404);
    if (!item) return json({ saved: false, reason: `YouTube no encuentra el canal de ${account.name}: revisa el usuario` });
    await saveMetric(owner, account.id, null, channelMetrics(item));
    return json({ saved: true });
  }
  if (body.kind === "video" && typeof body.refId === "string") {
    const { data: pub } = await db.from("publications").select("id,account_id,status,external_url").eq("owner_id", owner).eq("id", body.refId).maybeSingle();
    if (!pub) return json({ error: "Publicación no encontrada" }, 404);
    if (!item || item.id !== youtubeId(pub.external_url)) return json({ saved: false, reason: "YouTube no encuentra el vídeo o es privado" });
    // "Publicado" solo cuando YouTube confirma que el vídeo es público.
    if (pub.status !== "published") {
      if (item.status?.privacyStatus !== "public" || !item.snippet?.publishedAt) return json({ saved: false, reason: "El vídeo todavía no es público" });
      const { error } = await db.from("publications").update({ status: "published", external_id: item.id, published_at: item.snippet.publishedAt }).eq("id", pub.id).eq("owner_id", owner);
      check(error);
      await db.from("audit_log").insert({ owner_id: owner, account_id: pub.account_id, actor: "n8n", action: "publication.confirmed", entity: "publication", entity_id: pub.id, details: { external_id: item.id } });
    }
    await saveMetric(owner, pub.account_id, pub.id, videoMetrics(item));
    return json({ saved: true });
  }
  return json({ error: "kind debe ser channel o video" }, 400);
}

Deno.serve(async (req) => {
  if (req.method !== "POST") return json({ error: "Método no permitido" }, 405);
  const key = req.headers.get("x-automation-key") ?? "";
  if (!key.startsWith("fce_")) return json({ error: "Clave no válida" }, 401);
  const { data: owned } = await db.from("automation_keys").select("id,owner_id").eq("key_hash", await sha256Hex(key)).maybeSingle();
  if (!owned) return json({ error: "Clave no válida" }, 401);
  const owner = owned.owner_id as string;

  let body: Record<string, unknown>;
  try { body = await req.json(); } catch { return json({ error: "JSON inválido" }, 400); }
  try {
    await db.from("automation_keys").update({ last_used_at: new Date().toISOString() }).eq("id", owned.id);
    switch (body.action) {
      case "draft_jobs": return json({ jobs: await draftJobs(owner) });
      case "save_draft": return await saveDraft(owner, body);
      case "youtube_jobs": return json({ jobs: await youtubeJobs(owner) });
      case "save_youtube": return await saveYoutube(owner, body);
      default: return json({ error: "Acción desconocida" }, 400);
    }
  } catch (e) {
    console.error("automation:", (e as Error).message);
    return json({ error: "No se pudo guardar" }, 500);
  }
});
