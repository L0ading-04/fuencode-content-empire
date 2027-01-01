import { supabase, supabaseConfigured } from "./supabase";
import type { Account, AccountInput, AccountProposal, Agent, AgentMessage, AgentReply, AgentSpend, AgentTask, Approval, AuditEntry, AutomationKey, ContentItem, ContentPatch, ContentStatus, ContentVideo, PanelVideo, Cost, CostCategory, MetricSnapshot, Publication, PublishMode, Revenue, VideoDetail, VideoStat } from "./types";
import { DAY_TAKEN, dayTaken, panelUrl } from "./library";
import { AGENT_DEFAULT_MODEL } from "./models";
import { platformById, isPlatformUrl } from "./platforms";
import { DEMO_READONLY, demoData, demoVideoDetail, isDemo } from "./demo";

// Capa de datos única. Sin Supabase configurado devuelve listas vacías y la
// interfaz muestra estados vacíos. NUNCA devolver datos inventados.
export const dataSource = supabaseConfigured ? "supabase" : "none";

type Row = Record<string, unknown>;

export function rowToAccount(r: Row): Account {
  return {
    id: r.id as string,
    name: r.name as string,
    handle: (r.handle as string) ?? "",
    platform: r.platform as Account["platform"],
    niche: (r.niche as string) ?? "",
    language: (r.language as string) ?? "es",
    audience: (r.audience as string) ?? "",
    strategy: (r.strategy as string) ?? "",
    status: r.status as Account["status"],
    connected: Boolean(r.connected),
    publishPrivacy: (r.publish_privacy as Account["publishPrivacy"]) ?? "private",
    createdAt: r.created_at as string,
  };
}

export function accountToRow(a: AccountInput): Row {
  return {
    name: a.name.trim(),
    handle: a.handle.trim().replace(/^@/, ""),
    platform: a.platform,
    niche: a.niche.trim(),
    language: a.language,
    audience: a.audience.trim(),
    strategy: a.strategy.trim(),
    status: a.status,
  };
}

function db() {
  // En modo demo nada toca la base de datos: todas las escrituras se bloquean aquí.
  if (isDemo()) throw new Error(DEMO_READONLY);
  if (!supabase) throw new Error("Base de datos no configurada");
  return supabase;
}

function fail(error: { message: string } | null): void {
  if (error) throw new Error(error.message);
}

async function audit(action: string, entityId: string | null, accountId: string | null, details: Row = {}) {
  // Registro de acciones: si falla no bloquea la operación, pero se avisa en consola.
  const entity = action.split(".")[0];
  const { error } = await db().from("audit_log").insert({ actor: "user", action, entity, entity_id: entityId, account_id: accountId, details });
  if (error) console.error("audit_log:", error.message);
}

export async function listAccounts(): Promise<Account[]> {
  if (isDemo()) return demoData().accounts;
  if (!supabase) return [];
  const { data, error } = await supabase.from("accounts").select("*").order("created_at");
  fail(error);
  return (data ?? []).map(rowToAccount);
}

export async function getAccount(id: string): Promise<Account | null> {
  if (isDemo()) return demoData().accounts.find((a) => a.id === id) ?? null;
  if (!supabase) return null;
  const { data, error } = await supabase.from("accounts").select("*").eq("id", id).maybeSingle();
  // Un id con formato inválido devuelve error de Postgres: se trata como "no encontrada".
  if (error) return null;
  return data ? rowToAccount(data) : null;
}

export async function createAccount(input: AccountInput): Promise<Account> {
  const { data, error } = await db().from("accounts").insert(accountToRow(input)).select().single();
  fail(error);
  const acc = rowToAccount(data!);
  await audit("account.create", acc.id, acc.id, { name: acc.name, platform: acc.platform });
  return acc;
}

export async function updateAccount(id: string, input: AccountInput): Promise<Account> {
  const { data, error } = await db().from("accounts").update(accountToRow(input)).eq("id", id).select().single();
  fail(error);
  await audit("account.update", id, id);
  return rowToAccount(data!);
}

export async function deleteAccount(id: string, name: string): Promise<void> {
  const { error } = await db().from("accounts").delete().eq("id", id);
  fail(error);
  await audit("account.delete", id, null, { name });
}

export async function listAgentTasks(): Promise<AgentTask[]> {
  if (isDemo()) return demoData().tasks;
  if (!supabase) return [];
  const { data, error } = await supabase.from("agent_tasks").select("*").order("created_at", { ascending: false }).limit(200);
  fail(error);
  return (data ?? []).map((r) => ({
    id: r.id, accountId: r.account_id, agentId: r.agent_id, error: r.error, role: r.role, title: r.title, status: r.status,
    startedAt: r.started_at, finishedAt: r.finished_at, costUsd: Number(r.cost_usd),
  }));
}

