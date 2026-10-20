# UAT — roadmap, arquitectura integrada y experiencia premium

> Fecha: 20/10/2026 · Complementa `docs/UAT_MATRIZ_80_REQUISITOS.md` (estado de cada requisito). **Propuesta pendiente de aprobación: no implica implementar nada, ni cambios de esquema ni de dependencias.**
> Conserva el roadmap aprobado (`ARQUITECTURA_Y_PLAN.md` §6 bis) y su numeración; las fases nuevas llevan sufijo.

## 1. Enfoque del producto

**Principio:** una plataforma comercial completa no es una interfaz con 80 opciones. Las 80 funcionalidades se organizan en **tres recorridos** y cada pantalla responde a una sola pregunta de quien la usa:

| Recorrido | Pregunta | Requisitos |
|---|---|---|
| **Crear** (pareja) | "¿Cómo queda nuestra invitación?" | 3–33, 52–55 |
| **Compartir y recibir** (pareja ↔ invitados) | "¿Quién viene y qué necesita?" | 34–51, 56–67 |
| **Operar** (plataforma) | "¿Funciona el negocio y está todo bajo control?" | 68–79 |

**Divulgación progresiva:** el editor muestra primero lo esencial (portada, saludo, ceremonia, celebración, RSVP). Secciones como alojamiento, transporte, menú o historia están disponibles pero **apagadas por defecto**, y se ofrecen como sugerencia cuando aportan valor (p. ej. "¿Tienen invitados de fuera? Añadan alojamiento"). Las funciones premium se presentan como mejoras del plan, nunca como botones que no funcionan.

## 2. Tipos de evento (requisito 4) sin desviar el producto

**Recomendación:** no añadir `eventType` todavía. Mantener D-12 abierta y **diseñar ahora para que añadirlo después sea barato**:

| Hoy (sin coste) | Cuando se apruebe D-12 |
|---|---|
| Seguir llamando "protagonistas" a `couple.names` solo en textos internos; el esquema no cambia | Columna `Invitation.eventType` con valor por defecto `wedding` (migración aditiva; las bodas existentes no cambian) |
| Nuevas secciones de contenido genéricas (historia, alojamiento, transporte, menú) sin vocabulario nupcial en el código | `TemplateManifest.eventTypes[]`: cada plantilla declara para qué eventos sirve; la galería filtra por tipo |
| Textos por defecto en `DEFAULT_TEXTS` por idioma | `DEFAULT_TEXTS[lang][eventType]`: "Nos casamos" / "¡Cumplo 40!" |
| Catálogo de secciones único | Secciones disponibles por tipo (p. ej. "Padrinos" solo en bautizos) |
| Wizard actual | Primer paso "¿Qué celebran?" solo si hay más de un tipo publicado |

Riesgos de hacerlo antes: duplicar catálogo y textos sin demanda validada y diluir el posicionamiento ("invitaciones de boda" en España y Latinoamérica). Momento recomendado: tras el lanzamiento comercial y con datos de búsqueda/demanda.

## 3. Experiencia visual premium (requisitos 13–17)

### 3.1 Dónde vive

| Pieza | Ubicación | Motivo |
|---|---|---|
| Configuración (estilo de sobre, papel, forro, lacre, iniciales, animación) | **Documento** (`doc.theme.envelope`, ya existe con `paper` y `seal`; se amplía) + valores por defecto en el **manifiesto de la plantilla** | Cambiar de plantilla no pierde la elección (RF-03); cada plantilla propone su sobre |
| Componentes visuales (sobre, lacre, tarjeta) | **Motor de plantillas** (`packages/templates/opening/`) | El mismo componente sirve al editor (vista previa "Ver apertura") y a la página pública: fidelidad 1:1 (T-2) |
| Coreografía (cuándo se muestra, gesto, música, saltar, recordar que ya se abrió) | **Sistema de presentación pública** (`/i/[slug]`, Fase 8) | Depende del contexto: primera visita, enlace personal, movimiento reducido, sin JavaScript |

Es decir: **ambos**, con una frontera clara. El motor dibuja; la página pública decide cuándo y cómo se reproduce.

### 3.2 Principios técnicos

