# Auditoría UAT — matriz de trazabilidad de los 80 requisitos

> Fecha: 20/10/2026 · Base: commit `7e09f0f` (Fase 4 cerrada) + correcciones locales sin commit (arranque sin plugin de next-intl, lint, autoguardado en desarrollo, `iniciar.sh`). **Documento de planificación: no implica implementar nada.**
> Fuente: requisitos UAT de la propietaria (80), código real del repositorio, `ARQUITECTURA_Y_PLAN.md` (§6 bis), `DECISIONES_PRODUCTO_PENDIENTES.md`, `DISENO_TECNICO_FASE4.md`, especificación (`especificacion_matrimonio_pro/`).

## 0. Criterios de la auditoría

**Estados** (solo cuenta lo que funciona de verdad, con pruebas automáticas):

| Estado | Significa |
|---|---|
| ✅ Implementada | Funciona de punta a punta y tiene pruebas automáticas en verde |
| 🟡 Parcial | Existe una parte que funciona (p. ej. motor o modelo probados) pero la persona usuaria no puede completar la tarea |
| 🔵 Planificada | Está en el roadmap aprobado o en la especificación, pero no hay código que funcione (como mucho, un modelo de datos sin usar) |
| ⚪ No contemplada | No aparece en el plan ni en el código |

**Prioridad** (propuesta): **P0** imprescindible para la beta gratuita · **P1** necesaria para el lanzamiento comercial · **P2** premium/diferenciación · **P3** avanzada, posterior.

**Fases**: las del roadmap aprobado (`ARQUITECTURA_Y_PLAN.md` §6 bis: 4 ✅ → 5 → 6 → 8 + 7a → 9a → 9b → 10a → 12a → beta → 7b → 9c → 10b → 11 → 12b). Fases **nuevas propuestas** (con sufijo, sin renumerar): **8b** experiencia de apertura premium · **9d** contenido colaborativo de invitados · **7c** planes, promociones y facturación · **10c** administración de la plataforma · **D-12** otros tipos de evento.

## 1. Resumen

| Estado | Nº | Requisitos |
|---|---|---|
| ✅ Implementada | 12 | 3, 5, 6, 8, 9, 10, 12, 23, 24, 27, 53, 80 (en las pantallas que existen) |
| 🟡 Parcial | 32 | 1, 2, 7, 11, 13, 14, 18, 19, 21, 22, 25, 26, 28, 31, 42, 43, 45, 47, 49, 52, 54, 55, 57, 59, 60, 62, 64, 74, 75, 77, 78, 79 |
| 🔵 Planificada | 21 | 15, 17, 34, 35, 36, 37, 38, 39, 40, 41, 44, 46, 48, 50, 56, 58, 61, 63, 66, 68, 69 |
| ⚪ No contemplada | 15 | 4, 16, 20, 29, 30, 32, 33, 51, 65, 67, 70, 71, 72, 73, 76 |
| **Total** | **80** | |

> Lectura honesta: el producto actual cubre bien **crear y diseñar** una invitación (wizard, catálogo, editor con autoguardado). Todavía **no se puede publicar ni compartir**, y no existe nada del lado del **invitado** (página pública, RSVP, regalos) ni del **negocio** (pagos, administración). El modelo de datos anticipa parte de ello, pero un modelo sin uso no cuenta como funcionalidad.

## 2. Matriz

### 2.1 Cuenta, panel y creación (1–8)