export async function listPublications(): Promise<Publication[]> {
  if (isDemo()) return demoData().publications;
  if (!supabase) return [];
  const { data, error } = await supabase.from("publications").select("*").order("scheduled_at");
  fail(error);
  return (data ?? []).map((r) => ({
    id: r.id, accountId: r.account_id, platform: r.platform, title: r.title, status: r.status,
    scheduledAt: r.scheduled_at, publishedAt: r.published_at,
    contentItemId: r.content_item_id ?? null, approvalId: r.approval_id ?? null, externalUrl: r.external_url ?? null, error: r.error ?? null,
    claimedAt: r.claimed_at ?? null, privacy: r.privacy ?? null, mode: r.publish_mode ?? "auto", confirmedAt: r.confirmed_at ?? null,
  }));
}

// ---------------------------------------------------------------- Agentes

export function rowToAgent(r: Row): Agent {
  const mem = (r.memory ?? {}) as { notes?: Agent["notes"] };
  return {
    id: r.id as string,
    accountId: (r.account_id as string) ?? null,
    role: r.role as string,
    name: r.name as string,
    model: r.model as string,
    active: Boolean(r.active),
    budgetDailyUsd: Number(r.budget_daily_usd),
    budgetMonthlyUsd: Number(r.budget_monthly_usd),
    notes: Array.isArray(mem.notes) ? mem.notes : [],
  };
}

export async function listAgents(): Promise<Agent[]> {
  if (isDemo()) return demoData().agents;
  if (!supabase) return [];
  const { data, error } = await supabase.from("agents").select("*").order("created_at");
  fail(error);
  return (data ?? []).map(rowToAgent);
}

/** Agente responsable de la cuenta; se crea la primera vez (uno por cuenta). */
export async function getOrCreateAccountAgent(account: Account): Promise<Agent> {
  if (isDemo()) { const a = demoData().agents.find((x) => x.accountId === account.id); if (a) return a; throw new Error(DEMO_READONLY); }
  const q = () => db().from("agents").select("*").eq("account_id", account.id).eq("role", "account").maybeSingle();
  const { data, error } = await q();
  fail(error);
  if (data) return rowToAgent(data);
  const ins = await db().from("agents").insert({ account_id: account.id, role: "account", name: `Agente de ${account.name}`, model: AGENT_DEFAULT_MODEL, active: true }).select().single();
  if (ins.error) {
    // Otra pestaña pudo crearlo a la vez (índice único): se relee.
    const again = await q();
    if (again.data) return rowToAgent(again.data);
    fail(ins.error);
  }
  await audit("agent.create", ins.data!.id as string, account.id);
  return rowToAgent(ins.data!);
}

export async function updateAgent(id: string, patch: Partial<Pick<Agent, "model" | "active" | "budgetDailyUsd" | "budgetMonthlyUsd">>): Promise<Agent> {
  const row: Row = {};
  if (patch.model !== undefined) row.model = patch.model;
  if (patch.active !== undefined) row.active = patch.active;
  if (patch.budgetDailyUsd !== undefined) row.budget_daily_usd = patch.budgetDailyUsd;
  if (patch.budgetMonthlyUsd !== undefined) row.budget_monthly_usd = patch.budgetMonthlyUsd;
  const { data, error } = await db().from("agents").update(row).eq("id", id).select().single();
  fail(error);
  return rowToAgent(data!);
}

export async function getAgentSpend(agentId: string): Promise<AgentSpend> {
  if (isDemo()) { const acc = demoData().agents.find((a) => a.id === agentId)?.accountId; const ts = demoData().tasks.filter((t) => t.accountId === acc); const today = new Date().toISOString().slice(0, 10); const sumT = (xs: AgentTask[]) => Math.round(xs.reduce((s, t) => s + t.costUsd, 0) * 100) / 100; return { todayUsd: sumT(ts.filter((t) => (t.startedAt ?? "").startsWith(today))), monthUsd: sumT(ts) }; }
  const { data, error } = await db().rpc("agent_spend", { p_agent: agentId }).single<{ today_usd: number; month_usd: number }>();
  fail(error);
  return { todayUsd: Number(data?.today_usd ?? 0), monthUsd: Number(data?.month_usd ?? 0) };
}

