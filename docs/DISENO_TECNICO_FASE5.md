# Diseño técnico — Fase 5 · Secciones (ampliada)

> Fecha: 20/10/2026 · Base: commit `7e09f0f` + correcciones locales sin commit. **Para revisión. No implementado. Sin migraciones de base de datos. Sin dependencias nuevas. Sin commit.**
> Decisiones de partida (aprobadas el 20/10/2026, `DECISIONES_PRODUCTO_PENDIENTES.md` §0.2): **U-1** (matriz de 80 requisitos), **U-2** (cuatro secciones nuevas y ajustes), **U-7** (preguntas del RSVP).
> Leyenda: **[E]** existe y está probado · **[N]** nuevo · **[DEC]** decisión que necesito que apruebes.

## 0. Resumen

La Fase 5 completa la edición de **todo el contenido** de la invitación y deja la estructura lista para la página pública:

- **Panel de secciones:** activar, desactivar y ordenar, con una zona **«Añadir secciones»** para descubrir las opcionales.
- **Formularios** para todas las secciones que aún no se pueden editar.
- **Cuatro secciones nuevas** con diseño propio: Historia, Alojamiento, Transporte y Menú informativo.
- **Fecha, hora y zona horaria** editables en el editor, y botón **«Cómo llegar»**.
- **Configuración del RSVP** con el nuevo constructor de preguntas (U-7).

Todo se guarda en el documento de la invitación (`InvitationDoc`) con **cambios aditivos y valores por defecto**: los borradores existentes siguen funcionando sin migración.

## 0 bis. Cómo quedará la plataforma después de la Fase 5 (en lenguaje sencillo)

**Para los novios, en el editor:**
- Ven **todas las secciones de su invitación en una lista**, en el mismo orden en que las verán sus invitados. Cada una tiene un interruptor para mostrarla u ocultarla, flechas para subirla o bajarla y un botón «Editar».
- Debajo, una zona **«Añadir secciones»** les sugiere con una imagen de ejemplo lo que pueden incorporar: Nuestra historia, Alojamiento, Transporte, Menú. Basta tocar «Añadir».
- **Todo se puede escribir y cambiar:** textos, fechas, lugares, fotos de la galería, música, regalos, vestimenta y las preguntas del formulario de confirmación.
- Siguen funcionando **tocar un texto de la invitación para editarlo**, deshacer/rehacer y el guardado automático.

**Para los invitados** (lo verán cuando exista la página pública, en la Fase 8):
- Una invitación completa: historia de la pareja como línea de tiempo con fotos, carta del menú, hoteles con botón «Reservar», horarios de autobús y botón **«Cómo llegar»**.

**En diseño:**
- Cada plantilla tiene **su propia composición**, no solo sus colores. Por ejemplo, en una el programa es una línea de tiempo y en otra una lista elegante; en una la galería es un mosaico y en otra una cuadrícula.
- Cambiar de plantilla cambia el aspecto y conserva todo lo escrito.

**En móvil:** todo se diseña primero para el teléfono (una columna, botones grandes, acciones arriba en las hojas), y se adapta después a tableta y ordenador.

**Lo que todavía no se podrá hacer (fases siguientes):**
- Publicar ni compartir la invitación.
- Que los invitados respondan.
- Ver los totales de respuestas.
- Exportar a Excel.
- La apertura con sobre.

La Fase 5 deja todo eso **preparado**: las preguntas se configuran ahora y se responderán en la Fase 9b.

## 1. Alcance

| Incluido | Requisitos | Estado de partida |
|---|---|---|
| Panel de secciones: interruptores, orden, portada fija, aviso al ocultar | 54, 55 (AT-08) | Reglas del motor [E] (`moveSection`, `setSectionEnabled`, `normalizeSections`) |
| Zona «Añadir secciones» y etiqueta «Nueva» | U-2 (descubribles) | `normalizeSections().added` [E] |
| Formularios: Cuenta atrás, Galería, Vestimenta, Regalos (datos bancarios y mesa de regalos), Agenda, Música, RSVP, Pie | 11, 18, 19, 28, 42, 43, 37 | Esquema y renderizador [E] |
| **Historia** (línea de tiempo con fotos) | 20 | [N] |
| **Alojamiento** | 32 | [N] |
| **Transporte** | 33 | [N] |
| **Menú informativo** (carta) | 29 | [N] |
| Fecha, hora y zona horaria en el editor | 21 | Validación de fecha [E] (C-4) |
| Botón «Cómo llegar» con ruta | 26 | Enlace de mapa por búsqueda [E] |
| Constructor de preguntas del RSVP (U-7) | 37 (configuración), base de 30 | Esquema mínimo [E] |
| Galería: subida múltiple, orden, encuadre, texto alternativo | 19 | Subida de imágenes [E] (solo portada) |

**Fuera de alcance** (otras fases):
- Formulario RSVP público y respuestas → 9b.
- Totales por opción y exportación a Excel → 9b y 10a. Aquí solo se diseña el esquema que los hará posibles.
- Reproductor de música y contador vivo → 8.
- Avisos de regalo → 9c.
- Apertura con sobre → 8b.
- Vídeo y fotos de invitados → 9d.

### 1.1 Qué se implementa ahora y qué queda preparado