| # | Funcionalidad | Estado | Evidencia | Qué falta | Dependencias | Prio | Fase | Criterio de aceptación verificable |
|---|---|---|---|---|---|---|---|---|
| 1 | Registro e inicio de sesión | 🟡 | Enlace mágico Auth.js (`server/auth/*`, `/acceso`), verificación del email del borrador (INC-9), e2e de acceso | Página "Mi cuenta" (email, idioma, borrar cuenta), correo real en producción, opcional Google | Correo de producción (D-10), política de privacidad | P0 | 10a + 12a | Una persona nueva crea su invitación, confirma su email, entra en el panel desde otro dispositivo con el enlace mágico y puede cerrar sesión y borrar su cuenta |
| 2 | Panel principal del usuario | 🟡 | `/panel` (lista), `/panel/[slug]` (resumen: estado, días, confirmados, "Editar") | Accesos a publicar, compartir, invitados, respuestas, regalos; estado de completitud (`completeness()` ya existe en el motor) | 8, 9a, 9b | P0 | 10a | Desde el panel se llega en ≤ 2 clics a editar, compartir, invitados y respuestas de cada evento |
| 3 | Creación paso a paso | ✅ | Wizard nombres → fecha → estilo → propuesta → galería → guardar (`features/wizard`), e2e | — (mejoras de copy y onboarding en UX) | — | P0 | 2–3 ✅ | — (cumplido: e2e `wizard.spec.ts`) |
| 4 | Selección de tipo de evento | ⚪ | Decisión D-12 abierta; sin `eventType` | Ver `UAT_ROADMAP_Y_ARQUITECTURA.md` §2 (diseño de ampliación sin tocarlo ahora) | Catálogo por tipo, textos por tipo | P3 | D-12 | Al crear se elige "Boda/Cumpleaños/…"; cada tipo muestra solo sus plantillas, textos y secciones; una boda existente no cambia |
| 5 | Datos de los protagonistas | ✅ | Nombres, conector y monograma (wizard + hoja Portada), validación en servidor | Foto/biografía por protagonista → se cubre con #20 | — | P0 | 2/4 ✅ | — (cumplido: AT-06 adaptada) |
| 6 | Selección de estilos | ✅ | Paso Estilo + propuesta (reveal) + filtros por estilo/color | — | Catálogo definitivo (#7) | P0 | 3 ✅ | — |
| 7 | Catálogo de plantillas | 🟡 | 4 composiciones × 2 paletas **provisionales** (`dev-*`), galería, vista completa | Catálogo comercial (D-6): 8–12 diseños propios, más paletas, pesos tipográficos (INC-13) | Diseño visual (D-6), plan en `PLAN_MEJORA_CATALOGO.md` | P1 | Paralelo (D-6) | ≥ 8 diseños aprobados, todos AA, retirado el prefijo `dev-`, prueba con 5 parejas: ≥ 70 % elige uno sin cambios |
| 8 | Editor visual interactivo | ✅ | Fase 4: tocar para editar, hojas, deshacer/rehacer, vista en vivo (RF-04 25 ms), autoguardado; 104 e2e | Formularios del resto de secciones (Fase 5) | — | P0 | 4 ✅ | — (cumplido) |

### 2.2 Personalización y contenido (9–33)

| # | Funcionalidad | Estado | Evidencia | Qué falta | Dependencias | Prio | Fase | Criterio de aceptación verificable |
|---|---|---|---|---|---|---|---|---|
| 9 | Personalización de colores | ✅ | Hoja Colores: paletas + 5 tokens con control AA (cliente y servidor) | — | — | P0 | 4 ✅ | — |
| 10 | Personalización de tipografías | ✅ | Hoja Tipografía (7 fuentes OFL locales) | Pesos 600/700 (INC-13), más pares | Catálogo (D-6) | P0 | 4 ✅ | — |
| 11 | Personalización de textos | 🟡 | Hojas Portada, Saludo, Ceremonia, Celebración, Programa + formato | Textos de cuenta atrás, galería, vestimenta, regalos, agenda, RSVP, pie | — | P0 | 5 | Todo texto visible de la invitación se puede editar o tiene un valor por defecto editable |
| 12 | Portada de la invitación | ✅ | Hoja Portada: nombres, frase, fecha visible, lugar, foto con encuadre (WebP sin EXIF) | Vídeo de portada (post-MVP) | — | P0 | 4 ✅ | — |
| 13 | Sobre digital animado | 🟡 | Solo datos: `theme.envelope` (papel, lacre) en el esquema; `sealInitials()` en el motor. **No se pinta** | Componente de sobre, configuración en el editor | Página pública (8) | P0 (variantes adicionales: ampliación en 8b-2) | 8b | Al abrir el enlace público aparece el sobre con el color de papel elegido; con movimiento reducido, transición sin animación |
| 14 | Sello de lacre animado | 🟡 | Igual que 13 (`seal`, `sealInitials`) | SVG del lacre con iniciales, animación de ruptura | 13 | P0 (variantes adicionales: ampliación en 8b-2) | 8b | El lacre muestra las iniciales derivadas de los nombres y su color; se rompe al abrir |
| 15 | Apertura interactiva del sobre | 🔵 | F-120 en especificación (Fase 8) | Interacción tocar/deslizar, botón "Saltar", teclado | 13, 14, 8 | P0 | 8b | Se abre con toque, clic, Intro o Espacio; "Ver invitación sin animación" siempre visible; nunca bloquea el contenido > 4 s |
| 16 | Extracción animada de la tarjeta | ⚪ | — | Animación tarjeta que sale del sobre y se convierte en la invitación (técnica FLIP) | 15 | P2 | 8b | La tarjeta sale y se expande a 60 fps en un móvil medio (CPU×4); sin saltos de diseño (CLS < 0,05) |
| 17 | Animaciones de entrada y transiciones | 🔵 | F-063 (un sobre) en la especificación; nada en el renderizador | Aparición sutil de secciones al desplazarse; transiciones de hoja en el editor | 8 | P2 | 8b | Animaciones solo de `transform`/`opacity`, una vez por sección, desactivadas con `prefers-reduced-motion`; Lighthouse móvil de la página pública ≥ 90 |
| 18 | Música de fondo | 🟡 | Esquema `music` (YouTube, autoplay) | Hoja Música (Fase 5), reproductor en la página pública que suena solo tras un gesto (F-121); restringir a YouTube (D-7, P1-10) | 8, decisión D-7 | P1 | 5 + 8 | Con música configurada, suena tras el toque de apertura; botón de silencio visible; sin música no aparece ningún control |
| 19 | Galería de fotografías | 🟡 | Sección `gallery` en renderizador y esquema (≤ 30 fotos); subida de imágenes ya probada (solo portada) | Hoja Galería con subida múltiple, orden, encuadre, texto alternativo; visor a pantalla completa en la pública | Almacenamiento de producción (12a) | P0 | 5 (+8 visor) | La pareja sube 12 fotos, las ordena y se ven en la invitación; cada foto sin EXIF; visor accesible con teclado |
| 20 | Historia de los protagonistas | ⚪ | — | Nueva sección `story` (hitos con fecha, texto y foto opcional) | Motor (nuevo `SectionId`, sin migración de BD) | P1 | 5 | La pareja añade 3 hitos con foto; se ven en orden cronológico; la sección se puede apagar |
| 21 | Fecha y hora del evento | 🟡 | Wizard: fecha validada (C-4) y zona horaria; hora de ceremonia/celebración en el editor | Editar fecha, hora y zona del evento **en el editor** (hoy solo en el wizard) | — | P0 | 5 | Cambiar la fecha en el editor actualiza portada, cuenta atrás y .ics; validación de rango igual que en el wizard |
| 22 | Cuenta regresiva animada | 🟡 | Sección `countdown`: muestra días (cálculo por zona horaria probado), estática | Contador vivo (días/horas/minutos) en la página pública, animación sutil, textos editables | 8 | P1 | 5 + 8 | El contador se actualiza cada segundo en la pública sin consumo apreciable (pausado en pestaña oculta); con movimiento reducido no anima |
| 23 | Información de la ceremonia | ✅ | Hoja Ceremonia (título, hora, lugar, dirección, búsqueda de mapa, nota) | — | — | P0 | 4 ✅ | — |
| 24 | Información de la celebración | ✅ | Hoja Celebración | — | — | P0 | 4 ✅ | — |
| 25 | Ubicaciones y mapas interactivos | 🟡 | Enlace a Google Maps por búsqueda (`mapsUrl`), opción ocultar | Mapa embebido **opcional y con carga al hacer clic** (privacidad: sin cookies de terceros hasta que el invitado lo pida); coordenadas | Decisión de proveedor de mapas | P2 | 8 | El mapa no se carga hasta pulsar "Ver mapa"; sin esa acción no hay peticiones a terceros |
| 26 | Botón de cómo llegar | 🟡 | Botón de mapa (búsqueda) | Enlace de **ruta** (`/maps/dir/?api=1&destination=`) y opción Apple Maps/Waze | — | P0 | 5 | El botón abre la ruta hasta el lugar en la app de mapas del móvil |
| 27 | Cronograma del evento | ✅ | Hoja Programa (añadir, ordenar, quitar) | Iconos por momento (opcional) | — | P0 | 4 ✅ | — |
| 28 | Código de vestimenta | 🟡 | Sección `dresscode` (texto, paleta, enlace inspiración) en renderizador | Hoja de edición | — | P0 | 5 | La pareja edita vestimenta y paleta sugerida; se ve en la invitación |
| 29 | Información del menú | ⚪ | — | Nueva sección `menu` (platos por tiempo, opciones) | Motor (nueva sección) | P1 | 5 | Sección menú editable y apagable |
| 30 | Selección de menú por invitado | ⚪ | Preguntas personalizadas solo de texto libre | Preguntas de **opción** (p. ej. carne/pescado/vegetariano) en el RSVP y recuento en el panel | 9b | P1 | 9b | El invitado elige un menú por persona (también acompañantes); el panel muestra el total por opción y lo exporta |
| 31 | Alergias e intolerancias | 🟡 | `rsvp.fields.dietary` en el esquema; columna `Rsvp.dietaryEnc` y `RsvpCompanion.dietaryEnc` **sin código de cifrado** | Formulario RSVP, cifrado AES-256-GCM real, acceso restringido, retención | 9b, `DATA_ENCRYPTION_KEY` | P0 | 9b | La alergia se guarda cifrada (verificable en BD), solo la ve la pareja y se borra con la invitación |
| 32 | Hoteles y alojamientos | ⚪ | — | Sección `stay` (alojamientos con enlace, código de descuento, distancia) | Motor (nueva sección) | P1 | 5 | La pareja añade 2 hoteles con enlace; se muestran con botón "Reservar" |
| 33 | Información de transporte | ⚪ | — | Sección `transport` (autobuses, horarios, aparcamiento) | Motor (nueva sección) | P1 | 5 | Sección editable con horarios; aparece en el menú de la invitación |

### 2.3 Invitados, RSVP y regalos (34–49)

| # | Funcionalidad | Estado | Evidencia | Qué falta | Dependencias | Prio | Fase | Criterio de aceptación verificable |
|---|---|---|---|---|---|---|---|---|
| 34 | Confirmación de asistencia (RSVP) | 🔵 | Modelos `Rsvp`, `RsvpCompanion`; renderizador muestra aviso "se activará al publicar"; resumen del panel ya cuenta respuestas | Formulario público, deduplicación (BL-7), honeypot, límites, correo de confirmación | 8, 9a | P0 | 9b | AT-18: un invitado confirma en < 60 s desde el móvil; reenviar actualiza sin duplicar |
| 35 | Gestión de acompañantes | 🔵 | `RsvpCompanion`, `rsvp.fields.companions` | Formulario, límite de plazas por invitado/hogar | 34, 40 | P0 | 9b | El invitado no puede añadir más acompañantes que las plazas asignadas |
| 36 | Gestión de niños | 🔵 | `RsvpCompanion.isChild`, `rsvp.fields.children` | Formulario y recuento | 34 | P0 | 9b | El panel separa adultos y niños (ya probado en el cálculo del resumen) con datos reales del formulario |
| 37 | Preguntas personalizadas | 🔵 | `doc.rsvp.questions` (≤ 6, BL-7), `Rsvp.answers` | Editor de preguntas (Fase 5), tipos texto/opción/sí-no, respuestas en el panel | 34 | P0 | 5 + 9b | AT-19: máximo 6 preguntas; las respuestas aparecen en el panel y en el export |
| 38 | Invitaciones personalizadas por destinatario | 🔵 | Aprobado (condición 6: enlaces personales) | Saludo con el nombre del invitado/hogar, plazas y secciones visibles según grupo | 39, 40 | P1 | 9b | Al abrir su enlace, el invitado ve "Querida familia García" y sus plazas |
| 39 | Enlaces individuales para invitados | 🔵 | Condición 6 aprobada; sin modelo | Token por invitado/hogar (≥ 128 bits), revocable | 40 | P0 | 9b | Cada hogar tiene su enlace; uno revocado deja de funcionar; desde el enlace general no se ve la lista |
| 40 | Gestión de lista de invitados | 🔵 | Fase 9a aprobada (invitados, grupos y hogares, CSV) | **Modelo nuevo** (Guest, Household, Group), alta manual, CSV, duplicados | Migración, DPA (L-4) | P0 | 9a | Un CSV de 500 filas se previsualiza, se corrigen errores y se importa sin duplicados; borrado individual |
| 41 | Organizador de mesas | 🔵 | F-144 (add-on post-MVP) | Modelo de mesas, arrastrar invitados, PDF | 40 | P3 | 10b | Asignar 120 invitados a 12 mesas por arrastre en escritorio y lista en móvil; exportable |
| 42 | Lista o mesa de regalos | 🟡 | `gifts.registry` en esquema, lista en el renderizador, regla "el más elegido" probada, modelo `GiftNotice` | Hoja Regalos (Fase 5), aviso de regalo del invitado (F-124), recuento en el panel | 8, 9c | P1 | 5 + 9c | AT-21: el invitado avisa del regalo; el panel lo muestra; el ítem más elegido se marca |
| 43 | Datos bancarios para regalos | 🟡 | `gifts.accounts` (≤ 2), caja bancaria solo con IBAN/alias (BL-1.9), `bankCopyText()` | Hoja de edición, botón "Copiar" en la pública, aviso de privacidad | 8 | P1 | 5 + 8 | El invitado copia el IBAN con un toque; el IBAN no aparece en el HTML de la vista previa compartida sin publicar |
| 44 | Playlist colaborativa | 🔵 | F-150 (post-MVP) | Lista de canciones propuestas por invitados, votos, export | 34 | P2 | 9d | Los invitados proponen canciones; la pareja exporta la lista |
| 45 | Solicitud de canciones | 🟡 | `rsvp.fields.song`, `Rsvp.song` | Campo en el formulario RSVP, lista en el panel | 34 | P1 | 9b | La canción pedida aparece en el panel y en el export |
| 46 | Galería colaborativa de invitados | 🔵 | F-146 (post-MVP) | Subida de invitados, moderación previa, retención | 47, moderación | P2 | 9d | Las fotos de invitados no se publican hasta que la pareja las aprueba |
| 47 | Subida de fotografías y vídeos | 🟡 | Subida de **imágenes de la pareja** (portada) con sharp, cuota, propiedad, limpieza; sin vídeo | Galería múltiple (Fase 5); vídeo (transcodificación, límites); subida de invitados (9d) | Almacenamiento producción (12a), coste | P2 (las fotos de la pareja se cubren en el requisito 19, beta) | 9d | Fotos ≤ 10 MB convertidas a WebP; vídeo ≤ 50 MB y ≤ 60 s, con portada; cuotas visibles |
| 48 | Generación de códigos QR | 🔵 | `AssetKind.QR` en el esquema; P1-8 | QR generado localmente (sin servicios externos), descarga PNG/SVG | 56 | P0 | 8 | El QR del enlace público se descarga y, escaneado, abre la invitación |
| 49 | Añadir evento al calendario | 🟡 | `buildIcs()` probado (AT-20, zona horaria correcta); aviso "se activará" | Descarga del .ics y enlace Google Calendar en la pública | 8 | P0 | 8 | El .ics abre en iOS/Android/Outlook con la hora correcta de la zona del evento |

### 2.4 Compartir, publicar y gestionar (50–67)

| # | Funcionalidad | Estado | Evidencia | Qué falta | Dependencias | Prio | Fase | Criterio de aceptación verificable |
|---|---|---|---|---|---|---|---|---|
| 50 | Compartir por WhatsApp | 🔵 | P1-8; `RsvpChannel.WHATSAPP` | Botón con mensaje prellenado (`wa.me`), por invitado si hay enlaces personales | 56, 39 | P0 | 8 | Desde el móvil se abre WhatsApp con el mensaje y el enlace correctos |
| 51 | Compartir por correo electrónico | ⚪ | — | `mailto:` con asunto y cuerpo; envío desde la plataforma solo más adelante (consentimiento) | 56 | P0 (envío desde la plataforma: ampliación posterior) | 8 | El botón abre el cliente de correo con el enlace |
| 52 | Vista previa en móvil y ordenador | 🟡 | Editor: vista en marco de teléfono (escritorio) y a pantalla completa (móvil) | Selector "móvil / ordenador" en el editor; vista previa compartible privada (F-091) | 6 | P0 | 6 | La pareja cambia entre vista móvil y escritorio y comparte una vista previa de solo lectura sin exponer la clave |
| 53 | Guardado automático | ✅ | Autoguardado con estados, conflictos, copia local; verificado en producción y en desarrollo | — | — | P0 | 4 ✅ | — |
| 54 | Reordenación de secciones | 🟡 | `moveSection`, `canMove` probados en el motor; portada fija | Interfaz (subir/bajar y arrastrar) | — | P0 | 5 | AT-08: subir "Cuenta atrás" la coloca antes de "Saludo" en el documento y en la vista |
| 55 | Activación y desactivación de apartados | 🟡 | `setSectionEnabled`, `DEFAULT_ENABLED` probados | Interfaz con interruptores y aviso (F-052) | — | P0 | 5 | AT-08: apagar "Fiesta" la quita de la vista y del menú; aviso con acceso a Secciones |
| 56 | Publicación de invitaciones | 🔵 | `InvitationStatus.PUBLISHED`, `publishedAt`, `expiresAt` en el modelo; sin endpoint | Publicar/despublicar (7a), página pública, origen `beta` de la publicación (C-8), caché | 8, 12a para la beta | P0 | 8 + 7a | AT-12: antes de publicar la URL pública da 404; tras publicar, carga en < 2,5 s (LCP móvil) |
| 57 | Enlace público personalizado | 🟡 | Slug automático a partir de los nombres (`slug.ts`), único | Página `/i/[slug]`, elegir/cambiar el slug con validación y redirección del antiguo | 56 | P0 | 8 | La pareja elige `ana-y-luis-2027`; el antiguo redirige; slugs ofensivos o reservados rechazados |
| 58 | Dominio personalizado | 🔵 | Excluido del MVP (`Domain` diferido) | DNS, certificados, verificación | 56, hosting (D-10) | P3 | 10b | Un dominio propio verificado sirve la invitación con HTTPS |
| 59 | Edición posterior a la publicación | 🟡 | El servicio ya permite guardar invitaciones `PUBLISHED` (solo bloquea caducadas/suspendidas); autoguardado | Invalidar la caché de la pública al guardar; aviso "los cambios se ven al momento" | 56 | P0 | 8 | Un cambio guardado aparece en la pública en < 60 s; las caducadas no se editan |
| 60 | Panel de administración del evento | 🟡 | Resumen del panel (estado, días, confirmados por tipo) | Pestañas Invitados, Respuestas, Regalos, Compartir, Ajustes | 9a, 9b | P0 | 10a | AT-23 completo: la pareja gestiona su evento sin ver datos de otras parejas |
| 61 | Estadísticas de visitas | 🔵 | F-149 (post-MVP); sin modelo `PageView` | Contador agregado **sin cookies ni datos personales** (por día y canal) | 56, privacidad | P2 | 10b | El panel muestra visitas por día sin almacenar IP ni identificadores |
| 62 | Estadísticas de confirmaciones | 🟡 | `summarizeRsvps()` y resumen del panel probados con datos sembrados | Datos reales (requiere 34), gráfico simple, pendientes de responder (requiere 40) | 34, 40 | P0 | 10a | El panel muestra sí/no/pendientes, adultos/niños y menús, coherentes con el export |
| 63 | Notificaciones de nuevas respuestas | 🔵 | F-143 | Aviso a la pareja por cada respuesta o resumen diario (preferencia) | 34, 64 | P0 | 9b | Cada nueva respuesta genera un correo a la pareja en < 5 min (o resumen diario si lo elige) |
| 64 | Notificaciones por correo electrónico | 🟡 | Interfaz `Mailer` + `DevFileMailer`; correos transaccionales (borrador, enlace mágico) con `EmailLog` | Proveedor real (D-10), plantillas HTML, bajas, SPF/DKIM (M-3) | 12a, D-3 | P0 | 12a | Correos entregados en bandeja de entrada (no spam) en Gmail/Outlook; registro en `EmailLog` |
| 65 | Notificaciones por WhatsApp | ⚪ | Decisión D: sin WhatsApp automatizado sin análisis de coste, permisos y cumplimiento | Análisis de la API de WhatsApp Business (plantillas, opt-in, coste por conversación) | L-6 | P3 | Sin fecha | — (requiere decisión previa) |
| 66 | Exportación de invitados a Excel | 🔵 | F-142 (MVP) | XLSX de invitados y respuestas, neutralizando fórmulas (CSV injection) | 9a, 9b | P0 | 10a | El XLSX abre en Excel con todas las columnas; celdas que empiezan por `=+-@` neutralizadas |
| 67 | Descarga de fotografías y vídeos en ZIP | ⚪ | — | Generación asíncrona del ZIP, enlace temporal | 46, 47, almacenamiento | P2 | 9d | La pareja descarga un ZIP de la galería de invitados mediante enlace que caduca a las 24 h |

### 2.5 Negocio, soporte y plataforma (68–80)

| # | Funcionalidad | Estado | Evidencia | Qué falta | Dependencias | Prio | Fase | Criterio de aceptación verificable |
|---|---|---|---|---|---|---|---|---|
| 68 | Gestión de pagos | 🔵 | Modelos `Order`, `Payment`, `ProcessedWebhook`, `PriceList`; sin código | Checkout Stripe, webhook idempotente, paywall de publicación, marca de agua (F-090) | D-4, D-5 | P1 | 7b | AT-14/AT-15: pago de prueba publica la invitación; el webhook duplicado no duplica el pedido |
| 69 | Códigos promocionales y descuentos | 🔵 | Excluido del MVP (`PromoCode` diferido); créditos para parejas de la beta en `PLAN_BETA_Y_MVP.md` §2.7 | Modelo, validación, límites de uso, sin precios tachados ficticios (D-5) | 68 | P1 | 7c | Un código válido aplica el descuento una vez por pareja; caducado o agotado se rechaza con mensaje claro |
| 70 | Historial de compras y facturación | ⚪ | Factura excluida del MVP | Historial en "Mi cuenta", factura/recibo (requisitos fiscales por país) | 68, entidad legal (M-4) | P1 | 7c | La pareja descarga el recibo/factura de su compra con los datos fiscales correctos |
| 71 | Gestión de suscripciones o planes | ⚪ | Modelo actual: **pago único por evento** (`ProductCode.INVITATION`) | Decidir planes (p. ej. Básico/Premium por evento); suscripción solo para profesionales (wedding planners) | D-5, 68 | P1 · planes por evento (suscripción para profesionales: ampliación posterior) | 7c | La pareja elige plan; las funciones premium se activan según el plan (control de derechos en servidor) |
| 72 | Soporte y contacto | ⚪ | `SupportLead` diferido | Formulario con límite anti-abuso, correo de soporte, enlace en panel y editor | 64 | P1 | 10a | Un mensaje de contacto llega al buzón de soporte con el slug del evento, sin exponer datos de invitados |
| 73 | Preguntas frecuentes | ⚪ | — | Página estática es/en, enlazada desde el panel y el pie | Marca (D-3) | P1 | 10a | Página FAQ indexable con ≥ 15 preguntas; accesible (axe 0) |
| 74 | Gestión de múltiples eventos | 🟡 | `Couple` 1:N `Invitation`; el panel lista varias | Crear otro evento desde el panel con la sesión iniciada, duplicar evento | 1, 2 | P1 | 10a | Desde el panel se crea un segundo evento sin volver a verificar el email; cada uno con su enlace |
| 75 | Administración general de la plataforma | 🟡 | `Role.ADMIN` (enum), `AuditLog`, estado `SUSPENDED` | Backoffice: buscar evento, suspender (denuncias), ver pedidos, interruptores de la beta | 12a | P0 · mínimo: suspender + interruptores de la beta (backoffice completo: ampliación en 10c) | 12a | Una persona ADMIN suspende una invitación denunciada en < 2 min y queda registrado en `AuditLog` |
| 76 | Gestión de usuarios | ⚪ | — | Buscar usuario, ver eventos, bloquear, exportar/borrar datos (derechos RGPD) | 75 | P1 | 10c | ADMIN atiende una solicitud de borrado RGPD de punta a punta y queda registrada |
| 77 | Gestión de plantillas | 🟡 | Tabla `Template` (oculta/privada/orden), `templates:sync`; manifiestos en código | Pantalla para ocultar/ordenar/destacar; alta de plantillas sigue en código (revisión y pruebas) | 75 | P1 | 10c | ADMIN oculta una plantilla y deja de aparecer en la galería al momento (F-020) |
| 78 | Gestión de precios y promociones | 🟡 | `PriceList` por mercado y moneda (seed de desarrollo) | Pantalla de precios con vigencias, promociones (#69) | 68, 69 | P1 | 10c | ADMIN programa un precio con fecha de inicio y se aplica en el checkout desde esa fecha |
| 79 | Configuración de idiomas | 🟡 | Interfaz es/en (next-intl, paridad de claves probada), `doc.lang`, textos por defecto por idioma | Selector de idioma visible; it/pt-BR (Fase 11); idioma de la invitación distinto al de la interfaz | — | P1 · selector es/en (it y pt-BR: ampliación en Fase 11) | 10a | La pareja cambia el idioma de la interfaz y, por separado, el de su invitación |
| 80 | Diseño responsive móvil/tablet/ordenador | ✅ (pantallas actuales) | e2e en escritorio y Pixel 7, pruebas a 375×667 y 1280×720, axe 0 | Proyecto e2e de tableta (768×1024); cada pantalla nueva con las mismas pruebas | — | P0 | Continuo | Cada pantalla pasa e2e y axe en móvil, tableta y escritorio sin desplazamiento horizontal |

## 3. Análisis de brechas entre la UAT y el producto actual

| Área | Lo que la UAT espera | Situación real | Brecha |
|---|---|---|---|
| **Crear y diseñar** (3, 5–12) | Crear, elegir estilo, editar con vista en vivo | Hecho y probado (Fases 2–4) | Pequeña: formularios del resto de secciones y catálogo comercial |
| **Experiencia del invitado** (13–17, 22, 25, 49) | Apertura premium, animaciones, contador vivo, mapas, calendario | Solo existe el renderizador estático usado en el editor | **Grande**: no hay página pública. Es la mayor brecha visible |
| **Contenido** (18–33) | 16 bloques de contenido | 11 secciones en el motor; 5 editables | Media: 6 secciones con formulario pendiente (Fase 5) + 5 secciones nuevas (historia, menú, alojamiento, transporte, alergias en RSVP) |
| **Invitados y RSVP** (34–41) | Lista, hogares, enlaces personales, RSVP completo | Modelos de RSVP sin usar; sin modelo de invitados | **Grande**: Fases 9a y 9b completas |
| **Regalos** (42–43) | Mesa de regalos y transferencias | Esquema y renderizado; sin formulario ni avisos | Media (5 + 9c) |
| **Colaborativo** (44–47, 67) | Playlist, galería de invitados, vídeo, ZIP | Solo subida de fotos de la pareja | Grande, pero **no bloquea la beta** |
| **Compartir y publicar** (48, 50–52, 56–59) | Publicar, QR, WhatsApp, correo, enlace propio | Nada publicable todavía | **Grande y bloqueante** para cualquier prueba con invitados reales |
| **Gestión del evento** (2, 60–66, 74) | Panel completo, estadísticas, avisos, Excel | Lista + resumen | Media-grande (10a) |
| **Negocio** (68–73) | Pagos, promociones, facturas, planes, soporte, FAQ | Modelos de pago sin código; nada más | Grande, **no bloquea la beta gratuita** |
| **Plataforma** (75–79) | Backoffice, usuarios, plantillas, precios, idiomas | Rol ADMIN sin interfaz; es/en sin selector | Media; mínimo imprescindible para la beta: suspender + interruptores |
| **Tipos de evento** (4) | Bodas, cumpleaños, bautizos… | Solo bodas (D-12 abierta) | Se pospone por diseño (ver documento de arquitectura) |

**Conclusión:** el trabajo hecho está bien orientado y no hay que rehacer nada. La beta está bloqueada por tres bloques que ya estaban en el roadmap aprobado: **página pública + publicación (8/7a)**, **invitados + RSVP (9a/9b)** y **puerta de producción (12a)**. La UAT añade un bloque de diferenciación que conviene integrar ya en el diseño de la página pública: **la experiencia de apertura premium (13–17)**.

Siguiente documento: `docs/UAT_ROADMAP_Y_ARQUITECTURA.md` (tipos de evento, experiencia premium, arquitectura integrada, riesgos, roadmap, experiencia por rol y recomendación).