export async function listAgentMessages(accountId: string): Promise<AgentMessage[]> {
  if (isDemo()) return demoData().messages[accountId] ?? [];
  if (!supabase) return [];
  const { data, error } = await supabase.from("agent_messages").select("id,role,content,cost_usd,created_at").eq("account_id", accountId).order("created_at").limit(200);
  fail(error);
  return (data ?? []).map((r) => ({ id: r.id, role: r.role, content: r.content, costUsd: Number(r.cost_usd), createdAt: r.created_at }));
}

/** Envía un mensaje al agente (Edge Function agent-chat). Lanza un error legible si falla. */
async function invoke<T>(fn: string, body: Record<string, unknown>): Promise<T> {
  const { data, error } = await db().functions.invoke(fn, { body });
  if (error) {
    let msg = error.message;
    const ctx = (error as { context?: Response }).context;
    if (ctx && typeof ctx.json === "function") {
      try { const j = await ctx.json(); if (j?.error) msg = j.error; } catch { /* mensaje genérico */ }
    }
    throw new Error(msg);
  }
  return data as T;
}

export async function sendAgentMessage(accountId: string, message: string): Promise<AgentReply> {
  return invoke<AgentReply>("agent-chat", { accountId, message });
}

/** El asistente propone cuentas a partir de un tema. No crea nada. */
export async function suggestAccounts(topic: string, platform: string | null, language: string): Promise<{ proposals: AccountProposal[]; costUsd: number }> {
  if (!topic.trim()) throw new Error("Escribe un tema");
  return invoke("account-wizard", { topic: topic.trim(), platform, language });
}

// ---------------------------------------------------------------------------
// Content Studio (Fase 5)

function rowToVideo(assets: unknown): ContentVideo | null {
  const v = (assets as { video?: Partial<ContentVideo> } | null)?.video;
  return v && typeof v.path === "string" ? { path: v.path, name: v.name ?? "vídeo", size: Number(v.size ?? 0) } : null;
}

const FILE = /^[\w-]+\.\w{2,4}$/;
function rowToPanel(assets: unknown): PanelVideo | null {
  const p = (assets as { panel?: Partial<PanelVideo> } | null)?.panel;
  return p && typeof p.file === "string" && FILE.test(p.file) ? { file: p.file, poster: typeof p.poster === "string" && FILE.test(p.poster) ? p.poster : null } : null;
}

export function rowToContent(r: Row): ContentItem {
  const prompts = Array.isArray(r.visual_prompts) ? (r.visual_prompts as unknown[]).filter((x): x is string => typeof x === "string") : [];
  return {
    id: r.id as string,
    accountId: r.account_id as string,
    title: r.title as string,
    stage: Number(r.stage),
    status: r.status as ContentStatus,
    idea: (r.idea as string) ?? "",
    script: (r.script as string) ?? "",
    visualPrompts: prompts,
    video: rowToVideo(r.assets),
    panel: rowToPanel(r.assets),
    description: ((r.assets as { description?: string } | null)?.description) ?? "",
    createdAt: r.created_at as string,
    updatedAt: r.updated_at as string,
  };
}

function contentPatchToRow(p: ContentPatch): Row {
  const row: Row = {};
  if (p.title !== undefined) row.title = p.title.trim();
  if (p.stage !== undefined) row.stage = Math.min(12, Math.max(1, Math.round(p.stage)));
  if (p.idea !== undefined) row.idea = p.idea;
  if (p.script !== undefined) row.script = p.script;
  if (p.visualPrompts !== undefined) row.visual_prompts = p.visualPrompts.map((x) => x.trim()).filter(Boolean);
  return row;
}

export async function listContent(): Promise<ContentItem[]> {
  if (isDemo()) return demoData().content;
  if (!supabase) return [];
  const { data, error } = await supabase.from("content_items").select("*").neq("status", "archived").order("updated_at", { ascending: false });
  fail(error);
  return (data ?? []).map(rowToContent);
}

export async function createContent(accountId: string, title: string, idea: string): Promise<ContentItem> {
  if (!title.trim()) throw new Error("Pon un título a la idea");
  const { data, error } = await db().from("content_items").insert({ account_id: accountId, title: title.trim(), idea, stage: 5 }).select().single();
  fail(error);
  await audit("content.create", data.id, accountId, { title: data.title });
  return rowToContent(data);
}

export async function updateContent(item: ContentItem, patch: ContentPatch): Promise<ContentItem> {
  const row = contentPatchToRow(patch);
  if (row.title === "") throw new Error("El título no puede quedar vacío");
  // Editar una pieza revisada o rechazada la devuelve a "en curso": hay que volver a aprobarla.
  if (item.status !== "in_progress") row.status = "in_progress";
  const { data, error } = await db().from("content_items").update(row).eq("id", item.id).select().single();
  fail(error);
  return rowToContent(data);
}

