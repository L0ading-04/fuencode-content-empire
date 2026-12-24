# Fuencode Content Empire · instrucciones permanentes

Central de operaciones para gestionar cuentas de **Instagram, TikTok y YouTube** (solo estas tres) con agentes de IA. Thomas supervisa todo y aprueba cada publicación. Idioma de trabajo: español.

## Al empezar cada sesión
1. Lee este archivo.
2. Lee `PROJECT_STATE.md` (estado y próxima tarea).
3. `git log --oneline -10` y `git status`.
4. Abre solo los archivos de la tarea pendiente. **No hagas auditorías globales** salvo motivo concreto.
5. Antes de que el contexto se compacte, actualiza `PROJECT_STATE.md`.

## Stack (no cambiar sin justificarlo en ARCHITECTURE.md)
- Vite 5 + React 18 + TypeScript estricto + Tailwind 4 (`@theme` en `src/index.css`).
- react-router-dom 6 con `HashRouter` (hosting estático sin reescrituras).
- lucide-react para iconos.
- Supabase (Postgres + RLS, Auth, Storage, Edge Functions): proyecto `fjririayickqbwadbxpv`. Migraciones en `supabase/migrations/` (nunca editar una aplicada); pruebas de RLS en `supabase/tests/rls.sql`.
- n8n para tareas programadas, worker Python + FFmpeg para vídeo, Claude API para agentes.
- Pruebas: Vitest + Testing Library (`npm test`); verificación visual con Playwright.

## Estructura
- `src/lib/` dominio y configuración: `platforms.ts`, `agents.ts`, `models.ts`, `types.ts`, `data.ts` (ÚNICA capa de datos), `supabase.ts`.
- `src/components/ui/` piezas reutilizables (PageHeader, Panel, Stat, EmptyState, Button, Segmented, Badge, PlatformMark).
- `src/components/layout/` Shell y Sidebar.
- `src/pages/` biblioteca (`Library`, `Folder`, `Collection`) y una página por herramienta.

## Reglas de desarrollo
- **Nada de datos inventados.** Sin datos: `Stat` con `value={null}` (muestra "—") o `EmptyState`. Nunca mocks presentados como reales.
- Toda lectura/escritura pasa por `src/lib/data.ts`; las páginas no llaman a Supabase directamente.
- Secretos jamás en `src/` ni en variables `VITE_*`. Solo claves públicas en el navegador.
- Publicar exige aprobación humana registrada. "Publicado" solo con confirmación de la API.
- No añadas dependencias sin justificarlas en el PR.
- No borres archivos sin comprobar su uso (`grep`).
- Reutiliza componentes de `ui/` antes de crear nuevos.
- Acciones con coste o efecto externo (crear proyectos Supabase, workflows n8n, conectar cuentas, publicar): pedir permiso a Thomas.

## Diseño
Dark premium: `coal`/`graphite` para superficies, `gold` y `paper` para jerarquía, `teal` SOLO para estados activos. Tipografía del sistema de Apple (`-apple-system`, SF Pro) con Inter como alternativa; inicio con carpetas por cuenta al estilo del Finder (pedido por Thomas, 24-dic). Rojo de aviso solo para lo que espera su aprobación. Sin gradientes morados, sin texto < 12 px, sin tarjetas decorativas.

## Subagentes (`.claude/agents/`)
| Agente | Cuándo |
|---|---|
| `architect` | esquema, RLS, Edge Functions, seguridad |
| `frontend-design` | pantallas y componentes |
| `automation` | APIs de redes, n8n, pipeline de contenido, Claude |
| `qa-audit` | antes de cada PR o cierre de fase |

Delega solo tareas independientes y no triviales; un agente por ámbito de archivos; pide informes breves. Skill `close-phase` para cerrar fases.

## Contexto y tokens
Busca con `grep`/`glob` y lee fragmentos. Resume en vez de pegar código entre agentes. Las decisiones duraderas van a `ARCHITECTURE.md` o `PROJECT_STATE.md`, no solo al chat.