| Tema | Se implementa en la Fase 5 | Queda preparado para | Fase |
|---|---|---|---|
| Secciones | Editar, ocultar, ordenar y añadir las 15; 4 nuevas | Que se lean en la página pública | 8 |
| Composición por plantilla | Sistema + variantes en 9 secciones para las 4 plantillas provisionales | Catálogo comercial con más plantillas y variantes | D-6 |
| Fecha y hora | Edición en el editor | Contador vivo y `.ics` descargable | 8 |
| Cómo llegar | Botón con ruta | Mapa embebido al pulsar (si se aprueba U-8) | 8 |
| Música | Configuración (YouTube) | Reproducción tras el gesto de apertura | 8 / 8b |
| Galería | Subida múltiple, orden, texto alternativo | Visor a pantalla completa en la pública | 8 |
| Regalos | Formularios de cuentas y mesa de regalos | Botón «Copiar IBAN» y avisos de regalo | 8 / 9c |
| Preguntas del RSVP | Constructor completo (tipos, obligatorias, por persona, opciones infantiles, plantillas) | Formulario de respuesta, respuestas por persona de acompañantes y niños | 9b |
| Alergias | Interruptor del campo protegido en la configuración | Guardado cifrado por persona y acceso restringido | 9b |
| Totales por opción | Identificadores estables de preguntas y opciones | Totales en el panel y exportación a Excel | 9b / 10a |
| Menú | Menú informativo (carta) | Vínculo opcional con la pregunta de menú | Posterior |

## 2. Decisiones técnicas que necesito que apruebes

| # | Decisión | Recomendación | Alternativa |
|---|---|---|---|
| F5-1 | **Cuota de fotos por invitación** (hoy 30 archivos) con galería + historia | **40 archivos** guardados: galería ≤ 24, historia ≤ 12, portada 1, más margen para sustituciones. Configurable | Mantener 30 y compartirla |
| F5-2 | Música: **solo YouTube** (D-7 provisional, P1-10) | Restringir en servidor a `youtube.com` / `youtu.be` y guardar solo el id del vídeo | Aceptar cualquier `https` (riesgo de enlaces ajenos o maliciosos) |
| F5-3 | Reordenar en **escritorio** | Botones ▲▼ en todas las pantallas **y** arrastrar con el ratón en escritorio (con alternativa de teclado) | Solo botones ▲▼ (más simple, menos fluido) |
| F5-4 | Fecha de cada hito de la Historia | **Texto libre** («Verano de 2019», «Primera cita») | Fecha estricta (ordena sola, pero rígida) |
| F5-5 | Aviso al ocultar una sección (F-052) | Aviso con acción **«Deshacer»** (y enlace a Secciones si se ocultó desde la vista) | Solo «Abrir Secciones» (especificación original) |
| F5-6 | Opciones por defecto de las plantillas de pregunta | Menú: Carne · Pescado · Vegetariano · *Infantil: Menú infantil*. Transporte: «¿Usarás el autobús?» sí/no por persona. Alojamiento: «¿Necesitas alojamiento?» sí/no | Plantillas vacías |
| F5-7 | Diferenciación visual entre plantillas | **Sistema de composición por plantilla** (§5.1): variante de estructura por sección + ritmo, en 9 secciones con 2–3 variantes; regla verificable de diferenciación | Solo tokens de color y ornamento (más barato, pero todas las invitaciones tendrían la misma estructura) |

### 2.1 Decisiones aprobadas el 20/10/2026 (con ajustes de la propietaria)

| # | Resolución |
|---|---|
| F5-1 | **Aprobada con ajustes.** 40 fotos como **capacidad técnica** (portada + galería + historia). Los **límites comerciales se configuran por plan** en un único módulo de derechos (`entitlements`), con el **límite de la beta gratuita separado** (12 fotos por invitación, ≤ 10 MB cada una, según `PLAN_BETA_Y_MVP.md` §2.3). Se mantienen la validación por contenido real, la optimización a WebP sin metadatos y la protección frente a borrar fotos en uso |
| F5-2 | **Modificada.** Música con **proveedores extensibles** (registro de fuentes autorizadas en el motor); en la Fase 5 solo se configura el proveedor aprobado (YouTube). La reproducción se hace y prueba en la Fase 8. **No se promete reproducción automática**: la opción se llama «Intentar reproducir al abrir la invitación» y depende del gesto del invitado y de las restricciones del navegador |
| F5-3 | **Aprobada.** Flechas en todos los dispositivos; arrastrar además en ordenador; accesible con teclado |
| F5-4 | **Aprobada.** Texto libre con ejemplos y límite (40 caracteres) |
| F5-5 | **Aprobada.** Ocultar no borra el contenido; «Deshacer»; los cambios se guardan solos |
| F5-6 | **Aprobada con ajustes.** Carne, Pescado, Vegetariano y Menú infantil son **ejemplos editables**; el menú infantil solo se ofrece si la invitación pide niños; la pareja puede añadir, cambiar o quitar opciones dentro de los límites |
| F5-7 | **Aprobada y prioritaria.** Diferencias reales de distribución, composición, ritmo, tipografía, tratamiento de fotos y presentación de secciones. La prueba automática de diferenciación **no sustituye la aprobación visual** de la propietaria |

