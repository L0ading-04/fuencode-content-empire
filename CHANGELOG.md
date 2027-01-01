# Changelog

## 0.18.0 · 2027-01-01 · Automático, semiautomático o manual en cada vídeo
- Al aprobar un vídeo, o después, se elige cómo sale: solo en su fecha, cuando Thomas pulse «Publicar ahora», o subido por él.
- El publicador no toca los manuales ni los semiautomáticos sin confirmar. Un semiautomático cambiado de hora hay que confirmarlo otra vez.
- Manual: descargar el vídeo y pegar el enlace. Enlazar un vídeo lo saca de la cola, para que no se publique dos veces.
- Primero la migración `publish_mode`, después la función `publisher` y por último la app.

## 0.17.0 · 2026-12-29 · Envío directo a YouTube, sin Buffer
- Buffer gratis dejó de publicar solo en YouTube el 29-dic. La función `publisher` sube ahora el vídeo con la API de YouTube, que es gratuita, en las cuentas con `youtube_channel_id`. Las demás siguen por Buffer.
- Thomas da permiso a cada canal con un enlace firmado que caduca a los 3 días. El permiso se guarda en Vault y solo lo lee la función.
- "Publicado" solo cuando YouTube termina de procesarlo con la privacidad pedida.
- Secretos nuevos: `YOUTUBE_CLIENT_ID` y `YOUTUBE_CLIENT_SECRET`. Primero la migración `youtube_direct`, después la función.

## 0.16.0 · 2026-12-25 · Revisar y colocar los vídeos en el mes
- «Rechazar» en lugar de «Pedir cambios»: el motivo es opcional. El vídeo queda en «En preparación» y se puede volver a pasar a «Por aprobar».
- El inicio («Mis vídeos») enseña primero los vídeos por aprobar, después los próximos en salir y al final las carpetas; se ven y se deciden sin entrar en ninguna.
- Al aprobar se propone un vídeo cada dos días por cuenta, a las 18:00. En la última semana del mes propone ya el mes siguiente.
- Calendario: abre en vista de mes, en el mes de lo próximo programado, y al pulsar un vídeo se ve y se le cambia la fecha.
- Pruebas: 87 en Vitest.

## 0.15.0 · 2026-12-24 · Carpetas por cuenta, al estilo del Finder
- Inicio nuevo: una carpeta 3D por cuenta con sus vídeos asomando y un número rojo con lo que hay por aprobar. Overview pasa a `/resumen`.
- Dentro de cada carpeta: Por aprobar, Programados, Publicados y En preparación. Las mismas vistas existen para todas las cuentas a la vez.
- Vista rápida: ver el vídeo, ajustar título y descripción, elegir hora y «Aprobar y programar» o «Pedir cambios» en la misma pantalla; después pasa al siguiente.
- Avisos de publicación fallida, hora pasada (más de 2 h) y vídeo aprobado sin hora.
- Menú en español en tres grupos (Biblioteca, Cuentas, Herramientas) y barra de cuatro vistas en el móvil. Tipografía del sistema de Apple, con Inter como alternativa.
- Vídeos servidos por el panel (`assets.panel`): al aprobar se copian al almacén privado.
- Publicador: un vídeo de YouTube al día por cuenta (límite de Buffer gratis, hora de Madrid), aviso de «Publicado en privado» y bloqueo de cambios mientras se envía (`claimed_at`).
- Pruebas: 82 en Vitest.

## 0.14.0 · 2026-12-23 · Cristal estilo Apple, 3D y app dentro del panel
- Superficies de cristal más translúcidas con canto de luz, y tres luces de fondo a distinta profundidad que siguen al puntero.
- Relieve 3D: la cabecera de la cuenta y las miniaturas giran hacia el puntero; en el móvil se levantan al desplazarse. Se apaga con "reducir movimiento".
- Dentro del panel de la VPS (`data-embed`) el fondo es transparente.
- Móvil: las cifras largas de Overview y de la cuenta ya no se pisan.
- Pruebas: 63 en Vitest.

## 0.13.0 · 2026-12-23 · Vídeos en el estudio y entrada para n8n
- Content Studio: cada pieza puede llevar su vídeo (MP4, MOV o WebM, hasta 50 MB). Se sube con botón o arrastrando y se ve en la ficha. Cambiarlo obliga a aprobar otra vez.
- Una pieza aprobada se puede enlazar con el vídeo subido a mano a la red. Queda "sin confirmar" hasta que la API lo confirma.
- Ajustes > Automatización: claves para n8n. Solo se guarda su hash.
- Edge Function `automation`: borradores de guion con tope diario de 0,50 $ y cifras de YouTube. No aprueba, no programa y no publica.
- Pruebas: 60 en Vitest y `supabase/tests/videos_automation.sql`.

## 0.12.0 · 2026-12-13 · Ficha de cada vídeo
- Al pulsar un vídeo (perfil, Overview, Analytics) se abre su ficha: vistas, me gusta, comentarios, compartidos, interacción, % visto, veces la media de la cuenta, evolución de vistas, fechas, coste de producción, aprobación y la idea y guion de Content Studio.
- Datos reales vía `getVideoDetail` (pieza enlazada, última aprobación, métricas por publicación); en modo demo, detalle simulado y marcado DEMO.
- `Sparkline` pasa a `ui/` y se comparte; `fmtCompact` pasa a `lib/format`.

