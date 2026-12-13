# Estado del proyecto

**Fase actual:** 2 terminada (pendiente de revisión) · **Siguiente:** Fase 3
**Última actualización:** 2026-12-13

## Terminado y verificado
- Fase 1: diagnóstico y arquitectura (documento entregado a Thomas).
- Fase 2: app Vite/React/TS/Tailwind con barra lateral y las 8 secciones navegables, ficha de cuenta (`/accounts/:id`), 404, diseño dark premium responsive.
  - Funcional sin base de datos: filtros de plataforma/temática, formulario de nueva cuenta (guardar desactivado hasta Fase 3), calendario semanal/mensual real con filtros por plataforma, calculadora de coste por tarea con precios oficiales de Claude, requisitos y límites de cada API.
  - Todas las métricas muestran "—" y los listados estados vacíos: no hay datos inventados.

## Pendiente
- Fase 3: proyecto Supabase (decidir Free pausando un proyecto SEO o Pro 25 $/mes), esquema + RLS, Auth, CRUD de cuentas conectado a `src/lib/data.ts`.
- Decidir hosting (GitHub Pages en repo privado requiere plan de pago; alternativa Cloudflare Pages).

## Errores conocidos
- Ninguno. Aviso: el bundle incluye `@supabase/supabase-js` aunque aún no se usa (≈130 kB gzip en total).

## Última tarea
Montaje inicial de la Fase 2.

## Próxima tarea
Fase 3, paso 1: diseñar el esquema (`accounts`, `agents`, `agent_tasks`, `content_items`, `approvals`, `publications`, `metrics`, `costs`, `revenues`, `budgets`, `audit_log`) con el agente `architect`.

## Archivos modificados (Fase 2)
Todo el repositorio (creación inicial).

## Pruebas ejecutadas
- `npm run build`: OK.
- `npm test`: 18/18 OK (navegación de las 8 secciones, 404, ausencia de datos inventados, calendario, costes, plataformas).
- Playwright: 8 rutas en 1440 px + móvil 390 px con menú, vista mensual (42 días), cálculo de coste; 0 errores de consola.
