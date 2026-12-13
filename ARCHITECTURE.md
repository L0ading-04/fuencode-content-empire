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
- **Modelos**: Sonnet 5.5 por defecto, Opus 5.5 para estrategia y guiones de alto valor, Haiku 5.5 para tareas masivas. Precios en `src/lib/models.ts`.
- **Aprobación humana** obligatoria antes de publicar.

## APIs de redes (dic-2026)
| | Requisitos | Límites | Riesgos |
|---|---|---|---|
| Instagram Graph API | Cuenta profesional; `instagram_business_basic` + `instagram_business_content_publish` | 100 posts API / 24 h | Vídeo en URL pública; App Review solo para terceros |
| TikTok Content Posting | App + `video.publish`; UX obligatoria | ≈15 posts/día/cuenta; sin auditoría 5 usuarios/24 h | Sin auditoría todo privado (`SELF_ONLY`) |
| YouTube Data API v3 | OAuth `youtube.upload` | 100 subidas/día, 10.000 unidades/día | Tokens de 7 días en modo Testing |