- **Nunca bloquea la lectura.** La invitación se renderiza en el servidor completa y accesible; la apertura es una capa que se monta en el cliente encima. Sin JavaScript, o si falla, se ve la invitación directamente.
- **Siempre se puede saltar.** Botón "Ver invitación" visible desde el primer fotograma; se abre con toque, clic, Intro o Espacio; duración total ≤ 3,5 s; tras 8 s sin interacción aparece la invitación sola.
- **Movimiento reducido.** Con `prefers-reduced-motion: reduce`: fundido de 200 ms, sin 3D, sin partículas.
- **Rendimiento.** Solo `transform` y `opacity` (GPU), sin librerías de animación pesadas: CSS + Web Animations API; SVG para lacre y forro (texturas con filtros SVG y degradados, sin imágenes grandes). Presupuesto: ≤ 15 kB de JS adicional, 0 peticiones a terceros, 60 fps en un móvil medio (CPU×4), CLS < 0,05, LCP de la pública < 2,5 s **sin contar la animación** (el contenido ya está pintado debajo).
- **Accesibilidad.** La capa es un botón con nombre accesible ("Abrir la invitación de Lucía y Tomás"), el foco pasa al título de la invitación al terminar, contraste AA en textos del sobre, lectores de pantalla no leen elementos decorativos.
- **Música.** Solo empieza tras el gesto de apertura (F-121), nunca antes; botón de silencio persistente.
- **Una vez.** Se recuerda en `sessionStorage` que ya se abrió; volver atrás no repite la animación (con opción "Ver de nuevo").
- **Originalidad.** Diseños de sobre, lacre y forro propios; ningún asset ni coreografía copiados de competidores.

### 3.3 Coreografía propuesta

1. **Sobre cerrado** (13): sobre centrado con el papel y el forro de la plantilla; nombre o "Para la familia García" si es enlace personal (38).
2. **Lacre** (14): sello SVG con las iniciales (`sealInitials`), brillo sutil en reposo.
3. **Apertura** (15): al tocar, el lacre se parte (dos mitades con rotación), la solapa gira en 3D (`rotateX`).
4. **Extracción** (16): la tarjeta (la portada real de la invitación, en miniatura) sube fuera del sobre y se expande hasta ocupar la pantalla con la técnica FLIP; el sobre se desvanece.
5. **Entrada** (17): las secciones aparecen al desplazarse (fundido + 8 px de desplazamiento, una sola vez, `IntersectionObserver`).

Configurable en el editor (hoja **Apertura**): preset de animación (3 en la beta), papel, forro, color e iniciales del lacre, activar/desactivar, botón "Ver apertura".

### 3.4 Fases y criterios

| Fase | Contenido | Para |
|---|---|---|
| **8b-1** (con la página pública) | Sobre + lacre + apertura con 1 coreografía y 3 presets de color; accesibilidad y movimiento reducido completos | **Beta** (es la seña de identidad y F-120 era P0 en la especificación) |
| **8b-2** | Extracción de la tarjeta (FLIP), entradas de sección, 2 coreografías más, forros con patrón | Lanzamiento comercial / plan premium |

Pruebas: e2e (abrir con toque y teclado, saltar, sin JS), axe en cada estado, medida de fps y CLS con CPU×4, Lighthouse móvil ≥ 90 en la pública, prueba manual en iOS Safari, Chrome Android y navegadores integrados de WhatsApp/Instagram (INC-21).

## 4. Arquitectura funcional integrada

### 4.1 Mapa de entidades (propuesta; las nuevas se crean en su fase con migración aditiva)

```
Usuario (Auth) ── 1:1 ── Pareja ── 1:N ── Evento/Invitación ── doc (InvitationDoc: contenido, secciones, tema, apertura)
                                              │                      └─ Plantilla (catálogo en código + metadatos en BD)
                                              ├── Versiones (puntos de control)
                                              ├── Archivos (fotos/vídeos de la pareja) ── Almacenamiento
                                              ├── Hogar ── 1:N ── Invitado ── Grupo(s)         [9a, nuevo]
                                              │      └── Enlace personal (token)               [9b, nuevo]
                                              ├── Respuesta RSVP ── Acompañantes (niño, menú, alergia cifrada)
                                              │      └── vinculada a Invitado/Hogar (opcional) [9b, campo nuevo]
                                              ├── Aviso de regalo (ítem del doc)                [9c]
                                              ├── Aportaciones de invitados (fotos, canciones) ── moderación [9d, nuevo]
                                              ├── Visitas agregadas por día/canal               [10b, nuevo]
                                              ├── Mesas ── Asientos                             [10b, nuevo]
                                              └── Pedido ── Pago · Plan · Promoción              [7b/7c]
Plataforma: Administrador (Role.ADMIN) · Registro de auditoría · Consentimientos · Correos · Interruptores de la beta [10c]
```