// ---------------------------------------------------------------- Vídeos

const VIDEO_TYPES: Record<string, string> = { "video/mp4": "mp4", "video/webm": "webm", "video/quicktime": "mov" };
export const MAX_VIDEO_MB = 50;

/** Sube el vídeo de una pieza al almacén privado y sustituye al anterior. */
export async function uploadVideo(item: ContentItem, file: File): Promise<ContentItem> {
  const client = db();
  const ext = VIDEO_TYPES[file.type];
  if (!ext) throw new Error("El vídeo tiene que ser MP4, MOV o WebM");
  if (file.size > MAX_VIDEO_MB * 1024 * 1024) throw new Error(`El vídeo supera los ${MAX_VIDEO_MB} MB`);
  const { data: auth } = await client.auth.getSession();
  if (!auth.session) throw new Error("Tu sesión ha caducado: vuelve a entrar");
  const path = `${auth.session.user.id}/${item.id}/${crypto.randomUUID()}.${ext}`;
  const { error: upErr } = await client.storage.from("videos").upload(path, file, { contentType: file.type });
  fail(upErr);
  const video: ContentVideo = { path, name: file.name, size: file.size };
  // Cambiar el vídeo de una pieza ya revisada obliga a aprobarla otra vez.
  const { data, error } = await client.from("content_items").update({ assets: { video, description: item.description ?? "" }, stage: Math.max(item.stage, 9), status: "in_progress" }).eq("id", item.id).select().single();
  if (error) {
    await client.storage.from("videos").remove([path]);
    fail(error);
  }
  if (item.video) await client.storage.from("videos").remove([item.video.path]);
  await audit("content.video", item.id, item.accountId, { name: file.name, size: file.size });
  return rowToContent(data!);
}

/** Enlace temporal (1 hora) para ver un vídeo privado. */
export async function videoUrl(video: ContentVideo): Promise<string> {
  const { data, error } = await db().storage.from("videos").createSignedUrl(video.path, 3600);
  fail(error);
  return data!.signedUrl;
}

export async function sendToReview(item: ContentItem): Promise<ContentItem> {
  if (!item.script.trim() && !item.video && !item.panel) throw new Error("Escribe el guion o sube el vídeo antes de enviarlo a revisión");
  const { data, error } = await db().from("content_items").update({ status: "in_review", stage: Math.max(item.stage, 11) }).eq("id", item.id).select().single();
  fail(error);
  await audit("content.review", item.id, item.accountId, { title: item.title });
  return rowToContent(data);
}

/** Decisión humana registrada en `approvals`. Nada se programa sin una aprobación. */
export async function decideContent(item: ContentItem, decision: Approval["decision"], note: string): Promise<ContentItem> {
  if (item.status !== "in_review") throw new Error("Solo se puede decidir sobre piezas en revisión");
  const { error: aErr } = await db().from("approvals").insert({ content_item_id: item.id, decision, note: note.trim() || null });
  fail(aErr);
  const patch = decision === "approved" ? { status: "approved", stage: 12 } : { status: "rejected" };
  const { data, error } = await db().from("content_items").update(patch).eq("id", item.id).select().single();
  fail(error);
  await audit(`content.${decision}`, item.id, item.accountId, { title: item.title, note });
  return rowToContent(data);
}

export const MAX_TITLE = 100;
export const MAX_DESCRIPTION = 5000;
/** Las redes rechazan < y >, y cortan los textos largos. */
export const cleanText = (s: string, max: number) => s.replace(/[<>]/g, "").trim().slice(0, max).trim();

/** Lleva al almacén privado la copia que sirve el panel; sin eso el servidor no podría publicarla. */
async function storePanelVideo(item: ContentItem): Promise<ContentVideo | null> {
  if (item.video || !item.panel) return item.video;
  const url = panelUrl(item.panel.file);
  if (!url) throw new Error("Este vídeo solo está en tu panel: ábrelo en panel.fuencode.tech para aprobarlo");
  const res = await fetch(url);
  const blob = res.ok ? await res.blob() : null;
  if (!blob || blob.type !== "video/mp4") throw new Error("El panel no ha podido leer el vídeo. Recarga la página y vuelve a intentarlo");
  if (blob.size > MAX_VIDEO_MB * 1024 * 1024) throw new Error(`El vídeo supera los ${MAX_VIDEO_MB} MB`);
  const { data: auth } = await db().auth.getSession();
  if (!auth.session) throw new Error("Tu sesión ha caducado: vuelve a entrar");
  const path = `${auth.session.user.id}/${item.id}/${crypto.randomUUID()}.mp4`;
  const { error } = await db().storage.from("videos").upload(path, blob, { contentType: "video/mp4" });
  fail(error);
  return { path, name: item.panel.file, size: blob.size };
}

