# Arquitectura

```
[Dashboard: Vite + React + TS + Tailwind]  ── Supabase Auth
        │  src/lib/data.ts (única capa de datos)
        ▼
[Supabase]
  Postgres + RLS · Storage (guiones, audio, vídeo, miniaturas)
  Edge Functions (secretos en servidor):
    agent-chat    Claude + herramientas que leen datos reales de la cuenta
    oauth-*       Instagram / TikTok / YouTube
    publish-*     solo con aprobación registrada
    budget-guard  corta tareas al superar presupuesto
      ▲                          ▲
[n8n] cron: tendencias,     [Worker Python + FFmpeg]
métricas, avisos            voz, montaje, subtítulos
```

## Decisiones
- **Stack reutilizado** de `fuencode-seo-intelligence` (Vite/React/Tailwind 4/Supabase): Thomas ya lo conoce y despliega.
- **HashRouter**: funciona en cualquier hosting estático.
- **Capa de datos única** (`src/lib/data.ts`): hasta la Fase 3 devuelve listas vacías; nunca datos de ejemplo.
- **Agentes**: bucle propio sobre la Messages API de Claude (no agentes gestionados) para controlar aprobaciones, presupuestos y registro en nuestra base de datos. Comunicación por tareas estructuradas (`agent_tasks`: estado, entrada, resultado, coste, `needs_human`).
- **Modelos**: Opus 5.5 por defecto para el agente de cuenta (cambiable por agente en Ajustes); Sonnet 5.5 y Haiku 5.5 como opciones más baratas. Precios en `src/lib/models.ts`.
- **Aprobación humana** obligatoria antes de publicar.

## APIs de redes (dic-2026)
| | Requisitos | Límites | Riesgos |
|---|---|---|---|
| Instagram Graph API | Cuenta profesional; `instagram_business_basic` + `instagram_business_content_publish` | 100 posts API / 24 h | Vídeo en URL pública; App Review solo para terceros |
| TikTok Content Posting | App + `video.publish`; UX obligatoria | ≈15 posts/día/cuenta; sin auditoría 5 usuarios/24 h | Sin auditoría todo privado (`SELF_ONLY`) |
| YouTube Data API v3 | OAuth `youtube.upload` | 100 subidas/día, 10.000 unidades/día | Tokens de 7 días en modo Testing |

## Base de datos (Fase 3)
- Proyecto Supabase `fjririayickqbwadbxpv` (eu-west-3, Free).
- Cada fila tiene `owner_id` (por defecto `auth.uid()`); las hijas, `account_id`. RLS: `owner_id = auth.uid()` y, al escribir, `private.owns_account(account_id)`.
- `private.owns_account` es `security definer` fuera del esquema expuesto (no accesible por RPC).
- Garantías en la base de datos, no solo en la interfaz: plataformas permitidas, aprobación antes de programar o publicar, "published" solo con confirmación externa.
- Los tokens OAuth de redes (Fase 6) irán en una tabla sin políticas para clientes (solo service role desde Edge Functions).

## Agentes (Fase 4)
- Un agente de cuenta por cuenta (`agents.role = 'account'`, índice único). Se crea al abrir el chat.
- Edge Function `agent-chat` (Deno, `@anthropic-ai/sdk`): usa el JWT del usuario, así que RLS se aplica también al agente. Bucle manual de herramientas (máx. 6 pasos), `fallbacks: "default"` ante rechazos.
- Herramientas: leer resumen, contenido, publicaciones y métricas de la cuenta; guardar ideas (etapa 5) y guiones (etapa 6) como borrador; guardar notas en la memoria del agente. **No puede publicar ni aprobar.**
- Antes de cada mensaje comprueba el presupuesto diario y mensual (`public.agent_spend`); si se supera, responde 402 y no llama a Claude.
- Cada mensaje crea una `agent_task` con coste real (tokens × precio de `prices.ts`), una fila en `costs` y, si hubo acciones, en `audit_log`.
- Secreto `ANTHROPIC_API_KEY` solo en Supabase (Edge Function secrets); sin él la función responde 503 `missing_key`.

## Content Studio (Fase 5)
- `content_items` recorre las 12 etapas. Estados: in_progress → in_review → approved/rejected. Editar una pieza revisada la devuelve a in_progress (hay que volver a aprobarla).
- Aprobación = fila en `approvals` (insertar sí; editar o borrar no, revocado a `authenticated`).
- Trigger `private.check_publication`: programar exige una aprobación **positiva de la misma pieza**; desde el navegador nunca se puede poner `published`/`failed`, `external_id` ni `published_at` (solo `service_role`, Fase 6). `private.protect_published` impide borrar lo publicado.
- "Programada" no publica nada hasta la Fase 6 (conexión de cuentas + worker).
- Pruebas SQL: `supabase/tests/content_review.sql` (5/5 en el proyecto real, con rollback).

