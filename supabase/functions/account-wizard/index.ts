// Edge Function: asistente de cuentas nuevas.
// Thomas da un tema; Claude propone nombres ORIGINALES con su enfoque. No crea nada:
// la cuenta solo se crea en la app cuando Thomas elige una propuesta y confirma.
// Nunca registra emails ni cuentas en las redes (lo hace Thomas a mano).
import Anthropic from "npm:@anthropic-ai/sdk@1.20.0";
import { createClient } from "npm:@supabase/supabase-js@2.120.0";
import { costOf } from "./prices.ts";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors, "Content-Type": "application/json" } });

const MODEL = "claude-opus-5-5";
const DAILY_LIMIT_USD = 0.5; // tope diario del asistente, independiente de los agentes de cuenta
const LABEL = "Asistente de cuentas";
const PLATFORMS = ["instagram", "tiktok", "youtube"] as const;

const schema = {
  type: "object",
  properties: {
    proposals: {
      type: "array",
      items: {
        type: "object",
        properties: {
          name: { type: "string", description: "Nombre visible de la cuenta, corto y memorable" },
          handle: { type: "string", description: "Usuario sugerido: minúsculas, números, punto o guion bajo; sin @" },
          platform: { type: "string", enum: [...PLATFORMS] },
          niche: { type: "string" },
          audience: { type: "string" },
          strategy: { type: "string", description: "Formato, frecuencia y ángulo diferencial en 1-2 frases" },
          why: { type: "string", description: "Por qué puede funcionar, en una frase" },
        },
        required: ["name", "handle", "platform", "niche", "audience", "strategy", "why"],
        additionalProperties: false,
      },
    },
  },
  required: ["proposals"],
  additionalProperties: false,
};

const system = [
  "Eres el asistente de Fuencode Content Empire. Propones cuentas NUEVAS y ORIGINALES para Instagram, TikTok o YouTube a partir de un tema.",
  "Reglas: nada de copiar ni imitar marcas, creadores o cuentas existentes; nombres en el idioma pedido; usuarios plausibles pero di que hay que comprobar si están libres.",
  "Propón exactamente 5 opciones variadas. Sé concreto y breve. Responde solo con el JSON pedido.",
].join("\n");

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

  let body: { topic?: string; platform?: string; language?: string };
  try { body = await req.json(); } catch { return json({ error: "JSON inválido" }, 400); }
  const topic = (body.topic ?? "").trim();
  if (!topic || topic.length > 300) return json({ error: "Escribe un tema (máx. 300 caracteres)." }, 400);
  const platform = PLATFORMS.includes(body.platform as typeof PLATFORMS[number]) ? body.platform : null;
  const language = ["es", "en", "ar"].includes(body.language ?? "") ? body.language : "es";

  const today = new Date().toISOString().slice(0, 10);
  const { data: spent } = await db.from("costs").select("amount_usd").is("account_id", null).eq("description", LABEL).eq("occurred_on", today);
  const spentToday = (spent ?? []).reduce((s, r) => s + Number(r.amount_usd), 0);
  if (spentToday >= DAILY_LIMIT_USD) return json({ error: `Límite diario del asistente alcanzado (${spentToday.toFixed(2)} $ de ${DAILY_LIMIT_USD} $). Vuelve mañana.`, code: "budget" }, 402);

  const client = new Anthropic({ apiKey });
  try {
    const res = await client.beta.messages.create({
      model: MODEL,
      max_tokens: 4000,
      system,
      messages: [{ role: "user", content: `Tema: ${topic}\nIdioma: ${language}\nPlataforma: ${platform ?? "elige la más adecuada para cada propuesta"}` }],
      output_config: { effort: "low", format: { type: "json_schema", schema } },
      betas: ["server-side-fallback-2026-07-01"],
      fallbacks: "default",
    });
    const cost = costOf(res.model, res.usage);
    await db.from("costs").insert({ account_id: null, category: "ai", description: LABEL, amount_usd: cost });
    await db.from("audit_log").insert({ actor: "agent", action: "wizard.suggest", entity: "wizard", details: { topic, platform, served_by: res.model, cost_usd: cost } });

    if (res.stop_reason === "refusal") return json({ error: "El asistente no puede proponer cuentas para ese tema.", code: "refusal" }, 422);
    if (res.stop_reason === "max_tokens") return json({ error: "La respuesta se cortó. Prueba con un tema más concreto." }, 502);
    const text = res.content.flatMap((b) => (b.type === "text" ? [b.text] : [])).join("");
    const parsed = JSON.parse(text) as { proposals: Record<string, string>[] };
    const proposals = (parsed.proposals ?? []).slice(0, 5).map((p) => ({
      ...p,
      handle: String(p.handle ?? "").toLowerCase().replace(/^@/, "").replace(/[^a-z0-9._]/g, "").slice(0, 30),
      platform: platform ?? p.platform,
    }));
    return json({ proposals, costUsd: cost, model: res.model });
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    return json({ error: `No se pudo hablar con Claude: ${msg.slice(0, 200)}` }, 502);
  }
});