### 2.2 Alcance exacto de la Etapa A (autorizada el 20/10/2026)

- **A1 Motor:** música extensible (con lectura del formato anterior), texto alternativo en fotos, esquema ampliado de preguntas del RSVP (el constructor llega en la Etapa C), enlace de ruta, compatibilidad con documentos anteriores.
- **A2 Panel de secciones:** mostrar/ocultar, ordenar (flechas y arrastre en ordenador, teclado), «Añadir secciones» con las secciones opcionales existentes, etiqueta «Nueva», aviso con Deshacer.
- **A3:** fecha, hora y zona horaria en el editor; botón «Cómo llegar» con ruta.
- **A4:** hojas de Cuenta atrás, Vestimenta, Regalos, Agenda, Confirmación de asistencia (textos, canal, datos que se piden; sin constructor de preguntas), Música y Pie.
- **A5:** galería con varias fotos, orden, texto alternativo; límites por plan (beta: 12); protección de fotos en uso.
- **No entran en la Etapa A:** las secciones Historia, Menú, Alojamiento y Transporte, ni el sistema de composición (Etapa B), ni el constructor de preguntas (Etapa C).

## 3. Modelo de datos (documento de la invitación)

**Sin migraciones de base de datos.** Cambios aditivos en el esquema del documento (`packages/template-engine/src/schema.ts`). Todos los campos nuevos tienen valor por defecto, así que los documentos guardados siguen validando.

### 3.1 Registro de secciones

```ts
SECTION_IDS = ["hero","greeting","story","countdown","ceremony","party","schedule",
               "menu","stay","transport","gallery","dresscode","gifts","calendar","rsvp"]
```

- **`DEFAULT_ENABLED` no cambia:** las cuatro nuevas nacen **apagadas** en invitaciones nuevas.
- **Borradores existentes:** `normalizeSections` [E] ya añade al final, apagadas, las secciones que falten, y las devuelve en `added`. En las invitaciones nuevas no aparecen como «Nueva», porque se crean con la lista completa.
- **Orden por defecto de invitaciones nuevas:** la historia va tras el saludo; menú, alojamiento y transporte, tras el programa. Pensado para la lectura natural: quiénes somos → cuándo y dónde → qué habrá → cómo llegar y dónde dormir.

### 3.2 Secciones nuevas

| Sección | Campos | Límites |
|---|---|---|
| `story` | `title`, `intro`, `items[]` con `{id, when (texto), title, text, photo \| null}` | ≤ 12 hitos; `when` ≤ 40, `title` ≤ 80, `text` ≤ 600 |
| `menu` | `title`, `intro`, `courses[]` con `{id, name, dishes[] {id, name, description}}`, `note` | ≤ 6 tiempos, ≤ 8 platos por tiempo; `note` ≤ 300 (p. ej. aviso de alérgenos) |
| `stay` | `title`, `intro`, `items[]` con `{id, name, address, distance, url (https), code, note}` | ≤ 8 alojamientos |
| `transport` | `title`, `intro`, `items[]` con `{id, kind: bus \| shuttle \| parking \| taxi \| other, title, time, from, to, note}` | ≤ 10 elementos |

**El menú informativo (`menu`) es independiente de la selección de menú del RSVP (U-7).** Uno describe la carta; la otra pregunta qué elige cada persona. No hay vínculo de datos entre ambos en esta fase. Una evolución posterior podría ofrecer «crear la pregunta a partir de la carta».

### 3.3 Ampliaciones de campos existentes

| Campo | Cambio | Motivo |
|---|---|---|
| `photo` (portada, galería, historia) | + `alt` (≤ 140, vacío por defecto) | Texto alternativo en la galería y la historia |
| `ceremony` / `party` | El botón abre la **ruta** (`/maps/dir/?api=1&destination=…`) en lugar de una búsqueda; texto por defecto «Cómo llegar» | Requisito 26 |
| `music.youtubeUrl` | Validación: solo YouTube (F5-2) | D-7, P1-10 |
| `textStyles` | + títulos e introducciones de las secciones nuevas en `FORMATTABLE_FIELDS` | Formato coherente |

### 3.4 Preguntas del RSVP (U-7)

```ts
question = {
  id, kind: "question" | "notice",          // "notice" = texto informativo (existe)
  type: "text" | "choice" | "yesno",         // [N] por defecto "text" (compatibilidad)
  label: string (≤ 200),
  required: boolean,                         // [N] por defecto false
  perPerson: boolean,                        // [N] cada asistente responde (titular, acompañantes, niños)
  options: [{ id, label (≤ 80), audience: "all" | "adult" | "child" }],  // [N] solo para "choice"
  preset: "menu" | "transport" | "stay" | null,                          // [N] de qué plantilla viene
}
```

**Reglas** (validadas en cliente y servidor):
- Como máximo **6 preguntas** [E] (BL-7). Los avisos no cuentan.
- Las preguntas de opción tienen entre 2 y 8 opciones.
- Si una pregunta es por persona y hay opciones solo para niños o solo para adultos, ambos grupos deben tener al menos una opción.
- Si la invitación no pide niños, las opciones infantiles se ignoran y el editor lo avisa.