## Ingresos, costes y métricas (Fase 7)
- `src/lib/money.ts`: cálculos puros (mes, por cuenta, coste por vídeo solo con publicaciones confirmadas, margen null sin ingresos).
- Ingresos y gastos manuales en Revenue; el coste de IA lo apunta solo el agente (no se puede borrar a mano).
- Métricas: fotos por cuenta en `metrics` con `source = 'manual'` hasta la Fase 6; las de API no se borran a mano.

## Modo demo (excepción pedida por Thomas, 13-dic)
- `src/lib/demo.ts` genera en memoria un año simulado (5 cuentas, ~1.200 publicaciones, métricas, ingresos y costes). Nunca se escribe en Supabase.
- Se activa con el botón del menú lateral (guardado en `localStorage`). Mientras está activo hay un aviso fijo "MODO DEMO" y `db()` bloquea todas las escrituras.
- Es la ÚNICA excepción a "nada de datos inventados": cualquier dato demo debe salir de `demo.ts` y solo con el modo activo.

## Asistente de cuentas
- Edge Function `account-wizard` (desplegada): tema + red + idioma → 5 propuestas (salida JSON con esquema). Opus 5.5, esfuerzo bajo, tope 0,50 $/día (suma de `costs` con descripción "Asistente de cuentas" sin cuenta).
- No crea nada: elegir una propuesta rellena el formulario y la cuenta solo se crea al pulsar "Guardar cuenta".
- Nunca registra emails ni cuentas en Instagram/TikTok/YouTube (va contra sus normas y exige captcha/verificación): eso lo hace Thomas a mano.

## Diseño cristal (13-dic, pedido por Thomas)
- Clases en `src/index.css`: `.ambient` (fondo fijo con luces oro/turquesa y rejilla tenue), `.surface`/`.glass` (paneles translúcidos con `backdrop-filter`), `.glass-strong` (cajones), `.tile` (tarjetas internas), `.field-glass` (campos). Sin morados.

## Demo en directo y paletas (0.10.0)
- `src/lib/demoLive.ts`: almacén en memoria con un "latido" cada 4,5 s; solo corre con el modo demo activo (lo arranca `Shell`). `DemoToasts` y `LivePanel` lo leen. Nunca escribe en Supabase.
- `src/lib/theme.ts`: paletas por `data-theme` en `<html>` que redefinen `--color-gold*` (color principal) y `--color-teal*` (estados activos). Las luces de fondo usan `color-mix` sobre esas variables.

## Vídeos (0.13.0)
- Bucket privado `videos`, ruta `<usuario>/<pieza>/<archivo>`; solo se sube a piezas propias. La app los reproduce con enlaces firmados de 1 hora. El tope de 50 MB es el del plan Free de Supabase.
- La referencia vive en `content_items.assets.video` (`path`, `name`, `size`).

## Automatización con n8n (0.13.0)
- Edge Function `automation`, **desplegada con `verify_jwt = false`**: se autentica con la cabecera `x-automation-key`, cuyo hash SHA-256 está en `automation_keys`. Usa `service_role`, así que toda consulta filtra por el dueño de la clave.
- Acciones: `draft_jobs` y `save_draft` (guiones), `youtube_jobs` y `save_youtube` (cifras). Los topes (0,50 $ al día y 5 piezas en curso por cuenta) se comprueban en `draft_jobs`.
- `published` solo se escribe cuando YouTube responde que el vídeo enlazado es público. Exige aprobación, como el resto.
- Flujos en n8n: "Fuencode · Guion diario por canal" (`jcM5n8o9GbvgQfG0`, 8:00) y "Fuencode · Métricas de YouTube" (`ZRYyelIzMpDLkem8`, 21:00). Credenciales: Header Auth `x-automation-key` y Query Auth `key` (YouTube Data API).
- TikTok e Instagram no dan cifras sin su app de desarrollador y OAuth (Fase 6): hasta entonces, a mano en Rendimiento.

## Carpetas y publicación automática (0.15.0)
- `lib/library.ts` decide en qué carpeta va cada pieza; las páginas solo pintan. Una pieza sale una sola vez.
- `content_items.assets`: `video` (almacén privado), `description` (≤ 5.000, sin `<` ni `>`) y `panel` (`{file, poster}`, copia servida en `/os/videos/` del panel). `approveVideo` copia `panel` al almacén antes de aprobar, para que el servidor siempre lea de `video.path`.
- Contrato del publicador (se construye aparte): coge `publications` con `status='scheduled'`, aprobación positiva, pieza `approved`, cuenta `connected` y `scheduled_at` entre hace 2 h y ahora. Escribe `published` + `published_at` + `external_id` + `external_url` tras confirmarlo la red, o `failed` + `error` legible en español.
- La app respeta la reserva del publicador (`claimed_at`): no mueve ni borra lo que se está enviando. Lee la visibilidad de `publications.privacy` y, si falta, de `accounts.publish_privacy`.
- El margen de 2 h evita que salgan de golpe vídeos atrasados al conectar una cuenta; la app los marca «Hora pasada».
