# FUENCODE CONTENT EMPIRE · Revisión visual

Fecha: 13-dic-2026 · Versión: `main` @ `c3742d6` (la que está publicada en https://l0ading-04.github.io/fuencode-content-empire/).

## Cómo se hicieron las capturas
- Son capturas **reales de la aplicación**, hechas con Playwright (Chromium) sobre el **build de producción** de `main` (`vite build` + `vite preview`). Es el mismo código que está publicado.
- No se capturó la URL pública directamente: el entorno donde se hicieron no tiene acceso de red a GitHub Pages ni a Supabase. Por eso:
  - El pie del menú lateral dice "Sin base de datos" y Settings > Conexiones dice "Supabase · No configurado". En la web real la base de datos sí está conectada.
  - Settings > Presupuestos dice "Aún no hay agentes" porque esa pestaña solo carga con base de datos (ver problema P10).
- Casi todas las pantallas están en **MODO DEMO**: datos inventados que simulan un año de uso, siempre con el aviso naranja "MODO DEMO" y la etiqueta "DEMO" en las notificaciones. No hay ninguna red social conectada de verdad.
- Las pantallas 40–43 muestran la app **sin datos** (estado real antes de conectar nada).
- Tamaños: escritorio 1440×900 (muchas de página completa), tablet iPad, móvil iPhone 13. Las de móvil y tablet muestran solo la primera pantalla.
- Paleta activa: "Coral atardecer" (la elegida por Thomas).

## Pantallas

| # | Pantalla | Captura | Qué representa |
|---|---|---|---|
| 01 | Login (escritorio) | [01-login-escritorio](screenshots/01-login-escritorio.jpg) | Acceso con Supabase Auth. Es lo primero que se ve en la web real. |
| 02 | Overview | [02-overview](screenshots/02-overview.jpg) | Panel "En directo hoy" (demo), cifras globales, vídeos que han triunfado, últimos vídeos, puesta en marcha y actividad. |
| 03 | Overview con notificaciones | [03-overview-notificaciones-en-directo](screenshots/03-overview-notificaciones-en-directo.jpg) | Notificaciones que saltan (facturación, visitas, virales) en modo demo. |
| 04 | Navegación lateral | [04-navegacion-lateral](screenshots/04-navegacion-lateral.jpg) | Menú de las 8 secciones y botón del modo demo. |
| 05 | Hover en navegación | [05-estado-hover-navegacion](screenshots/05-estado-hover-navegacion.jpg) | Estado al pasar el ratón por un elemento del menú. |
| 10 | My Accounts | [10-cuentas](screenshots/10-cuentas.jpg) | Lista de cuentas con foto, red, nicho y estado; filtros por red y temática. |
| 11 | Nueva cuenta · con el agente | [11-cuentas-nueva-con-agente](screenshots/11-cuentas-nueva-con-agente.jpg) | Panel lateral: das el tema y el agente propone nombres (necesita la clave de Claude). |
| 12 | Nueva cuenta · a mano | [12-cuentas-nueva-a-mano](screenshots/12-cuentas-nueva-a-mano.jpg) | Formulario completo de cuenta. |
| 13–17 | Perfil de cada cuenta (Vídeos) | [13](screenshots/13-cuenta-misterios-ocultos-videos.jpg) · [14](screenshots/14-cuenta-datos-curiosos-videos.jpg) · [15](screenshots/15-cuenta-historia-en-60s-videos.jpg) · [16](screenshots/16-cuenta-mente-millonaria-videos.jpg) · [17](screenshots/17-cuenta-viajes-low-cost-videos.jpg) | Portada, foto de perfil, cifras de la cuenta y cuadrícula de vídeos. |
| 18 | Vídeos ordenados por más vistos | [18-cuenta-videos-mas-vistos](screenshots/18-cuenta-videos-mas-vistos.jpg) | Selector Recientes / Más vistos. |
| 19 | Hover en vídeo | [19-estado-hover-video](screenshots/19-estado-hover-video.jpg) | Tarjeta de vídeo al pasar el ratón. |
| 20–21 | Ficha de vídeo (modal) | [20](screenshots/20-ficha-video.jpg) · [21](screenshots/21-ficha-video-guion-y-aprobacion.jpg) | Vistas, me gusta, comentarios, compartidos, interacción, % visto, evolución, fechas, coste, aprobación, idea y guion. |
| 22 | Perfil · Rendimiento | [22-cuenta-rendimiento](screenshots/22-cuenta-rendimiento.jpg) | Evolución de seguidores, dinero por mes y mejores vídeos de la cuenta. |
| 23 | Perfil · Conversación con el agente | [23-cuenta-conversacion-con-agente](screenshots/23-cuenta-conversacion-con-agente.jpg) | Chat con el agente de la cuenta, con coste por mensaje y límites. |
| 24 | Perfil · Estrategia | [24-cuenta-estrategia](screenshots/24-cuenta-estrategia.jpg) | Estrategia, público objetivo, conexión y objetivos. |
| 25 | Perfil · Configurar | [25-cuenta-configurar](screenshots/25-cuenta-configurar.jpg) | Editar la cuenta y zona de peligro. |
| 26 | AI Agents | [26-ai-agents](screenshots/26-ai-agents.jpg) | Agentes de cuenta, tablero de tareas, historial, errores y consumo. |
| 27 | Content Studio | [27-content-studio](screenshots/27-content-studio.jpg) | Pipeline de 12 pasos y lista de piezas por estado. |
| 28 | Content Studio · pieza abierta | [28-content-studio-pieza-abierta](screenshots/28-content-studio-pieza-abierta.jpg) | Panel lateral de edición: idea, guion, prompts, revisión humana. |
| 29 | Content Studio · nueva idea | [29-content-studio-nueva-idea](screenshots/29-content-studio-nueva-idea.jpg) | Crear una idea a mano. |
| 30–31 | Content Calendar | [30 semana](screenshots/30-calendario-semana.jpg) · [31 mes](screenshots/31-calendario-mes.jpg) | Publicaciones por día, filtros por red, vista semana y mes. |
| 32 | Analytics | [32-analytics](screenshots/32-analytics.jpg) | Totales, ranking de vídeos por periodo, comparativa por cuenta y cifras manuales. |
| 33 | Revenue & Costs | [33-revenue-costs](screenshots/33-revenue-costs.jpg) | Mes, rentabilidad por cuenta, ingresos y gastos (captura recortada a 6000 px). |
| 34–39 | Settings | [34 conexiones](screenshots/34-settings-conexiones.jpg) · [35 modelos](screenshots/35-settings-modelos.jpg) · [36 presupuestos](screenshots/36-settings-presupuestos.jpg) · [37 seguridad](screenshots/37-settings-seguridad.jpg) · [38 usuarios](screenshots/38-settings-usuarios.jpg) · [39 apariencia](screenshots/39-settings-apariencia.jpg) | Conexiones y requisitos de cada API, modelos y calculadora de coste, presupuestos, seguridad, usuarios y paleta de color. |
| 40–43 | Sin datos | [40 overview](screenshots/40-sin-datos-overview.jpg) · [41 cuentas](screenshots/41-sin-datos-cuentas.jpg) · [42 analytics](screenshots/42-sin-datos-analytics.jpg) · [43 settings](screenshots/43-sin-datos-settings-conexiones.jpg) | Estados vacíos: "—" en cifras y mensajes que explican qué falta. |
| 44 | Foco de teclado | [44-estado-foco-teclado](screenshots/44-estado-foco-teclado.jpg) | Anillo de foco al navegar con Tab. |
| 45 | Página 404 | [45-pagina-404](screenshots/45-pagina-404.jpg) | Ruta inexistente. |
| t01–t02 | Tablet | [t01 overview](screenshots/t01-tablet-overview.jpg) · [t02 perfil](screenshots/t02-tablet-perfil-cuenta.jpg) | iPad. |
| m01–m13 | Móvil | [m01 login](screenshots/m01-login-movil.jpg) · [m02 overview](screenshots/m02-movil-overview.jpg) · [m03 menú](screenshots/m03-movil-menu-abierto.jpg) · [m04 cuentas](screenshots/m04-movil-cuentas.jpg) · [m05 perfil](screenshots/m05-movil-perfil-cuenta.jpg) · [m06 ficha vídeo](screenshots/m06-movil-ficha-video.jpg) · [m07 agente](screenshots/m07-movil-conversacion-agente.jpg) · [m08 agents](screenshots/m08-movil-ai-agents.jpg) · [m09 studio](screenshots/m09-movil-content-studio.jpg) · [m10 calendario](screenshots/m10-movil-calendario.jpg) · [m11 analytics](screenshots/m11-movil-analytics.jpg) · [m12 revenue](screenshots/m12-movil-revenue.jpg) · [m13 settings](screenshots/m13-movil-settings.jpg) | iPhone 13. |

## Problemas visuales detectados (no corregidos: la decisión queda para la siguiente ronda)

| Id | Dónde | Problema | Captura |
|---|---|---|---|
| P1 | Móvil · Overview | En "En directo hoy" las 3 cifras no caben: "Facturado hoy" se monta encima de "Seguidores hoy". | m02 |
| P2 | Móvil · Revenue | Las cifras de la tabla se pegan ("1,89 US$1507,64 US$") y en la tarjeta de resumen "2862,77 US$" choca con "79,94 US$". El formulario se sale por la derecha. | m12 |
| P3 | Móvil · AI Agents | La lista de agentes es muy estrecha: el nombre se parte palabra por palabra. | m08 |
| P4 | Móvil · Calendario | Las publicaciones se cortan a una sola letra; la vista semana no es legible en móvil. | m10 |
| P5 | Móvil · Settings | Las pestañas no caben y se cortan ("Seguri…"); el estado "No configurado · Fase 3" se parte en 3 líneas. | m13 |
| P6 | Todas (demo) | Las notificaciones DEMO tapan contenido abajo a la derecha (en móvil, la parte baja de la pantalla). | 03, m04–m13 |
| P7 | Calendario · Mes | El título sale "Diciembre De 2026" (la "De" en mayúscula). | 31 |
| P8 | Revenue & Costs, Analytics, AI Agents | Listas sin paginar: con datos de un año las páginas son larguísimas (Revenue supera 6000 px). | 26, 32, 33 |
| P9 | Content Studio | El panel de una pieza no se cierra con Esc (la ficha de vídeo sí). | 28 |
| P10 | Settings · Presupuestos | Sin base de datos no carga los agentes ni en modo demo ("Aún no hay agentes"), aunque AI Agents sí los muestra. | 36 |
| P11 | Login | Es la única pantalla sin el fondo con luces y cristal; se ve más plana que el resto. | 01, m01 |
| P12 | Toda la app | Mezcla de idiomas: el menú está en inglés (Overview, My Accounts…) y el contenido en español. | 04 |
| P13 | Cifras de dinero | Sin separador de miles en importes ("2862,77 US$") mientras otras cifras sí lo llevan ("1.132.455"). | 02, 33 |
| P14 | Miniaturas | Las miniaturas de vídeo y las fotos de perfil son imágenes generadas (degradado + icono del nicho), no fotos reales; muchas se parecen entre sí. | 13–17 |
| P15 | Perfil | El estado "Conectada" aparece en las cuentas demo; puede confundirse con una conexión real. | 13 |

## Elementos pendientes (funcionalidad, no diseño)
- Clave de la API de Claude (Thomas la pondrá ~15–16 dic): sin ella no responden el chat de agentes ni el asistente de cuentas.
- Fase 6: conexión real con Instagram, TikTok y YouTube (OAuth oficial). Hasta entonces no hay vídeos, métricas ni fotos reales.
- Fase 8: automatizaciones con n8n y worker de vídeo (voz, montaje, subtítulos).
- Objetivos por cuenta (pestaña Estrategia > Objetivos está vacía).
- Bóveda cifrada para emails y contraseñas de las cuentas.
