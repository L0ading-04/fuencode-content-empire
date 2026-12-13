// Edge Function: conversación con el agente de una cuenta.
// - Autentica al usuario con su JWT; TODAS las consultas pasan por RLS.
// - El agente solo lee datos reales de su cuenta y solo puede crear BORRADORES (nunca publica).
// - Comprueba el presupuesto del agente antes de llamar a Claude y registra tokens y coste.
import Anthropic from "npm:@anthropic-ai/sdk@1.20.0";
import { createClient, type SupabaseClient } from "npm:@supabase/supabase-js@2.120.0";
import { costOf } from "./prices.ts";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors, "Content-Type": "application/json" } });

const MAX_STEPS = 6;
const HISTORY = 20;

const tools: Anthropic.Tool[] = [
  {
    name: "get_account_overview",
    description: "Datos de la cuenta (nombre, plataforma, nicho, idioma, público, estrategia, estado) y recuento de contenido, publicaciones e ingresos/costes registrados.",
    input_schema: { type: "object", properties: {}, additionalProperties: false },
  },
  {
    name: "list_content",
    description: "Lista las piezas de contenido de la cuenta (ideas, guiones, producción) más recientes.",
    input_schema: { type: "object", properties: { limit: { type: "integer", minimum: 1, maximum: 50 } }, additionalProperties: false },
  },
  {
    name: "list_publications",
    description: "Lista publicaciones de la cuenta con estado (borrador, pendiente de aprobación, programada, publicada, fallida).",
    input_schema: { type: "object", properties: { limit: { type: "integer", minimum: 1, maximum: 50 } }, additionalProperties: false },
  },
  {
    name: "get_metrics",
    description: "Métricas importadas de la plataforma (seguidores, vistas, interacciones) de los últimos N días. Si no hay filas, NO hay datos: dilo así.",
    input_schema: { type: "object", properties: { days: { type: "integer", minimum: 1, maximum: 365 } }, additionalProperties: false },
  },
  {
    name: "save_ideas",
    description: "Guarda ideas de contenido ORIGINALES como borradores en el Content Studio de esta cuenta. No publica nada.",
    input_schema: {
      type: "object",
      properties: {
        ideas: {
          type: "array", minItems: 1, maxItems: 10,
          items: { type: "object", properties: { title: { type: "string" }, idea: { type: "string" } }, required: ["title", "idea"], additionalProperties: false },
        },
      },
      required: ["ideas"], additionalProperties: false,
    },
  },
  {
    name: "save_script",
    description: "Guarda un guion como borrador (paso 6 del pipeline) en el Content Studio de esta cuenta. No publica nada.",
    input_schema: {
      type: "object",
      properties: { title: { type: "string" }, script: { type: "string" } },
      required: ["title", "script"], additionalProperties: false,
    },
  },
  {
    name: "remember",
    description: "Guarda una nota duradera en la memoria de esta cuenta (aprendizajes, preferencias de Thomas, decisiones).",
    input_schema: { type: "object", properties: { note: { type: "string", maxLength: 500 } }, required: ["note"], additionalProperties: false },
  },
];

type Ctx = { db: SupabaseClient; accountId: string; agentId: string };

const asInt = (v: unknown, def: number, max: number) => Math.min(max, Math.max(1, Number.isInteger(v) ? (v as number) : def));