/** Aprueba un vídeo y lo deja programado con su título y descripción definitivos. */
export async function approveVideo(item: ContentItem, account: Account, v: { title: string; description: string; when: Date; mode: PublishMode }): Promise<void> {
  if (item.status !== "in_review") throw new Error("Solo se puede decidir sobre piezas en revisión");
  const title = cleanText(v.title, MAX_TITLE), description = cleanText(v.description, MAX_DESCRIPTION);
  if (!title) throw new Error("El título no puede quedar vacío");
  if (Number.isNaN(v.when.getTime()) || v.when.getTime() < Date.now()) throw new Error("Elige una fecha y hora futuras");
  db(); // en modo demo se detiene aquí
  await assertFreeDay(account, v.when);
  const video = await storePanelVideo(item);
  if (!video) throw new Error("Esta pieza todavía no tiene vídeo");
  const { data, error } = await db().from("content_items").update({ title, assets: { video, description, ...(item.panel ? { panel: item.panel } : {}) } }).eq("id", item.id).select().single();
  if (error) {
    if (!item.video) await db().storage.from("videos").remove([video.path]);
    fail(error);
  }
  await schedulePublication(await decideContent(rowToContent(data!), "approved", ""), account, v.when, v.mode);
}

/** Cambia la hora o el modo de una publicación pendiente; si había fallado, crea un intento nuevo. */
export async function reschedule(pub: Publication, item: ContentItem, account: Account, when: Date, mode: PublishMode = pub.mode ?? "auto"): Promise<void> {
  if (Number.isNaN(when.getTime()) || when.getTime() < Date.now()) throw new Error("Elige una fecha y hora futuras");
  if (pub.status === "failed") {
    await schedulePublication(item, account, when, mode);
    await cancelPublication(pub);
    return;
  }
  await assertFreeDay(account, when, pub.id);
  const { data, error } = await db().from("publications").update({ scheduled_at: when.toISOString(), publish_mode: mode, confirmed_at: null }).eq("id", pub.id).eq("status", "scheduled").is("claimed_at", null).select();
  fail(error);
  if (!data?.length) throw new Error(SENDING);
  await audit("publication.reschedule", pub.id, pub.accountId, { title: pub.title, scheduled_at: when.toISOString(), mode });
}

/** El toque que espera un envío semiautomático: el publicador lo recoge en los minutos siguientes. */
export async function publishNow(pub: Publication, account: Account): Promise<void> {
  if (pub.mode !== "semi") throw new Error("Solo los vídeos semiautomáticos se publican con este botón");
  if (!account.connected) throw new Error(`${account.name} aún no está conectada: el vídeo no saldría`);
  const now = new Date();
  await assertFreeDay(account, now, pub.id);
  const { data, error } = await db().from("publications").update({ scheduled_at: now.toISOString(), confirmed_at: now.toISOString() }).eq("id", pub.id).eq("status", "scheduled").eq("publish_mode", "semi").is("claimed_at", null).select();
  fail(error);
  if (!data?.length) throw new Error(SENDING);
  await audit("publication.confirm", pub.id, pub.accountId, { title: pub.title });
}

export async function latestApproval(itemId: string): Promise<Approval | null> {
  if (isDemo()) return null;
  const { data, error } = await db().from("approvals").select("*").eq("content_item_id", itemId).order("decided_at", { ascending: false }).limit(1);
  fail(error);
  const r = data?.[0];
  return r ? { id: r.id, contentItemId: r.content_item_id, decision: r.decision, note: r.note ?? "", decidedAt: r.decided_at } : null;
}

export async function archiveContent(item: ContentItem): Promise<void> {
  const { error } = await db().from("content_items").update({ status: "archived" }).eq("id", item.id);
  fail(error);
  await audit("content.archive", item.id, item.accountId, { title: item.title });
}

/** Se comprueba con datos recién leídos: otra pestaña puede haber ocupado el día. */
async function assertFreeDay(account: Account, when: Date, exceptId?: string) {
  if (dayTaken(await listPublications(), account, when, exceptId)) throw new Error(DAY_TAKEN);
}
const SENDING = "Este vídeo ya se está enviando a la red: espera a que termine";

/**
 * Programa una pieza aprobada. Queda en el calendario como "programada"; la
 * publicación real la hará el servidor cuando la cuenta esté conectada (Fase 6).
 */