## 0.11.0 · 2026-12-13 · Perfiles de cuenta rediseñados
- Perfil tipo red social: portada, foto de perfil, nombre, @usuario y acciones; cifras de la cuenta (seguidores, vistas, vídeos, interacción, ingresos y beneficio del mes).
- Pestañas: Vídeos (cuadrícula 9:16 de 2 a 5 columnas, orden recientes/más vistos), Rendimiento (evolución de seguidores, dinero por mes, mejores vídeos), Agente, Estrategia y Configurar.
- Foto de perfil generada por cuenta (`Avatar`, con aro del color de la red) en el perfil, la lista de cuentas y las filas de vídeos; se sustituirá por la foto real al conectar la red.
- Móvil: aviso de demo compacto y solo una notificación a la vez.

## 0.10.0 · 2026-12-13 · Demo en directo y paletas de color
- Modo demo: miniaturas generadas para cada vídeo, panel "En directo hoy" con contadores que suben solos (visitas, facturado, seguidores) y notificaciones que saltan (facturación, visitas, vídeos virales, seguidores, publicaciones). Todo marcado DEMO, solo en memoria y nunca con datos reales.
- Ajustes > Apariencia: 4 paletas (Oro y turquesa, Azul océano, Esmeralda, Coral atardecer), guardadas en el navegador.

## 0.9.0 · 2026-12-13 · Vídeos que triunfan y diseño cristal
- Overview: "Vídeos que han triunfado" (top 5 por vistas, interacción, % visto y veces la media de su cuenta) y "Últimos vídeos subidos".
- Rendimiento: ranking de vídeos por periodo (30 días, 90 días, todo).
- Datos reales: vídeos publicados con métricas por publicación (`metrics.publication_id`); en modo demo, vídeos simulados.
- Diseño: glassmorphism (paneles translúcidos con desenfoque, fondo con luces oro/turquesa, campos y botones de cristal).

## 0.8.0 · 2026-12-13 · Asistente de cuentas
- "Nueva cuenta > Con el agente": das un tema y el agente propone 5 cuentas; eliges una, revisas y confirmas.
- Edge Function `account-wizard` con tope diario de 0,50 $ y registro de coste.
- Pruebas: 46 en Vitest.

## 0.7.0 · 2026-12-13 · Fase 7 y modo demo
- Ingresos y costes reales por mes y por cuenta: neto, coste por vídeo publicado, margen. Alta y borrado de ingresos y gastos manuales.
- Analítica: cifras por cuenta apuntadas a mano (marcadas "manual"), comparativa e historial.
- Overview con cifras reales y actividad reciente del registro de acciones.
- Modo demo: un año simulado, solo en memoria, con aviso fijo y escrituras bloqueadas.
- Pruebas: 44 en Vitest.

## 0.5.0 · 2026-12-13 · Fase 5 (parte manual)
- Content Studio real: crear ideas, editar guion y prompts visuales, mover por las 12 etapas, filtrar por cuenta, archivar.
- Revisión humana: enviar a revisión, aprobar o rechazar con nota (registrado en `approvals` y `audit_log`).
- Programar piezas aprobadas en el calendario y cancelar la programación. El calendario muestra el estado de cada publicación.
- Base de datos: programar solo con aprobación positiva de la misma pieza; el navegador no puede marcar nada como publicado.
- Pruebas: 34 en Vitest, 5 de SQL del flujo de aprobación.

## 0.4.0 · 2026-12-13 · Fase 4
- Agente por cuenta con chat en la ficha: responde con datos reales, guarda ideas y guiones como borrador y recuerda notas.
- Edge Function `agent-chat` con Claude, presupuestos diario y mensual, coste por mensaje y registro de acciones.
- Panel de Agentes con gasto real y Ajustes con modelo, límites y activación por agente.
- Pruebas: 29 en Vitest, 2 de precios en Deno.

## 0.3.0 · 2026-12-13 · Fase 3
- Proyecto Supabase con esquema completo, RLS por usuario y cuenta, y restricciones de aprobación y publicación.
- Login con Supabase Auth; la app exige sesión.
- Gestión real de cuentas: crear, configurar, eliminar, con registro de acciones.
- Pruebas: 25 en Vitest y 7 de RLS en SQL.

## 0.2.0 · 2026-12-13 · Fase 2
- App inicial: Vite, React 18, TypeScript, Tailwind 4, react-router, lucide-react.
- Barra lateral con 8 secciones y ficha de cuenta; diseño dark premium responsive.
- Calendario semanal/mensual, filtros de cuentas, formulario de nueva cuenta, calculadora de costes de Claude, requisitos de las APIs.
- Documentos de continuidad (CLAUDE.md, PROJECT_STATE.md, ROADMAP.md, ARCHITECTURE.md) y subagentes en `.claude/agents`.
- 18 pruebas con Vitest.
