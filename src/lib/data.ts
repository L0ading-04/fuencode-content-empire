import { supabase, supabaseConfigured } from "./supabase";
import type { Account, AccountInput, Agent, AgentMessage, AgentReply, AgentSpend, AgentTask, Publication } from "./types";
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
  const { error } = await db().from("audit_log").insert({ actor: "user", action, entity: "account", entity_id: entityId, account_id: accountId, details });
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