export async function schedulePublication(item: ContentItem, account: Account, when: Date, mode: PublishMode = "auto"): Promise<Publication> {
  if (item.status !== "approved") throw new Error("Solo se pueden programar piezas aprobadas");
  if (Number.isNaN(when.getTime()) || when.getTime() < Date.now()) throw new Error("Elige una fecha y hora futuras");
  await assertFreeDay(account, when);
  const approval = await latestApproval(item.id);
  if (!approval || approval.decision !== "approved") throw new Error("Esta pieza no tiene una aprobación válida");
  const { data, error } = await db().from("publications").insert({
    account_id: item.accountId, content_item_id: item.id, approval_id: approval.id,
    platform: account.platform, title: item.title, status: "scheduled", scheduled_at: when.toISOString(), publish_mode: mode,
  }).select().single();
  fail(error);
  await audit("publication.schedule", data.id, item.accountId, { title: item.title, scheduled_at: data.scheduled_at, mode });
  return {
    id: data.id, accountId: data.account_id, platform: data.platform, title: data.title, status: data.status,
    scheduledAt: data.scheduled_at, publishedAt: data.published_at, contentItemId: data.content_item_id, approvalId: data.approval_id, mode,
  };
}

/**
 * Enlaza una pieza aprobada con el vídeo que Thomas ha subido a mano a la red.
 * No la marca como publicada: eso lo hace el servidor cuando la API lo confirma.
 */
export async function linkPublication(item: ContentItem, account: Account, scheduled: Publication | undefined, url: string): Promise<Publication> {
  if (item.status !== "approved") throw new Error("Solo se pueden enlazar piezas aprobadas");
  const link = url.trim();
  if (!isPlatformUrl(account.platform, link)) throw new Error(`Pega el enlace del vídeo en ${platformById(account.platform).name}`);
  let row: Row;
  if (scheduled) {
    const { data, error } = await db().from("publications").update({ external_url: link, status: "approved", error: null }).eq("id", scheduled.id).or("claimed_at.is.null,status.neq.scheduled").select();
    fail(error);
    if (!data?.length) throw new Error(SENDING);
    row = data[0]; // fuera de la cola: el publicador ya no lo envía
  } else {
    const approval = await latestApproval(item.id);
    if (!approval || approval.decision !== "approved") throw new Error("Esta pieza no tiene una aprobación válida");
    const { data, error } = await db().from("publications").insert({
      account_id: item.accountId, content_item_id: item.id, approval_id: approval.id,
      platform: account.platform, title: item.title, status: "approved", external_url: link,
    }).select().single();
    fail(error); row = data!;
  }
  await audit("publication.link", row.id as string, item.accountId, { title: item.title, url: link });
  return {
    id: row.id as string, accountId: item.accountId, platform: account.platform, title: row.title as string, status: row.status as Publication["status"],
    scheduledAt: (row.scheduled_at as string) ?? null, publishedAt: (row.published_at as string) ?? null,
    contentItemId: item.id, approvalId: row.approval_id as string, externalUrl: link,
  };
}

export async function cancelPublication(pub: Publication): Promise<void> {
  if (pub.status === "published") throw new Error("Una publicación ya publicada no se puede cancelar desde aquí");
  // La reserva del publicador se comprueba en la misma orden: puede llegar entre que se pinta y se pulsa.
  const { data, error } = await db().from("publications").delete().eq("id", pub.id).or("claimed_at.is.null,status.neq.scheduled").select("id");
  fail(error);
  if (!data?.length) throw new Error(SENDING);
  await audit("publication.cancel", pub.id, pub.accountId, { title: pub.title });
}

// ---------------------------------------------------------------------------
// Ingresos, costes, métricas y actividad (Fase 7)

const num = (v: unknown): number | null => (v === null || v === undefined ? null : Number(v));
const isDay = (d: string) => /^\d{4}-\d{2}-\d{2}$/.test(d);

function checkAmount(amount: number) {
  if (!Number.isFinite(amount) || amount <= 0) throw new Error("El importe debe ser mayor que 0");
  if (amount > 1_000_000) throw new Error("Importe demasiado alto: revisa la cifra");
}

export async function listCosts(): Promise<Cost[]> {
  if (isDemo()) return demoData().costs;
  if (!supabase) return [];
  const { data, error } = await supabase.from("costs").select("*").order("occurred_on", { ascending: false });
  fail(error);
  return (data ?? []).map((r) => ({
    id: r.id, accountId: r.account_id, agentTaskId: r.agent_task_id, category: r.category,
    description: r.description, amountUsd: Number(r.amount_usd), occurredOn: r.occurred_on,
  }));
}