async function runTool(ctx: Ctx, name: string, input: Record<string, unknown>): Promise<unknown> {
  const { db, accountId } = ctx;
  switch (name) {
    case "get_account_overview": {
      const { data: acc } = await db.from("accounts").select("name,handle,platform,niche,language,audience,strategy,status,connected,goals,created_at").eq("id", accountId).single();
      const count = async (t: string) => (await db.from(t).select("id", { count: "exact", head: true }).eq("account_id", accountId)).count ?? 0;
      const [content, publications, revenues] = await Promise.all([count("content_items"), count("publications"), count("revenues")]);
      return { account: acc, totals: { content_items: content, publications, revenue_entries: revenues } };
    }
    case "list_content": {
      const { data } = await db.from("content_items").select("title,stage,status,idea,script,created_at").eq("account_id", accountId).order("created_at", { ascending: false }).limit(asInt(input.limit, 10, 50));
      return data ?? [];
    }
    case "list_publications": {
      const { data } = await db.from("publications").select("title,platform,status,scheduled_at,published_at,external_url").eq("account_id", accountId).order("created_at", { ascending: false }).limit(asInt(input.limit, 10, 50));
      return data ?? [];
    }
    case "get_metrics": {
      const since = new Date(Date.now() - asInt(input.days, 30, 365) * 864e5).toISOString().slice(0, 10);
      const { data } = await db.from("metrics").select("captured_on,source,followers,views,likes,comments,shares,saves,watch_time_s").eq("account_id", accountId).gte("captured_on", since).order("captured_on");
      return { rows: data ?? [], note: data?.length ? undefined : "Sin métricas importadas todavía (las APIs de redes se conectan en la Fase 6)." };
    }
    case "save_ideas": {
      const ideas = (input.ideas as { title: string; idea: string }[]).slice(0, 10);
      const { error } = await db.from("content_items").insert(ideas.map((i) => ({ account_id: accountId, title: i.title.slice(0, 200), idea: i.idea, stage: 5 })));
      return error ? { error: error.message } : { saved: ideas.length };
    }
    case "save_script": {
      const { error } = await db.from("content_items").insert({ account_id: accountId, title: String(input.title).slice(0, 200), script: String(input.script), stage: 6 });
      return error ? { error: error.message } : { saved: true };
    }
    case "remember": {
      const { data: ag } = await db.from("agents").select("memory").eq("id", ctx.agentId).single();
      const notes = Array.isArray(ag?.memory?.notes) ? ag!.memory.notes : [];
      notes.push({ at: new Date().toISOString(), note: String(input.note).slice(0, 500) });
      const { error } = await db.from("agents").update({ memory: { ...(ag?.memory ?? {}), notes: notes.slice(-50) } }).eq("id", ctx.agentId);
      return error ? { error: error.message } : { remembered: true };
    }
    default:
      return { error: `Herramienta desconocida: ${name}` };
  }
}