**Al responder (Fase 9b),** cada persona ve las opciones de su grupo y las que son para todos.

**Ejemplo (cómo funcionará en la Fase 9b con lo que se configura ahora):**
- **Configuración:** la pareja añade la plantilla «Menú», que crea la pregunta «¿Qué menú prefieres?» de una opción, por persona y obligatoria. Las opciones son Carne, Pescado y Vegetariano para todos, y «Menú infantil» solo para niños.
- **Respuesta:** Marta confirma con su pareja y su hijo de 6 años. El formulario muestra tres bloques, uno por persona: Marta (adulta), Luis (acompañante, adulto) e Hugo (niño).
  - Marta y Luis eligen entre Carne, Pescado y Vegetariano.
  - Hugo ve también «Menú infantil».
  - No se puede enviar sin elegir, porque la pregunta es obligatoria.
- **Totales:** el panel mostrará «Carne 1 · Pescado 1 · Menú infantil 1». Se cuentan por el identificador de cada opción, así que corregir una errata en el texto no rompe el recuento.

**Alergias e intolerancias, separadas por diseño:**
- **No son una pregunta.** Siguen siendo el interruptor protegido `rsvp.fields.dietary`. En la Fase 9b se guardarán **cifradas** por persona en `Rsvp.dietaryEnc` y `RsvpCompanion.dietaryEnc` [E], con acceso solo para la pareja.
- **El editor detecta preguntas de este tipo:** si una etiqueta contiene «alergia», «intolerancia», «celiaquía» o similares, muestra un aviso con un enlace para activar el campo protegido.

**Totales y exportación (Fases 9b y 10a):** el esquema guarda identificadores estables de pregunta y opción. Así los totales por opción y el Excel futuro no dependen del texto, y la pareja puede corregir una errata sin romper el recuento.

### 3.5 Compatibilidad sin pérdida de información

| Qué | Garantía | Cómo se comprueba |
|---|---|---|
| **Borradores existentes en el servidor** | Todos los campos nuevos tienen valor por defecto; el documento de la Fase 4 valida sin cambios y se abre con las 4 secciones nuevas añadidas y ocultas | Unitaria con un documento real de la Fase 4 (copiado de las pruebas actuales) + e2e que abre un borrador creado antes del cambio |
| **Copias locales** (borrador del wizard `inv:draft` y recuperación del editor `inv:editor:<slug>`) | Ambas validan con el mismo esquema, que acepta el formato anterior por los valores por defecto; nada se descarta | Unitarias de `draft.ts` y `backup.ts` con datos en formato de la Fase 4 |
| **Versiones guardadas** (`InvitationVersion`, para restaurar en la Fase 6) | Mismo esquema con valores por defecto: una versión antigua se puede restaurar | Unitaria |
| **Autoguardado** | Sin cambios en el controlador [E]; activar, mover y añadir secciones son pasos normales del historial. Tamaño: un documento con todo al máximo cabe holgadamente en el límite de 256 kB (estimado < 90 kB) | Integración con el documento máximo |
| **Fotos** | La comprobación de propiedad **y la limpieza de huérfanas** cuentan también las fotos de galería e historia. Sin esto, la limpieza borraría fotos en uso | Integración: una foto usada solo en la historia sobrevive a la limpieza |
| **Cambio de plantilla** | Las variantes de composición solo cambian la presentación; el contenido de las 15 secciones se conserva; los colores propios siguen la regla AA [E] | Prueba sobre todo el catálogo (contenido idéntico salvo `templateId`/`paletteId`) |
| **Pestaña antigua abierta durante una actualización** | El cliente envía el documento completo que recibió del servidor (incluidos campos que no conoce); el servidor valida con el esquema nuevo | Integración: guardar un documento sin los campos nuevos los rellena por defecto sin error |

## 4. Experiencia del editor

### 4.1 Panel de secciones (escritorio: columna derecha · móvil y tableta: botón «Secciones»)

```
Secciones de su invitación
  🔒 Portada                                   [Editar ›]
  ⠿ Saludo                 ● Visible  ▲ ▼    [Editar ›]
  ⠿ Nuestra historia  Nueva ○ Oculta  ▲ ▼    [Editar ›]
  …
Estilo
  Diseño · Colores · Tipografía
Añadir secciones
  [ilustración] Nuestra historia — Cuenten cómo empezó todo   [Añadir]
  [ilustración] Alojamiento — Para invitados de fuera         [Añadir]
  [ilustración] Transporte — Autobuses y aparcamiento         [Añadir]
  [ilustración] Menú — La carta del banquete                  [Añadir]
```

- **Lista en el orden real** de la invitación. Cada fila tiene un interruptor accesible (`role="switch"`), botones ▲▼ y «Editar».
  - Portada: candado, sin interruptor ni flechas (AT-08).
  - Escritorio: además, se puede arrastrar (F5-3) con el asa ⠿; con el teclado, la fila con foco se mueve con Alt+↑/↓.
