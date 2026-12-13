# Informe para ChatGPT · FUENCODE CONTENT EMPIRE

Contexto: web app para gestionar con agentes de IA varias cuentas de Instagram, TikTok y YouTube. El dueño (Thomas) supervisa y aprueba cada publicación. Stack: Vite + React 18 + TypeScript + Tailwind 4, Supabase (Postgres con RLS, Auth, Edge Functions), Claude API para los agentes. Publicada en GitHub Pages. Diseño: oscuro premium con efecto cristal (glassmorphism), tipografías Fraunces / Instrument Sans / JetBrains Mono, paleta "Coral atardecer" elegida por el dueño.

Capturas: `docs/review/screenshots/` (56 imágenes). Índice y problemas: `docs/review/VISUAL_REVIEW.md`.

## Qué se ha implementado
- 8 secciones: Overview, My Accounts (+ perfil de cada cuenta), AI Agents, Content Studio, Content Calendar, Analytics, Revenue & Costs, Settings. Además login y 404.
- Login con Supabase Auth (un solo usuario; registros nuevos desactivados).
- Cuentas: crear, editar y borrar, a mano o con un asistente de IA que propone nombres.
- Perfil de cuenta tipo red social: portada, foto, cifras, cuadrícula de vídeos, rendimiento, chat con su agente, estrategia y configuración.
- Ficha de cada vídeo al pulsarlo (cifras, evolución, fechas, coste, aprobación, guion).
- Agente por cuenta con chat, presupuestos diarios y mensuales y registro del coste de cada mensaje.
- Content Studio: ideas, guiones, 12 etapas, revisión y aprobación humana obligatoria antes de programar.
- Calendario semanal y mensual de publicaciones.
- Analytics y Revenue & Costs con cifras apuntadas a mano, rentabilidad por cuenta y por vídeo.
- Modo demo (un año simulado, en directo, con notificaciones) y 4 paletas de color.

## Páginas modificadas en la última ronda
Overview (panel en directo, vídeos), My Accounts (fotos), Perfil de cuenta (rediseño completo), ficha de vídeo (nueva), Analytics (ranking), Settings (Apariencia), menú y aviso de demo (móvil).

## Funcionalidades conectadas de verdad
- Base de datos Supabase con seguridad por usuario (RLS), login, cuentas, contenido, aprobaciones, programación, ingresos, gastos, métricas manuales, registro de actividad.
- Edge Functions desplegadas para el chat de agentes y el asistente de cuentas, con límites de gasto. Les falta la clave de Claude (no responden todavía).

## Funcionalidades que siguen siendo demostración o pendientes
- Todo lo que se ve en modo demo (vídeos, vistas, ingresos, notificaciones en directo, conversaciones) es inventado y lleva la etiqueta DEMO.
- No hay ninguna red social conectada: publicar, leer métricas y fotos reales llegará en la Fase 6.
- Las miniaturas y fotos de perfil son imágenes generadas, no fotos.
- Automatizaciones (n8n) y producción de vídeo (voz, montaje, subtítulos): pendientes.

## Errores encontrados
- Un despliegue falló por una prueba que dejaba un error sin capturar; corregido (PR 12).
- La ficha de vídeo se descolocaba dentro de paneles animados; corregido con un portal.
- Problemas visuales abiertos: ver tabla P1–P15 en `VISUAL_REVIEW.md` (sobre todo móvil: cifras que se solapan, tablas estrechas, calendario ilegible, notificaciones que tapan contenido).

## Pruebas ejecutadas
- 52 pruebas automáticas (Vitest + Testing Library): navegación, cuentas, chat de agente, presupuestos, Content Studio, dinero, modo demo, perfil y ficha de vídeo. Todas pasan.
- Pruebas SQL de seguridad (RLS) y de reglas de publicación en Supabase.
- Compilación TypeScript estricta y build de producción sin errores.
- Recorrido completo con Playwright en escritorio, tablet y móvil: 56 capturas y 0 errores en la consola del navegador.

## Qué se pide a ChatGPT
Evaluar diseño y experiencia de usuario de todas las pantallas y proponer la siguiente ronda de mejoras visuales, con prioridad. No se harán cambios visuales hasta tener esa evaluación.