/** Gasto manual (herramientas, voz, vídeo...). El coste de IA lo registra el agente solo. */
export async function addCost(input: { accountId: string | null; category: Exclude<CostCategory, "ai">; description: string; amountUsd: number; occurredOn: string }): Promise<Cost> {
  checkAmount(input.amountUsd);
  if (!input.description.trim()) throw new Error("Describe el gasto");
  if (!isDay(input.occurredOn)) throw new Error("Fecha no válida");
  const { data, error } = await db().from("costs").insert({
    account_id: input.accountId, category: input.category, description: input.description.trim(),
    amount_usd: input.amountUsd, occurred_on: input.occurredOn,
  }).select().single();
  fail(error);
  await audit("cost.create", data.id, input.accountId, { amount_usd: input.amountUsd, description: input.description });
  return { id: data.id, accountId: data.account_id, agentTaskId: null, category: data.category, description: data.description, amountUsd: Number(data.amount_usd), occurredOn: data.occurred_on };
}

export async function deleteCost(c: Cost): Promise<void> {
  if (c.agentTaskId) throw new Error("Los costes de los agentes se registran solos y no se borran");
  const { error } = await db().from("costs").delete().eq("id", c.id);
  fail(error);
  await audit("cost.delete", c.id, c.accountId, { amount_usd: c.amountUsd, description: c.description });
}

export async function listRevenues(): Promise<Revenue[]> {
  if (isDemo()) return demoData().revenues;
  if (!supabase) return [];
  const { data, error } = await supabase.from("revenues").select("*").order("occurred_on", { ascending: false });
  fail(error);
  return (data ?? []).map((r) => ({ id: r.id, accountId: r.account_id, source: r.source, amountUsd: Number(r.amount_usd), occurredOn: r.occurred_on }));
}

export async function addRevenue(input: { accountId: string; source: string; amountUsd: number; occurredOn: string }): Promise<Revenue> {
  checkAmount(input.amountUsd);
  if (!input.accountId) throw new Error("Elige la cuenta");
  if (!input.source.trim()) throw new Error("Indica de dónde viene el ingreso");
  if (!isDay(input.occurredOn)) throw new Error("Fecha no válida");
  const { data, error } = await db().from("revenues").insert({
    account_id: input.accountId, source: input.source.trim(), amount_usd: input.amountUsd, occurred_on: input.occurredOn,
  }).select().single();
  fail(error);
  await audit("revenue.create", data.id, input.accountId, { amount_usd: input.amountUsd, source: input.source });
  return { id: data.id, accountId: data.account_id, source: data.source, amountUsd: Number(data.amount_usd), occurredOn: data.occurred_on };
}

export async function deleteRevenue(r: Revenue): Promise<void> {
  const { error } = await db().from("revenues").delete().eq("id", r.id);
  fail(error);
  await audit("revenue.delete", r.id, r.accountId, { amount_usd: r.amountUsd, source: r.source });
}

export async function listMetrics(): Promise<MetricSnapshot[]> {
  if (isDemo()) return demoData().metrics;
  if (!supabase) return [];
  const { data, error } = await supabase.from("metrics").select("*").is("publication_id", null).order("captured_on");
  fail(error);
  return (data ?? []).map((r) => ({
    id: r.id, accountId: r.account_id, capturedOn: r.captured_on, source: r.source,
    followers: num(r.followers), views: num(r.views), likes: num(r.likes), comments: num(r.comments), shares: num(r.shares),
  }));
}

/** Foto de métricas de la cuenta copiada a mano del panel de la red. Se marca como "manual". */
export async function addMetric(input: Omit<MetricSnapshot, "id" | "source">): Promise<MetricSnapshot> {
  if (!isDay(input.capturedOn)) throw new Error("Fecha no válida");
  const vals = [input.followers, input.views, input.likes, input.comments, input.shares];
  if (vals.every((v) => v === null)) throw new Error("Rellena al menos una cifra");
  if (vals.some((v) => v !== null && (!Number.isInteger(v) || v < 0))) throw new Error("Las cifras deben ser números enteros positivos");
  const { data, error } = await db().from("metrics").insert({
    account_id: input.accountId, captured_on: input.capturedOn, source: "manual",
    followers: input.followers, views: input.views, likes: input.likes, comments: input.comments, shares: input.shares,
  }).select().single();
  fail(error);
  await audit("metric.create", data.id, input.accountId, { captured_on: input.capturedOn });
  return { ...input, id: data.id, source: "manual" };
}

export async function deleteMetric(m: MetricSnapshot): Promise<void> {
  if (m.source !== "manual") throw new Error("Las métricas de la API no se borran a mano");
  const { error } = await db().from("metrics").delete().eq("id", m.id);
  fail(error);
}

