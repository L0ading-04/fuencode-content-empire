# Estado del proyecto

**Fase actual:** 4 terminada · **Siguiente:** activar la clave de Claude y probar el chat real; después Fase 5
**Última actualización:** 2026-12-13

## Terminado y verificado
- Fase 1: diagnóstico y arquitectura.
- Fase 2: dashboard con las 8 secciones y ficha de cuenta (PR #1).
- Fase 3: Supabase `fjririayickqbwadbxpv` con esquema y RLS, login, gestión real de cuentas (PR #2). `fuencode-seo-intelligence` pausado (NO borrar).
- Fase 4:
  - Migración `account_agents`: un agente de cuenta por cuenta y función `agent_spend` (gasto hoy/mes). Aplicada.
  - Edge Function `agent-chat` desplegada (verify_jwt). Herramientas sobre datos reales, guarda ideas/guiones como borrador, memoria del agente, presupuestos, coste por mensaje, audit_log. No puede publicar.
  - Chat en la pestaña "Agente" de cada cuenta; página Agentes con gasto real; Ajustes > Presupuestos y agentes.

## Producción
- App: https://l0ading-04.github.io/fuencode-content-empire/ (deploy en cada push a `main`, con pruebas).
- Supabase Auth: registros nuevos desactivados; único usuario Thomas.
- Repo público (Thomas eligió privado; se le explicó cómo cambiarlo).

## Pendiente
- Secreto `ANTHROPIC_API_KEY` en Supabase (Thomas lo pega él en Edge Functions > Secrets; nunca en el chat). Sin él el chat muestra "falta la clave".
- Prueba real del chat con el navegador integrado del PC de Thomas.
- Fase 5: Content Studio.

## Errores conocidos
- El entorno de Claude no llega a supabase.co: las pruebas reales se hacen en el navegador del PC de Thomas.

## Pruebas ejecutadas (Fase 4)
- `npm run build` OK; `npm test` 29/29; `deno check` de la función OK; `deno test` de precios 2/2.
