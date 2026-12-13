import { supabase, supabaseConfigured } from "./supabase";
import type { Account, AccountInput, AgentTask, Publication } from "./types";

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
    id: r.id, accountId: r.account_id, role: r.role, title: r.title, status: r.status,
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