export async function listActivity(limit = 12): Promise<AuditEntry[]> {
  if (isDemo()) return demoData().activity.slice(0, limit);
  if (!supabase) return [];
  const { data, error } = await supabase.from("audit_log").select("*").order("created_at", { ascending: false }).limit(limit);
  fail(error);
  return (data ?? []).map((r) => ({ id: r.id, accountId: r.account_id, actor: r.actor, action: r.action, details: r.details ?? {}, createdAt: r.created_at }));
}

/** Vídeos publicados (confirmados por la API) con su última foto de métricas. */
export async function listVideoStats(): Promise<VideoStat[]> {
  if (isDemo()) return demoData().videos;
  if (!supabase) return [];
  const [{ data: pubs, error: e1 }, { data: mets, error: e2 }] = await Promise.all([
    supabase.from("publications").select("*").eq("status", "published"),
    supabase.from("metrics").select("*").not("publication_id", "is", null).order("captured_on"),
  ]);
  fail(e1); fail(e2);
  const last = new Map<string, Row>();
  for (const m of mets ?? []) last.set(m.publication_id as string, m);
  return (pubs ?? []).flatMap((r) => {
    const m = last.get(r.id);
    if (!m) return [];
    const ret = m.retention as { avg_pct?: number } | null;
    return [{
      publication: { id: r.id, accountId: r.account_id, platform: r.platform, title: r.title, status: r.status, scheduledAt: r.scheduled_at, publishedAt: r.published_at, contentItemId: r.content_item_id ?? null, approvalId: r.approval_id ?? null },
      views: Number(m.views ?? 0), likes: Number(m.likes ?? 0), comments: Number(m.comments ?? 0), shares: Number(m.shares ?? 0),
      retentionPct: typeof ret?.avg_pct === "number" ? ret.avg_pct : null, capturedOn: m.captured_on as string, source: m.source as string,
    }];
  });
}

/** Detalle de un vídeo publicado: su pieza de Content Studio, la aprobación y la evolución de vistas. */
export async function getVideoDetail(pub: Publication): Promise<VideoDetail> {
  if (isDemo()) return demoVideoDetail(pub.id);
  if (!supabase) return { content: null, approval: null, viewsHistory: [], costUsd: null };
  const [contentRes, historyRes] = await Promise.all([
    pub.contentItemId ? supabase.from("content_items").select("*").eq("id", pub.contentItemId).maybeSingle() : Promise.resolve({ data: null, error: null }),
    supabase.from("metrics").select("captured_on, views").eq("publication_id", pub.id).order("captured_on"),
  ]);
  fail(contentRes.error); fail(historyRes.error);
  const content = contentRes.data ? rowToContent(contentRes.data as Row) : null;
  const approval = content ? await latestApproval(content.id) : null;
  const viewsHistory = (historyRes.data ?? []).filter((r) => r.views !== null).map((r) => ({ d: r.captured_on as string, v: Number(r.views) }));
  return { content, approval, viewsHistory, costUsd: null };
}

// ---------------------------------------------------------------------------
// Automatización (n8n)

const rowToKey = (r: Row): AutomationKey => ({ id: r.id as string, name: r.name as string, lastUsedAt: (r.last_used_at as string) ?? null, createdAt: r.created_at as string });

export async function listAutomationKeys(): Promise<AutomationKey[]> {
  if (isDemo() || !supabase) return [];
  const { data, error } = await supabase.from("automation_keys").select("id,name,last_used_at,created_at").order("created_at");
  fail(error);
  return (data ?? []).map(rowToKey);
}

/** Crea una clave para n8n. Se guarda solo su hash: `secret` no se puede volver a ver. */
export async function createAutomationKey(name: string): Promise<{ key: AutomationKey; secret: string }> {
  if (!name.trim()) throw new Error("Ponle un nombre a la clave");
  const hex = (b: Uint8Array) => [...b].map((x) => x.toString(16).padStart(2, "0")).join("");
  const secret = `fce_${hex(crypto.getRandomValues(new Uint8Array(32)))}`;
  const hash = hex(new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(secret))));
  const { data, error } = await db().from("automation_keys").insert({ name: name.trim(), key_hash: hash }).select("id,name,last_used_at,created_at").single();
  fail(error);
  await audit("automation_key.create", data!.id, null, { name: name.trim() });
  return { key: rowToKey(data!), secret };
}

export async function deleteAutomationKey(key: AutomationKey): Promise<void> {
  const { error } = await db().from("automation_keys").delete().eq("id", key.id);
  fail(error);
  await audit("automation_key.delete", key.id, null, { name: key.name });
}
