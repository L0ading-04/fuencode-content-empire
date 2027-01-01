// Edge Function: da una dirección de un solo uso para subir un vídeo por revisar al bucket privado `videos`.
// Sirve para dejar vídeos en Empire sin pasar por el PC ni el VPS. No crea fichas, no aprueba y no publica.
// Se llama desde la base de datos con la misma clave interna que `publisher` (Vault), por eso verify_jwt = false.
import { createClient } from "npm:@supabase/supabase-js@2.120.0";

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });
const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false } });
const ID = "[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}";
const PATH = new RegExp(`^${ID}/${ID}/${ID}\\.mp4$`);

Deno.serve(async (req) => {
  if (req.method !== "POST") return json({ error: "Método no permitido" }, 405);
  const { data: ok } = await db.rpc("publisher_key_ok", { k: req.headers.get("x-publisher-key") ?? "" });
  if (ok !== true) return json({ error: "Clave no válida" }, 401);
  const { path } = await req.json().catch(() => ({})) as { path?: string };
  if (typeof path !== "string" || !PATH.test(path)) return json({ error: "Ruta no válida: dueño/ficha/archivo.mp4" }, 400);
  // Sin upsert: nunca pisa un vídeo que ya exista.
  const { data, error } = await db.storage.from("videos").createSignedUploadUrl(path);
  return error ? json({ error: error.message }, 502) : json({ url: data.signedUrl });
});