### 4.2 Conexiones clave y reglas

| Conexión | Regla |
|---|---|
| Invitación ↔ plantilla | El doc nunca depende de la plantilla (RF-03); la apertura y las secciones nuevas también |
| Pareja ↔ eventos | Un usuario, varios eventos (74); toda consulta filtra por propietario (AT-23) |
| Invitados ↔ hogares ↔ RSVP | La respuesta puede venir del enlace general (se empareja por email/nombre, revisión manual si es ambiguo) o de un enlace personal (vinculación directa) |
| Acompañantes ↔ niños ↔ menús ↔ alergias | Por persona; menús como **preguntas de opción**; alergias cifradas y fuera de exports salvo petición explícita |
| Cronograma ↔ ubicaciones ↔ calendario | Ceremonia/celebración alimentan el `.ics` y el botón "Cómo llegar"; el cronograma es informativo |
| Regalos ↔ datos bancarios | IBAN solo en la pública publicada (y para quien tenga el enlace); nunca en vistas previas compartidas |
| Contenido colaborativo ↔ almacenamiento | Cuotas por plan, moderación previa, retención ligada al evento |
| Notificaciones ↔ estadísticas | Eventos internos (nueva respuesta, nuevo regalo) → correo/resumen; estadísticas solo agregadas |
| Publicación ↔ enlaces ↔ QR | Enlace público por slug + enlaces personales por token; el QR codifica uno u otro |
| Pagos ↔ planes ↔ derechos | Un único servicio de **derechos** (`entitlements`) decide en servidor qué puede usar cada evento (publicar, apertura premium, vídeo, galería de invitados) |
| Administración | Acciones con `AuditLog`; interruptores de la beta en BD con caché corta |

### 4.3 Riesgos

| Tipo | Riesgo | Control propuesto |
|---|---|---|
| **Privacidad** | Datos de terceros (invitados), datos de salud (alergias), menores en fotos de la galería colaborativa, IBAN | DPA y política (L-4), cifrado de alergias, minimización, moderación previa y borrado de fotos de invitados, retención (boda + 90 días acordado para la beta), IBAN solo en pública |
| **Seguridad** | Enumeración de enlaces personales, subida de archivos maliciosos, XSS en textos, CSRF | Tokens ≥ 128 bits, revocables; procesado y reescritura de archivos (ya hecho para imágenes); markdown ligero sin HTML; Origin obligatorio (ya hecho) |
| **Abuso** | Spam de RSVP, subidas masivas, invitaciones con contenido ilícito, uso como hosting | Límites distribuidos (12a), honeypot, cuotas por plan, denuncia + suspensión (75), `noindex` por defecto |
| **Costes de almacenamiento** | Vídeos y galerías de invitados (el mayor coste variable) | Vídeo solo en plan premium con límites (≤ 50 MB, ≤ 60 s), transcodificación diferida, borrado tras la retención, ZIP bajo demanda con caducidad |
| **Costes de mensajería** | WhatsApp automatizado (coste por conversación) | Sin automatizar (Decisión D); `wa.me` manual |
| **Escalabilidad** | Picos de tráfico al compartir una invitación (cientos de visitas en minutos) | Página pública cacheada (ISR/CDN) e invalidada al guardar; RSVP con escritura idempotente; estadísticas agregadas por lotes |
| **Terceros** | Mapas embebidos que cargan cookies | Carga solo al pulsar "Ver mapa" |
| **Legal/comercial** | Facturación por país, precios y promociones (Ómnibus) | 7c tras decidir entidad legal (M-4) y D-5; sin precios tachados ficticios |

## 5. Roadmap actualizado

Se mantienen las fases hechas (1–4) y el orden aprobado. La UAT amplía el alcance de algunas fases y añade cuatro con sufijo.