- **«Añadir secciones»:** tarjetas de las secciones opcionales que están ocultas, con miniatura renderizada con su contenido de ejemplo y una frase de valor. «Añadir» la activa, la abre en su hoja y lleva la vista a ella. Cumple el ajuste de U-2: apagadas, pero fáciles de descubrir y activar.
- **Etiqueta «Nueva»** para las secciones que el producto añadió después de crear el borrador, hasta que la persona las abre.
- **Al ocultar una sección:** aviso «Sección ocultada · Deshacer» (F5-5). Activar, desactivar o mover es **un paso del historial** (deshacer/rehacer [E]) y se **guarda solo** [E].
- **Vista en vivo:** al pasar el ratón o el foco por una fila, la vista resalta y desplaza esa sección. Tocar una sección en la vista abre su hoja [E].

### 4.2 Hojas nuevas y ampliadas

Todas usan la hoja existente [E]: Cancelar/Aplicar arriba, confirmación al descartar, foco gestionado y validación con el mismo esquema que el servidor.

| Hoja | Contenido | Detalles de experiencia |
|---|---|---|
| **Fecha y hora** | Fecha (con «Todavía no tenemos fecha»), hora, zona horaria con buscador | Mismos rangos y mensajes que el wizard; aviso: «Se actualizarán la cuenta atrás y el calendario» |
| **Historia** | Título, introducción, hitos (cuándo, título, texto, foto con encuadre y texto alternativo) | Editor de lista reutilizable (añadir, ordenar, quitar); hasta 12 hitos |
| **Menú** | Título, introducción, tiempos y platos (nombre, descripción), nota | Vista «carta» en vivo; sugerencia de tiempos (Entrantes, Principal, Postre) al empezar |
| **Alojamiento** | Hoteles: nombre, dirección, distancia, enlace de reserva (https), código de descuento, nota | Comprobación del enlace en el momento; el código se mostrará con botón «Copiar» en la pública |
| **Transporte** | Elementos con tipo (icono), título, hora, origen → destino, nota | Ordenables; iconos propios en SVG |
| **Galería** | Subida múltiple (arrastrar o elegir), orden, encuadre, texto alternativo, quitar | Progreso por foto; cuota visible («18 de 24 fotos»); mismas protecciones que la portada [E] (WebP, sin EXIF) |
| **Música** | Sin música / YouTube (pegar enlace), «reproducir automáticamente al abrir» | Vista previa del título del vídeo **sin cargar YouTube** hasta que se pulse (privacidad) |
| **Regalos** | Texto, cuentas (titular, IBAN, alias), mesa de regalos (icono, título, importe), enlace externo, permitir avisos | Comprobación del formato del IBAN; aviso: los datos bancarios solo se verán en la invitación publicada |
| **Vestimenta** | Introducción, hombres, mujeres, paleta (≤ 6 colores), enlace de inspiración | Selector de color con los colores de la plantilla sugeridos |
| **Cuenta atrás, Agenda, Pie** | Títulos y textos | — |
| **RSVP** | Tres bloques: **Canal y avisos** (correo, WhatsApp), **Datos que pedimos** (acompañantes, niños, alergias protegidas, canción, email), **Preguntas** | Ver §4.3 |

### 4.3 Constructor de preguntas del RSVP

1. **«Añadir pregunta»** ofrece las plantillas **Menú**, **Transporte**, **Alojamiento** y **Pregunta propia**. Cada plantilla rellena tipo, texto y opciones (F5-6), y todo se puede editar.
2. **Por pregunta:** tipo (texto, una opción, sí/no), texto, **obligatoria**, **una respuesta por persona** y opciones. Cada opción tiene un selector **«Para: todos · adultos · niños»**.
3. **Vista «Así lo verá el invitado»** dentro de la hoja: maqueta **no interactiva**, rotulada como tal, con el estilo de la plantilla. No hay botones que aparenten funcionar.
4. **Contador «4 de 6 preguntas»** y avisos inline: pregunta de alergias → campo protegido; opciones infantiles sin niños activados.
5. Las preguntas se pueden **reordenar**.

### 4.4 Móvil, tableta y ordenador

| Pantalla | Panel de secciones | Hojas | Vista |
|---|---|---|---|
| Móvil (< 768 px) | Pantalla completa desde la barra inferior; ▲▼ grandes (≥ 44 px), sin arrastrar para no interferir con el desplazamiento | Pantalla completa, acciones arriba [E]; listas largas plegables por elemento | Invitación a todo el ancho [E] |
| Tableta (768–1023 px) | Panel lateral de 480 px | Panel lateral [E] | Visible al lado |
| Ordenador (≥ 1024 px) | Columna derecha con arrastrar + ▲▼ | Dentro de la columna [E] | Marco de teléfono fijo [E]; selector «móvil/ordenador» llega en la Fase 6 |

## 5. Diseño visual y compatibilidad con las plantillas

### 5.1 Sistema de composición por plantilla (F5-7)

**Objetivo:** que dos plantillas no sean «la misma invitación con otros colores». Una plantilla pasa a definir cinco cosas:

1. **Portada** (ya existe: `centered`, `framed`, `arch`, `split`).
2. **Variante de composición de cada sección** (nuevo).
3. **Ritmo** entre secciones: fondos, separadores y densidad (nuevo).
4. **Ornamentos y forma de las fotos** (ampliado).
5. **Tipografía y paletas** (ya existe).

