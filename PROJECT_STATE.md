# Estado del proyecto

**Fase actual:** 3 terminada y fusionada · **Siguiente:** Fase 4
**Última actualización:** 2026-12-13

## Terminado y verificado
- Fase 1: diagnóstico y arquitectura.
- Fase 2: dashboard con las 8 secciones, ficha de cuenta, diseño dark premium responsive (PR #1).
- Fase 3:
  - Proyecto Supabase `fuencode-content-empire` (ref `fjririayickqbwadbxpv`, Free, eu-west-3). Para liberar el hueco se pausó `fuencode-seo-intelligence` (NO borrar; decisión de Thomas).
  - Esquema completo con RLS: accounts, agents, agent_tasks, agent_messages, content_items, approvals, publications, metrics, costs, revenues, audit_log (`supabase/migrations/`).
  - Restricciones en base de datos: solo instagram/tiktok/youtube; no se puede aprobar/programar/publicar sin aprobación; "published" exige `external_id` y `published_at`.
  - Login con Supabase Auth (email y contraseña); toda la app exige sesión.
  - Cuentas: crear, listar, filtrar, ver ficha, configurar y eliminar, conectado a la base de datos vía `src/lib/data.ts`, con registro en `audit_log`.

## Producción
- App publicada en GitHub Pages: https://l0ading-04.github.io/fuencode-content-empire/ (workflow `.github/workflows/deploy.yml` en cada push a `main`, ejecuta las pruebas antes).
- Supabase Auth: Site URL = esa dirección; registros nuevos DESACTIVADOS; un único usuario (Thomas), email confirmado y login probado.
- El repositorio es público (decisión pendiente de Thomas si quiere hacerlo privado; Pages en privado requiere plan de pago).

## Pendiente
- Fase 4: agentes, tareas, chat por cuenta, presupuestos (Edge Functions + Claude).

## Errores conocidos
- Ninguno conocido. El entorno de Claude no llega a supabase.co: las pruebas reales se hacen con el navegador integrado del PC de Thomas.
- Aviso del linter de rendimiento "índices sin usar": normal en una base de datos vacía.

## Última tarea
Fase 3 completa.

## Próxima tarea
Fase 4, paso 1: Edge Function `agent-chat` con Claude, herramientas que leen datos de la cuenta y registro de coste en `agent_messages`/`costs`. Necesita la clave de la API de Claude como secreto de Supabase (pedir a Thomas).

## Archivos modificados (Fase 3)
`supabase/migrations/*`, `supabase/tests/rls.sql`, `src/lib/{data,types,auth}.ts(x)`, `src/components/AccountForm.tsx`, `src/pages/{Login,Accounts,AccountDetail,Overview,Settings}.tsx`, `src/components/layout/Sidebar.tsx`, `src/App.tsx`, `src/main.tsx`, `.env.example`, pruebas.

## Pruebas ejecutadas
- `npm run build`: OK. `npm test`: 25/25 (modo sin base de datos, modo con base de datos y sesión simulada: crear, listar, filtrar, configurar y error al guardar; mapeo de datos).
- `supabase/tests/rls.sql` contra el proyecto real (con rollback): 7/7 OK. Aislamiento entre usuarios, anónimo sin acceso, Facebook bloqueado, programar sin aprobación bloqueado.
- Asesor de seguridad de Supabase: sin avisos tras mover `owns_account` al esquema `private`.