| Orden | Fase | Requisitos UAT | Para |
|---|---|---|---|
| ✅ | 1–4 | 3, 5, 6, 8, 9, 10, 12, 23, 24, 27, 53, 80 | Hecho |
| 1 | **5 · Secciones (ampliada)** | 11, 18, 19, 20, 21, 26, 28, 29, 32, 33, 37 (editor), 42/43 (formularios), 54, 55 | Beta |
| 2 | **6 · Guardado, historial, vista previa** | 52 (vista móvil/ordenador + vista previa compartible) | Beta |
| 3 | **8 + 7a · Página pública y publicación** | 22 (contador vivo), 25 (mapa al clic), 48, 49, 50, 51, 56, 57, 59 | Beta |
| 4 | **8b-1 · Apertura premium base** (nueva) | 13, 14, 15 | Beta |
| 5 | **9a · Invitados, grupos y hogares** | 40 | Beta |
| 6 | **9b · RSVP** | 30, 31, 34, 35, 36, 37, 38, 39, 45, 63 | Beta |
| 7 | **10a · Panel del evento** | 1, 2, 60, 62, 66, 74; 72, 73 y 79 (selector es/en) se completan aquí para el lanzamiento comercial | Beta |
| 8 | **12a · Puerta de producción** | 64, 75 (mínimo: suspender + interruptores) | Requisito de la beta |
| — | **Beta gratuita** | | Validación |
| 9 | **7b · Pagos** | 68 | Comercial |
| 10 | **7c · Planes, promociones y facturación** (nueva) | 69, 70, 71 (planes por evento) | Comercial |
| 11 | **9c · Regalos** | 42, 43 (avisos y copiar IBAN) | Comercial (adelantable a la beta si lo piden) |
| 12 | **8b-2 · Apertura premium completa** | 16, 17 | Comercial / premium |
| 13 | **10c · Administración de la plataforma** (nueva) | 75, 76, 77, 78 | Comercial |
| 14 | Catálogo comercial (D-6, en paralelo desde ya) | 7, 10 (pesos) | Comercial |
| 15 | **9d · Contenido colaborativo** (nueva) | 44, 46, 47 (vídeo e invitados), 67 | Premium |
| 16 | **10b · Avanzadas** | 41, 58, 61 | Premium / posterior |
| 17 | **11 · Idiomas** | Ampliación de 79: it, pt-BR, idioma por invitado (el selector es/en del 79 va en 10a) | Posterior |
| — | Sin fecha | 4 (D-12), 65 (L-6); ampliación de 71: suscripción para profesionales | Posterior, con decisión previa |

### 5.1 Clasificación

| Grupo | Requisitos |
|---|---|
| **Imprescindibles para la beta gratuita** | 1, 2, 3, 5, 6, 8, 9, 10, 11, 12, 13, 14, 15, 19, 21, 23, 24, 26, 27, 28, 31, 34, 35, 36, 37, 39, 40, 48, 49, 50, 51, 52, 53, 54, 55, 56, 57, 59, 60, 62, 63, 64, 66, 75 (mínimo), 80 |
| **Necesarias para el lanzamiento comercial** | 7, 18, 20, 22, 29, 30, 32, 33, 38, 42, 43, 45, 68, 69, 70, 71, 72, 73, 74, 76, 77, 78, 79 |
| **Premium / diferenciación** | 16, 17, 25 (mapa embebido), 44, 46, 47 (vídeo e invitados), 61, 67 |
| **Avanzadas, posteriores** | 4, 41, 58, 65 |

Cada requisito tiene **una sola clasificación principal**. Total comprobado: **45 beta + 23 comercial + 8 premium + 4 posterior = 80**, sin duplicados. Las ampliaciones de algunos requisitos (p. ej. 71: suscripción para profesionales; 79: italiano y portugués; 13–14: variantes de sobre) figuran como notas en la matriz y en el roadmap, sin contarse dos veces.

Para no retrasar la beta, quedan **fuera** de ella: pagos, regalos con avisos, galería colaborativa, vídeo, mesas, dominios, estadísticas de visitas, tipos de evento y WhatsApp automatizado.

## 6. Dependencias y riesgos técnicos del plan

| Dependencia / riesgo | Afecta a | Mitigación |
|---|---|---|
| Página pública (8) es la base de casi todo lo visible para invitados | 13–17, 22, 25, 34–51, 56–59 | Hacerla pronto y bien (caché, accesibilidad, rendimiento) |
| Modelo de invitados (9a) antes que enlaces personales y personalización | 38, 39, 30, 62 | 9a con mínimo viable; hogares y grupos desde el principio (condición 5) |
| Puerta de producción (12a): correo, almacenamiento, límites distribuidos, política | Beta entera | Preparar en paralelo a 9a/9b |
| Nuevas secciones en el motor (historia, menú, alojamiento, transporte) | 20, 29, 32, 33 | Sin migración de BD: solo esquema del documento con valores por defecto; prueba de RF-03 sobre todo el catálogo |
| Derechos por plan (entitlements) antes de vender funciones premium | 16, 17, 46, 47, 61 | Diseñarlo en 7b aunque todo sea gratis en la beta |
| Catálogo comercial (D-6) | Percepción de calidad en la beta | En paralelo desde ya |
| Pruebas en navegadores reales (INC-21) | Apertura premium, cookies, `<dialog>` | Sesión de pruebas manuales antes de la beta |

