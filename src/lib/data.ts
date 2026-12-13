import { supabase, supabaseConfigured } from "./supabase";
import type { Account, AccountInput, Agent, AgentMessage, AgentReply, AgentSpend, AgentTask, Approval, ContentItem, ContentPatch, ContentStatus, Publication } from "./types";
import { AGENT_DEFAULT_MODEL } from "./models";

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
  if (!supabase) return [];
  const { data, error } = await supabase.from("accounts").select("*").order("created_at");
  fail(error);
  return (data ?? []).map(rowToAccount);
}

export async function getAccount(id: string): Promise<Account | null> {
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
  if (!supabase) return [];
  const { data, error } = await supabase.from("agent_tasks").select("*").order("created_at", { ascending: false }).limit(200);
  fail(error);
  return (data ?? []).map((r) => ({
    id: r.id, accountId: r.account_id, agentId: r.agent_id, error: r.error, role: r.role, title: r.title, status: r.status,
    startedAt: r.started_at, finishedAt: r.finished_at, costUsd: Number(r.cost_usd),
  }));
}

export async function listPublications(): Promise<Publication[]> {
  if (!supabase) return [];
  const { data, error } = await supabase.from("publications").select("*").order("scheduled_at");
  fail(error);
  return (data ?? []).map((r) => ({
    id: r.id, accountId: r.account_id, platform: r.platform, title: r.title, status: r.status,
    scheduledAt: r.scheduled_at, publishedAt: r.published_at,
    contentItemId: r.content_item_id ?? null, approvalId: r.approval_id ?? null,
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
  if (!supabase) return [];
  const { data, error } = await supabase.from("agents").select("*").order("created_at");
  fail(error);
  return (data ?? []).map(rowToAgent);
}

/** Agente responsable de la cuenta; se crea la primera vez (uno por cuenta). */
export async function getOrCreateAccountAgent(account: Account): Promise<Agent> {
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
  const { data, error } = await db().rpc("agent_spend", { p_agent: agentId }).single<{ today_usd: number; month_usd: number }>();
  fail(error);
  return { todayUsd: Number(data?.today_usd ?? 0), monthUsd: Number(data?.month_usd ?? 0) };
}

export async function listAgentMessages(accountId: string): Promise<AgentMessage[]> {
  if (!supabase) return [];
  const { data, error } = await supabase.from("agent_messages").select("id,role,content,cost_usd,created_at").eq("account_id", accountId).order("created_at").limit(200);
  fail(error);
  return (data ?? []).map((r) => ({ id: r.id, role: r.role, content: r.content, costUsd: Number(r.cost_usd), createdAt: r.created_at }));
}

/** Envía un mensaje al agente (Edge Function agent-chat). Lanza un error legible si falla. */
export async function sendAgentMessage(accountId: string, message: string): Promise<AgentReply> {
  const { data, error } = await db().functions.invoke("agent-chat", { body: { accountId, message } });
  if (error) {
    let msg = error.message;
    const ctx = (error as { context?: Response }).context;
    if (ctx && typeof ctx.json === "function") {
      try { const j = await ctx.json(); if (j?.error) msg = j.error; } catch { /* mensaje genérico */ }
    }
    throw new Error(msg);
  }
  return data as AgentReply;
}

// ---------------------------------------------------------------------------
// Content Studio (Fase 5)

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

export async function sendToReview(item: ContentItem): Promise<ContentItem> {
  if (!item.script.trim()) throw new Error("Escribe el guion antes de enviarlo a revisión");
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

export async function latestApproval(itemId: string): Promise<Approval | null> {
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

/**
 * Programa una pieza aprobada. Queda en el calendario como "programada"; la
 * publicación real la hará el servidor cuando la cuenta esté conectada (Fase 6).
 */
export async function schedulePublication(item: ContentItem, account: Account, when: Date): Promise<Publication> {
  if (item.status !== "approved") throw new Error("Solo se pueden programar piezas aprobadas");
  if (Number.isNaN(when.getTime()) || when.getTime() < Date.now()) throw new Error("Elige una fecha y hora futuras");
  const approval = await latestApproval(item.id);
  if (!approval || approval.decision !== "approved") throw new Error("Esta pieza no tiene una aprobación válida");
  const { data, error } = await db().from("publications").insert({
    account_id: item.accountId, content_item_id: item.id, approval_id: approval.id,
    platform: account.platform, title: item.title, status: "scheduled", scheduled_at: when.toISOString(),
  }).select().single();
  fail(error);
  await audit("publication.schedule", data.id, item.accountId, { title: item.title, scheduled_at: data.scheduled_at });
  return {
    id: data.id, accountId: data.account_id, platform: data.platform, title: data.title, status: data.status,
    scheduledAt: data.scheduled_at, publishedAt: data.published_at, contentItemId: data.content_item_id, approvalId: data.approval_id,
  };
}

export async function cancelPublication(pub: Publication): Promise<void> {
  if (pub.status === "published") throw new Error("Una publicación ya publicada no se puede cancelar desde aquí");
  const { error } = await db().from("publications").delete().eq("id", pub.id);
  fail(error);
  await audit("publication.cancel", pub.id, pub.accountId, { title: pub.title });
}