```ts
composition?: {                      // opcional: valores por defecto elegantes si falta
  greeting:  "ornament" | "letter" | "quote";          // centrado con ornamento · carta con capitular · cita grande
  countdown: "numerals" | "ring" | "minimal";          // cifras grandes · anillo SVG · línea discreta
  venue:     "card" | "split" | "centered";            // ceremonia y celebración
  schedule:  "timeline" | "list" | "columns";
  story:     "alternating" | "line" | "cards";
  menu:      "classic" | "framed" | "modern";
  info:      "cards" | "rows";                         // alojamiento y transporte
  gallery:   "grid" | "mosaic" | "strip";              // cuadrícula · mosaico · tira deslizable
  photoShape: "rounded" | "arch" | "circle";
}
rhythm?: {
  background: "plain" | "alternate" | "bands";        // fondo único · alterno · bandas a todo el ancho
  divider: "ornament" | "rule" | "space";
  density: "airy" | "balanced";
  align: "center" | "left";
}
```

**Variantes en la Fase 5:**
- **Secciones con variantes:** las 9 de la tabla (saludo, cuenta atrás, ceremonia/celebración, programa, historia, menú, alojamiento/transporte, galería y forma de foto), con 2–3 variantes cada una, más el ritmo.
- **Secciones con un único estilo cuidado:** vestimenta, regalos, agenda, RSVP y pie. Pueden ganar variantes con el catálogo comercial.

**Combinaciones de las 4 plantillas provisionales.** Sirven para validar el sistema; el catálogo definitivo (D-6) lo reutilizará:

| | Aurora | Litoral | Salvia | Noche |
|---|---|---|---|---|
| Portada | centrada | dividida | arco | enmarcada |
| Saludo | ornamento | carta | cita | ornamento |
| Cuenta atrás | cifras | mínima | anillo | cifras |
| Ceremonia/celebración | centrada | dividida | tarjeta | tarjeta |
| Programa | línea de tiempo | lista | columnas | línea de tiempo |
| Historia | alterna | línea | alterna | tarjetas |
| Menú | clásico | moderno | enmarcado | enmarcado |
| Alojamiento/transporte | tarjetas | filas | tarjetas | filas |
| Galería | mosaico | tira | cuadrícula | mosaico |
| Fotos | redondeadas | redondeadas | arco | círculo |
| Ritmo | alterno · ornamento · amplio · centrado | plano · espacio · equilibrado · izquierda | bandas · filete · amplio · centrado | bandas · ornamento · equilibrado · centrado |

**Regla verificable de diferenciación:** dos plantillas cualesquiera del catálogo difieren en la variante de al menos **4 secciones** o en el ritmo. Lo comprueba una prueba unitaria sobre los manifiestos.

**Regla de compatibilidad:**
- Las variantes **solo cambian la presentación**. Todas leen el mismo documento.
- Cualquier variante pinta cualquier documento válido (RF-03). Se comprueba combinando todas las variantes con un documento máximo y uno mínimo.
- La galería en «tira» se desplaza con el dedo y también con botones y teclado (accesible). Con movimiento reducido, sin desplazamiento animado.

### 5.2 Diseño de las secciones nuevas

**Historia, como línea de tiempo elegante:**
- **Diseño:**
  - Línea vertical fina en el color de acento, solo decorativo, con un punto por hito.
  - «Cuándo» en la fuente de títulos, en versalitas y pequeño; título y texto en las fuentes de la plantilla.
  - Foto con la forma de la plantilla (`photoShape`).
- **Alternada:** en contenedores anchos (consulta de contenedor ≥ 520 px), los hitos alternan izquierda y derecha. En móvil, una sola columna con la línea a la izquierda.
- **Fotos sin saltos de diseño:** proporción fija y carga diferida (CLS ≈ 0).
- **Sin fotos:** la composición sigue equilibrada.

**Menú, como una carta cuidada:**
- **Composición:** centrado, ancho de lectura limitado (~32 em).
- **Tiempos:** nombre en la fuente de títulos, con el ornamento de la plantilla como separador.
- **Platos:** nombre en el cuerpo y descripción en cursiva atenuada (contraste AA comprobado).
- **Estilos:**
  - `framed`: doble filete.
  - `modern`: alineado a la izquierda con números de tiempo.
- **Nota final:** opcional (p. ej. alérgenos), discreta.

**Alojamiento:** tarjetas o filas según la plantilla. Llevan nombre, distancia como etiqueta, dirección, código con aspecto de cupón, botón «Reservar» (enlace externo seguro) y «Cómo llegar».

**Transporte:**
- **Contenido de cada elemento:** iconos propios por tipo, hora destacada en la fuente de títulos y «origen → destino».
- **Lectura:** queda como un horario claro.

**Reglas comunes:**
- Textos solo con los tokens de título y texto (contraste AA garantizado). El acento, solo para adornos y bordes [E].
- Todo con unidades de contenedor (`cqw`) [E], así que se ve igual en la miniatura, el teléfono y el ordenador.
- Respetan `textStyles` (formato por campo) [E].
- Sin imágenes de terceros. Iconos y ornamentos propios en SVG.

### 5.3 Garantías de compatibilidad

