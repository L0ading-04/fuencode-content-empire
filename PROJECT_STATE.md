# Estado del proyecto

**Fase actual:** 5 (parte manual) terminada · **Siguiente:** clave de Claude (Thomas, ~15-16 dic) y prueba real del chat; después Fase 6
**Última actualización:** 2026-12-24

## Terminado y verificado
- Fase 1: diagnóstico y arquitectura.
- Fase 2: dashboard con las 8 secciones y ficha de cuenta (PR #1).
- Fase 3: Supabase `fjririayickqbwadbxpv` con esquema y RLS, login, gestión real de cuentas (PR #2). `fuencode-seo-intelligence` pausado (NO borrar).
- Fase 4:
  - Migración `account_agents`: un agente de cuenta por cuenta y función `agent_spend` (gasto hoy/mes). Aplicada.
  - Edge Function `agent-chat` desplegada (verify_jwt). Herramientas sobre datos reales, guarda ideas/guiones como borrador, memoria del agente, presupuestos, coste por mensaje, audit_log. No puede publicar.
  - Chat en la pestaña "Agente" de cada cuenta; página Agentes con gasto real; Ajustes > Presupuestos y agentes.

- Fase 5 (sin IA): Content Studio con ideas, guiones, prompts, etapas, revisión, aprobación registrada y programación. Migración `content_review` aplicada (triggers de aprobación y publicación). Voz, vídeo y subtítulos quedan para el worker FFmpeg.

- Fase 7: ingresos/costes/rentabilidad y métricas manuales; Overview con datos reales y actividad. Modo demo (año simulado, solo en memoria, aviso fijo, escrituras bloqueadas).
- Cuentas de prueba en la base real: "Prueba · Misterios" (TikTok), "Prueba · Curiosidades" (Instagram), "Prueba · Historia" (YouTube).

## Producción
- App: https://l0ading-04.github.io/fuencode-content-empire/ (deploy en cada push a `main`, con pruebas).
- Supabase Auth: registros nuevos desactivados; único usuario Thomas.
- Repo público (Thomas eligió privado; se le explicó cómo cambiarlo).

## Pendiente
- 0.15.0: carpetas por cuenta (`lib/library.ts`, `lib/useLibrary.tsx`, `pages/Library|Folder|Collection`). Cuentas reales creadas el 24-dic, todas en YouTube y sin conectar: Dios, Estoicismo, Inglés con thrillers y FuenCode, con un vídeo cada una por aprobar. Falta el publicador (contrato en ARCHITECTURE.md).
- 0.14.0: cristal estilo Apple, relieve 3D (`lib/motion.ts`) y modo incrustado (`data-embed`) para `panel.fuencode.tech/os/#empire`. El panel lleva una copia compilada: al cambiar la app hay que volver a instalarla (`fuencode-infra`, `panel-os/instalar-empire.sh`).
- 0.13.0: migración `videos_automation` aplicada y función `automation` desplegada el 23-dic (`verify_jwt = false`). Falta que Thomas cree la clave en Ajustes > Automatización.
- n8n: la prueba de n8n Cloud ha terminado (23-dic). Thomas ha elegido su VPS, donde ya hay un n8n (`n8n.fuencode.tech`, repo `fuencode-infra`): pasar los flujos y crear allí las credenciales.
- Secreto `ANTHROPIC_API_KEY` en Supabase (Thomas lo pega él en Edge Functions > Secrets; nunca en el chat). Sin él el chat muestra "falta la clave".
- Prueba real del chat con el navegador integrado del PC de Thomas.
- Fase 5b: voz en off, montaje FFmpeg y subtítulos (worker).
- Fase 6: conectar Instagram, TikTok y YouTube y publicar lo programado.
  - Hecho (24-dic): función `publisher` + reloj cada 5 min que publica en YouTube vía Buffer lo aprobado. Falta el secreto `BUFFER_API_KEY` (Thomas) y la prueba real. Cada cuenta nace en `publish_privacy = private`.
  - 29-dic: Buffer gratis ya no publica solo en YouTube. Preparado el envío directo con la API de YouTube (rama `claude/youtube-directo`) y desplegado con el OK de Thomas a las 19:11: faltan las claves de Google (`YOUTUBE_CLIENT_ID` y `YOUTUBE_CLIENT_SECRET`), dar permiso al canal y la prueba real.

  - 1-ene-2027: opción automático, semiautomático o manual por vídeo (rama `claude/modo-publicacion`, 0.18.0). Migración y función `publisher` v5 INSTALADAS el 2-ene a las 00:12 con el OK de Thomas; falta la app en el VPS (necesita su PC). Función `video-upload` desplegada el 1-ene (sube vídeos por revisar sin PC).

## Errores conocidos
- El entorno de Claude no llega a supabase.co: las pruebas reales se hacen en el navegador del PC de Thomas.

## Pruebas ejecutadas (Fase 4)
- Fase 5: `npm test` 34/34; `supabase/tests/content_review.sql` 5/5.
- `npm run build` OK; `npm test` 29/29; `deno check` de la función OK; `deno test` de precios 2/2.