function systemPrompt(agentName: string, memory: unknown): string {
  return [
    `Eres ${agentName}, el agente responsable de una cuenta de redes sociales dentro de Fuencode Content Empire. Hablas con Thomas, el dueño, en español, de forma clara y breve.`,
    "Usa las herramientas para consultar los datos reales de la cuenta antes de responder sobre su estado, rendimiento o contenido. Si una herramienta no devuelve datos, dilo con claridad: nunca inventes cifras, métricas ni resultados.",
    "Puedes guardar ideas, guiones y notas de memoria como borradores. No puedes publicar ni programar: eso requiere la aprobación de Thomas en la app.",
    "Crea contenido original. Puedes inspirarte en patrones de lo que funciona, pero nunca copies vídeos o textos ajenos.",
    `Memoria de la cuenta (notas previas): ${JSON.stringify((memory as { notes?: unknown[] })?.notes ?? [])}`,
  ].join("\n");
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return json({ error: "Método no permitido" }, 405);

  const apiKey = Deno.env.get("ANTHROPIC_API_KEY");
  if (!apiKey) return json({ error: "Falta la clave de Claude en Supabase (secreto ANTHROPIC_API_KEY).", code: "missing_key" }, 503);

  const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_ANON_KEY")!, {
    global: { headers: { Authorization: req.headers.get("Authorization") ?? "" } },
  });
  const { data: user } = await db.auth.getUser();
  if (!user?.user) return json({ error: "Sesión no válida" }, 401);

  let body: { accountId?: string; message?: string };
  try { body = await req.json(); } catch { return json({ error: "JSON inválido" }, 400); }
  const message = (body.message ?? "").trim();
  if (!body.accountId || !message || message.length > 4000) return json({ error: "Faltan accountId o mensaje (máx. 4000 caracteres)." }, 400);

  // RLS garantiza que solo se encuentra si la cuenta es del usuario.
  const { data: agent, error: agentErr } = await db.from("agents").select("id,name,model,memory,active,budget_daily_usd,budget_monthly_usd").eq("account_id", body.accountId).eq("role", "account").maybeSingle();
  if (agentErr || !agent) return json({ error: "Esta cuenta no tiene agente o no es tuya." }, 404);
  if (!agent.active) return json({ error: "El agente de esta cuenta está desactivado.", code: "inactive" }, 409);

  const { data: spend } = await db.rpc("agent_spend", { p_agent: agent.id }).single<{ today_usd: number; month_usd: number }>();
  const today = Number(spend?.today_usd ?? 0), month = Number(spend?.month_usd ?? 0);
  if (today >= Number(agent.budget_daily_usd) || month >= Number(agent.budget_monthly_usd)) {
    return json({ error: `Presupuesto agotado (hoy ${today.toFixed(4)} $ de ${agent.budget_daily_usd} $, mes ${month.toFixed(4)} $ de ${agent.budget_monthly_usd} $). Súbelo en Settings para continuar.`, code: "budget" }, 402);
  }

  const { data: hist } = await db.from("agent_messages").select("role,content").eq("account_id", body.accountId).order("created_at", { ascending: false }).limit(HISTORY);
  const messages: Anthropic.Beta.BetaMessageParam[] = (hist ?? []).reverse().map((m) => ({ role: m.role as "user" | "assistant", content: m.content }));
  // El historial debe empezar por "user".
  while (messages.length && messages[0].role !== "user") messages.shift();
  messages.push({ role: "user", content: message });

  const { data: task } = await db.from("agent_tasks").insert({ account_id: body.accountId, agent_id: agent.id, role: "account", title: `Chat: ${message.slice(0, 80)}`, input: { message }, status: "running", model: agent.model, started_at: new Date().toISOString() }).select("id").single();

  const client = new Anthropic({ apiKey });
  const ctx: Ctx = { db, accountId: body.accountId, agentId: agent.id };
  let inTok = 0, outTok = 0, cost = 0, reply = "", servedBy = agent.model;
  const actions: string[] = [];

  try {
    for (let step = 0; step < MAX_STEPS; step++) {
      const res = await client.beta.messages.create({
        model: agent.model,
        max_tokens: 8000,
        system: systemPrompt(agent.name, agent.memory),
        tools: tools as Anthropic.Beta.BetaTool[],
        messages,
        output_config: { effort: "medium" },
        betas: ["server-side-fallback-2026-07-01"],
        fallbacks: "default",
      });

      servedBy = res.model;
      inTok += res.usage.input_tokens; outTok += res.usage.output_tokens;
      cost += costOf(res.model, res.usage);

      if (res.stop_reason === "refusal") { reply = "No puedo ayudar con esta petición."; break; }
      if (res.stop_reason === "pause_turn") { messages.push({ role: "assistant", content: res.content }); continue; }

      const toolUses = res.content.filter((b): b is Anthropic.Beta.BetaToolUseBlock => b.type === "tool_use");
      reply = res.content.filter((b): b is Anthropic.Beta.BetaTextBlock => b.type === "text").map((b) => b.text).join("\n").trim();
      if (res.stop_reason !== "tool_use" || toolUses.length === 0) break;

      messages.push({ role: "assistant", content: res.content });
      const results: Anthropic.Beta.BetaToolResultBlockParam[] = [];
      for (const t of toolUses) {
        let out: unknown;
        try { out = await runTool(ctx, t.name, (t.input ?? {}) as Record<string, unknown>); }
        catch (e) { out = { error: (e as Error).message }; }
        if (t.name.startsWith("save_") || t.name === "remember") actions.push(t.name);
        const isErr = typeof out === "object" && out !== null && "error" in out;
        results.push({ type: "tool_result", tool_use_id: t.id, content: JSON.stringify(out), is_error: isErr });
      }
      messages.push({ role: "user", content: results });
      if (step === MAX_STEPS - 1) reply ||= "He alcanzado el límite de pasos de esta respuesta. Pídeme que continúe.";
    }
  } catch (e) {
    const msg = e instanceof Anthropic.APIError ? `Claude respondió ${e.status}: ${e.message}` : (e as Error).message;
    await db.from("agent_tasks").update({ status: "failed", error: msg, input_tokens: inTok, output_tokens: outTok, cost_usd: cost, finished_at: new Date().toISOString() }).eq("id", task?.id);
    if (cost > 0) await db.from("costs").insert({ account_id: body.accountId, agent_task_id: task?.id, category: "ai", description: `Chat fallido (${servedBy})`, amount_usd: cost });
    return json({ error: msg }, 502);
  }

  reply ||= "(sin respuesta)";
  await db.from("agent_messages").insert([
    { account_id: body.accountId, agent_id: agent.id, role: "user", content: message },
    { account_id: body.accountId, agent_id: agent.id, role: "assistant", content: reply, input_tokens: inTok, output_tokens: outTok, cost_usd: cost },
  ]);
  await db.from("agent_tasks").update({ status: "done", result: { reply: reply.slice(0, 2000), actions }, input_tokens: inTok, output_tokens: outTok, cost_usd: cost, model: servedBy, finished_at: new Date().toISOString() }).eq("id", task?.id);
  await db.from("costs").insert({ account_id: body.accountId, agent_task_id: task?.id, category: "ai", description: `Chat con ${agent.name} (${servedBy})`, amount_usd: cost });
  if (actions.length) await db.from("audit_log").insert({ account_id: body.accountId, actor: agent.name, action: "agent.actions", entity: "agent", entity_id: agent.id, details: { actions } });

  return json({ reply, costUsd: cost, inputTokens: inTok, outputTokens: outTok, model: servedBy, actions });
});