- **Cambio de plantilla (RF-03):** el contenido de las 15 secciones se conserva al cambiar a cualquier plantilla y paleta. Prueba sobre todo el catálogo [E, ampliada].
- **Contraste:** prueba automática en cada combinación de plantilla, paleta y sección nueva (texto ≥ 4,5:1).
- **Revisión visual:** un script genera una **hoja de contactos** con capturas de cada sección nueva en las 8 combinaciones y en 3 anchos (360, 768 y 1280 px). Se revisa contigo antes de cerrar la fase. Las capturas no se versionan; se regeneran.

## 6. Arquitectura y módulos

| Módulo | Cambios |
|---|---|
| `packages/template-engine` | `SECTION_IDS`, esquemas de las 4 secciones, preguntas ampliadas, `alt` en fotos, reglas nuevas (`questionRules`, `directionsUrl`, `youtubeId`), textos por defecto es/en de las secciones nuevas |
| `packages/templates` | Componentes `Story`, `Menu`, `Stay`, `Transport`; sistema de composición y ritmo (`composition`, `rhythm` en el manifiesto) con las variantes de §5.1; botón de ruta; `data-field` para tocar y editar |
| `apps/web/src/features/editor` | Panel de secciones (`sections-panel.tsx`), editor de listas reutilizable (`list-editor.tsx`), hojas nuevas, constructor de preguntas (`rsvp-sheet.tsx`), subida múltiple (`gallery-field.tsx`), registro de campos ampliado |
| `apps/web/src/server` | `assertPhotosOwned` también para galería e historia [E, ampliado]; cuota F5-1; validación de YouTube y de preguntas en `validatePayload` |
| Base de datos | **Sin cambios** |
| Dependencias | **Ninguna** (el arrastre se hace con eventos de puntero nativos) |

## 7. Pruebas

**Unitarias (Vitest):**
- **Compatibilidad del esquema:**
  - Un documento de la Fase 4 valida sin cambios.
  - `normalizeSections` añade las nuevas apagadas.
  - Las preguntas antiguas se leen como texto opcional.
- **Reglas de preguntas:**
  - Máximo 6.
  - Entre 2 y 8 opciones.
  - Grupos de opciones coherentes cuando hay opciones por grupo.
  - Detección de preguntas sobre alergias.
- **Ruta, YouTube y calendario:** URL de ruta; extracción del id de YouTube y rechazo de dominios ajenos; `.ics` tras cambiar la fecha.
- **Renderizador y registro de campos:**
  - Cada sección nueva se renderiza en las 8 combinaciones.
  - Guardia de contraste.
  - Cobertura del registro de campos frente al renderizador [E, ampliada].
- **Reducer y panel de secciones:** activar, mover y añadir son un paso cada uno y se deshacen.

**Integración (BD):**
- Guardar con las secciones nuevas.
- Fotos de la historia y la galería: deben ser propias; la cuota F5-1 se respeta.
- YouTube restringido.
- Preguntas inválidas → `VALIDATION`.

**E2E (escritorio, móvil y un proyecto nuevo de tableta 768×1024):**

| Prueba | Cubre |
|---|---|
| **AT-08:** ocultar «Fiesta» la quita de la vista y aparece «Deshacer»; subir «Cuenta atrás» la coloca antes del saludo; la portada no tiene interruptor ni flechas | 54, 55 |
| «Añadir secciones» → Historia: se activa, se abre su hoja, se añaden 3 hitos con foto y la vista los muestra en línea de tiempo | 20, U-2 |
| Menú con 3 tiempos se ve como carta; Alojamiento con enlace y código; Transporte con 2 horarios | 29, 32, 33 |
| Cambiar la fecha en el editor actualiza la portada y la cuenta atrás; una fecha fuera de rango se rechaza como en el wizard | 21 |
| «Cómo llegar» apunta a la URL de ruta del lugar | 26 |
| RSVP: añadir la plantilla «Menú», marcar por persona y obligatoria, añadir opción infantil; la maqueta lo refleja; la séptima pregunta no se permite | 37, U-7 |
| Escribir «¿Alguna alergia?» como pregunta muestra el aviso del campo protegido | U-7 |
| Galería: subir 5 fotos, reordenarlas, poner texto alternativo; contador de cuota | 19 |
| Cambiar de plantilla conserva el contenido de las secciones nuevas (AT-05 ampliada) | RF-03 |
| Reordenar con teclado (escritorio) y con ▲▼ (móvil) | Accesibilidad |
| Sin desplazamiento horizontal en 360, 768 y 1280 px con todas las secciones activas | 80 |
| Las 104 e2e existentes siguen en verde | Regresión |

**Medidas:**
- axe 0 en todas las hojas y en el panel (escritorio y móvil).
- RF-04 < 300 ms con **todas** las secciones activas.
- Lighthouse del editor ≥ 90 (móvil).

## 8. Criterios de aceptación de la Fase 5