## 7. Experiencia de usuario por rol

### 7.1 Pareja

1. **Crear** (≤ 3 min): wizard actual → diseño → guardar con email → editor.
2. **Personalizar**: tocar para editar; panel de secciones con interruptores y orden; sugerencias de secciones; hoja Apertura con "Ver apertura"; indicador de guardado siempre visible.
3. **Revisar**: vista móvil/ordenador; vista previa compartible para la pareja o la familia (solo lectura).
4. **Publicar y compartir**: elegir enlace, publicar, compartir por WhatsApp/correo/QR; enlaces personales por hogar.
5. **Gestionar**: panel con pestañas Resumen · Invitados · Respuestas · Regalos · Compartir · Ajustes; avisos por correo; exportar a Excel.

### 7.2 Invitado (sin cuenta, desde el móvil)

1. Abre el enlace (WhatsApp) → **apertura** (≤ 3,5 s, saltable) → invitación.
2. Lee: cuándo, dónde (cómo llegar), programa, vestimenta, alojamiento.
3. **Confirma** en < 60 s: asistencia, acompañantes, niños, menú, alergias, canción; recibe confirmación por correo con el `.ics`.
4. Opcional: añadir al calendario, avisar de un regalo, subir fotos después de la boda (premium).

### 7.3 Administración de la plataforma

1. Buscar evento o usuario; ver estado, pedidos y denuncias.
2. Suspender/reactivar con motivo (queda en el registro).
3. Interruptores de la beta, plantillas visibles, precios y promociones con vigencias.
4. Atender derechos RGPD (exportar/borrar).

## 8. Recomendación: próximas funcionalidades

1. **Fase 5 ampliada (siguiente):** activar/ordenar secciones (54, 55), formularios del resto de secciones (11, 18, 19, 28, 42/43 formularios), fecha del evento en el editor (21), "Cómo llegar" (26) y las secciones nuevas de contenido **historia, alojamiento, transporte y menú informativo** (20, 32, 33, 29). Todo sin migraciones de BD.
2. **Fase 6 núcleo:** vista previa móvil/ordenador y compartible (52).
3. **Fase 8 + 7a + 8b-1:** página pública con apertura premium base (13–15), publicar, QR, WhatsApp, correo, calendario (48–51, 56, 57, 59).
4. Después, según el roadmap: 9a → 9b → 10a → 12a → beta.

En paralelo: catálogo comercial (D-6) con sobres y lacres propios para cada plantilla.

### 8.1 Decisiones que necesito que apruebes

> **Estado (20/10/2026):** U-1, U-2 y U-7 **aprobadas con ajustes** (ver `DECISIONES_PRODUCTO_PENDIENTES.md` §0.2). U-3 y U-8 pendientes antes de la Fase 8. U-4, U-5 y U-6 pendientes, sin bloquear la beta. La tabla se conserva como se propuso.

| # | Decisión | Propuesta |
|---|---|---|
| U-1 | Adoptar esta matriz y esta clasificación (beta / comercial / premium / posterior) | Sí |
| U-2 | Ampliar la Fase 5 con 4 secciones nuevas (historia, alojamiento, transporte, menú informativo) | Sí, apagadas por defecto |
| U-3 | Crear la fase **8b** (apertura premium) y llevar su parte base (13–15) a la beta | Sí |
| U-4 | Crear las fases **7c** (planes, promociones, facturación), **9d** (contenido colaborativo) y **10c** (administración) | Sí |
| U-5 | Tipos de evento (4): mantener D-12 abierta y preparar el diseño sin `eventType` por ahora | Sí |
| U-6 | Modelo de negocio: planes **por evento** (p. ej. Esencial / Premium) en el lanzamiento; suscripción solo para profesionales, más adelante | Propuesta; requiere D-5 |
| U-7 | Selección de menú por invitado como **preguntas de opción** del RSVP (no un módulo aparte) | Sí |
| U-8 | Mapas embebidos solo con carga al pulsar (privacidad) | Sí |