1. AT-08 en escritorio, tableta y móvil.
2. Todas las secciones (15) se pueden editar, ocultar y ordenar, salvo la portada, que es fija.
3. Las cuatro secciones nuevas nacen ocultas, aparecen en «Añadir secciones» y se activan con un toque.
4. Historia como línea de tiempo con fotos, Menú como carta, Alojamiento y Transporte con el estilo de cada plantilla. Aprobados por la propietaria en la hoja de contactos (8 combinaciones × 3 anchos).
5. Cambiar de plantilla o de paleta no pierde contenido de ninguna sección.
6. Fecha, hora y zona horaria editables con las mismas reglas que el wizard.
7. «Cómo llegar» abre la ruta en la app de mapas.
8. Constructor de preguntas conforme a U-7, incluidas obligatoriedad, respuesta por persona, opciones infantiles y plantillas. Alergias solo en el campo protegido.
9. Esquema preparado para totales por opción (identificadores estables), comprobado con una prueba unitaria que agrupa respuestas simuladas por id de opción.
10. Contraste AA en todas las combinaciones; axe 0; RF-04 < 300 ms; sin desplazamiento horizontal.
11. Lint, tipos, unitarias, integración, e2e y build en verde; sin migraciones ni dependencias nuevas.
12. `DEVELOPMENT_PROGRESS.md` actualizado con resultados reales.
13. Diferenciación: dos plantillas cualesquiera difieren en la variante de al menos 4 secciones o en el ritmo (prueba sobre los manifiestos) y la hoja de contactos está aprobada.
14. Compatibilidad (§3.5): un borrador, una copia local y una versión de la Fase 4 se abren sin pérdida; una foto usada solo en la historia o la galería sobrevive a la limpieza.

## 9. Implementación por etapas

Tres etapas. Cada una termina con todas las pruebas en verde y **una revisión tuya** antes de seguir. Así puedes ver y probar avances reales en `localhost:3000` (con `bash iniciar.sh`).

### Etapa A · Estructura y contenido (lo funcional)

| Paso | Contenido | Punto de control |
|---|---|---|
| A1 | Motor: secciones nuevas, preguntas ampliadas, `alt` en fotos, reglas, textos por defecto es/en; compatibilidad con documentos de la Fase 4 (§3.5) | Unitarias del motor y de compatibilidad |
| A2 | Panel de secciones: interruptores, orden (▲▼ y arrastre en escritorio), «Añadir secciones», «Nueva», aviso con Deshacer | AT-08 e2e (escritorio, móvil) |
| A3 | Fecha y hora en el editor; «Cómo llegar» | e2e 21 y 26 |
| A4 | Hojas de las secciones existentes (cuenta atrás, vestimenta, regalos, agenda, música, pie) | e2e + axe |
| A5 | Galería con subida múltiple; cuota F5-1; limpieza de huérfanas ampliada | e2e 19 + integración |

**Revisión A:** pruebas tú el panel de secciones y la edición de todo el contenido existente.

### Etapa B · Diseño premium (lo visual)

| Paso | Contenido | Punto de control |
|---|---|---|
| B1 | Sistema de composición y ritmo (§5.1) en el renderizador; variantes de saludo, cuenta atrás, ceremonia/celebración, programa y galería | Unitarias (todas las variantes × documento máximo/mínimo, contraste, regla de diferenciación) |
| B2 | Secciones nuevas (Historia, Menú, Alojamiento, Transporte) con sus variantes y sus hojas | e2e de las 4 secciones; cambio de plantilla |
| B3 | **Hoja de contactos** (todas las secciones × 8 combinaciones × 360/768/1280 px) | **Tu aprobación visual** antes de seguir |

**Revisión B:** decides si la calidad visual y la diferenciación entre plantillas son suficientes. Si no, se ajusta aquí, antes de construir encima.

### Etapa C · Confirmación de asistencia y cierre

| Paso | Contenido | Punto de control |
|---|---|---|
| C1 | Constructor de preguntas del RSVP (U-7) con plantillas, opciones infantiles, obligatoriedad, por persona y aviso de alergias | e2e U-7 |
| C2 | Proyecto e2e de tableta; medidas (axe, RF-04 con todo activo, Lighthouse); regresión completa; `DEVELOPMENT_PROGRESS.md` | Criterios de §8 |

**Revisión C:** cierre de la Fase 5 y autorización del commit.

## 10. Riesgos

| Riesgo | Mitigación |
|---|---|
| Saturar el editor con 15 secciones | Opcionales ocultas por defecto; zona «Añadir secciones»; panel agrupado |
| Calidad visual desigual o plantillas demasiado parecidas | Sistema de composición, regla verificable de diferenciación, hoja de contactos y tu aprobación en la etapa B |
| Rendimiento con todas las secciones y muchas fotos | Carga diferida, proporciones fijas, medida de RF-04 con todo activo |
| Crecimiento del almacenamiento | Cuota F5-1 visible y limpieza de huérfanas [E] |
| Confusión entre menú informativo y elección de menú | Nombres distintos en la interfaz («Menú del banquete» frente a «Pregunta: ¿qué menú prefieres?») y ayuda contextual |
| Preguntas con datos de salud | Detección y redirección al campo protegido (U-7) |
| Fase grande | Pasos con punto de control; si hace falta, se puede cerrar en dos entregas (5.1–5.5 y 5.6–5.8) |

## 11. Esfuerzo relativo

Mayor que la Fase 4 (≈ 1,6 veces con el sistema de composición; ≈ 1,3 sin él). Por eso se propone entregarla en **tres etapas** con su propio punto de control (§9).
