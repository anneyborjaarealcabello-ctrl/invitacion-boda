# Diseño técnico — Fase 4 · Editor

> Fecha: 19/10/2026 · Base: commit `cca3d3a` · **Autorizado (incluido el autoguardado, E-3) e implementado el 19/10/2026. Sin migraciones. Confirmado en el commit de cierre de la Fase 4.**
> Las diferencias entre este diseño y lo implementado están en `DEVELOPMENT_PROGRESS.md` → "Fase 4 · Decisiones técnicas" (p. ej. `Origin` solo exigido con credenciales ambientales; "usar la versión del otro dispositivo" recuperable con Deshacer; carpeta `.dev-storage/`).
> Referencias: `ARQUITECTURA_Y_PLAN.md` §3, §6 bis; `especificacion_matrimonio_pro/` (F-040…F-064, AT-05…AT-11, RF-03, RF-04); `DECISIONES_PRODUCTO_PENDIENTES.md`.
> Leyenda: **[E]** ya existe en el código (verificado en `cca3d3a`) · **[N]** nuevo en esta fase · **[DEC]** decisión que necesita tu aprobación.

## 0. Resumen

Editor en una ruta propia (`/editar/[slug]`) que carga un borrador **guardado en servidor**, muestra la invitación con el **mismo renderizador** que la galería y la futura página pública, y permite editar con **hojas de edición** que se abren desde una lista o **tocando el texto en la vista previa**. Estado en un reducer puro con historial de instantáneas (deshacer/rehacer). **Guardado automático en el servidor** con indicador de estado permanente, bloqueo optimista, gestión de conflictos entre dispositivos y puntos de control de versión; botón Guardar y copia local de seguridad como complemento (§8, §8 bis). Fotos de portada procesadas en servidor (WebP, sin EXIF), guardadas mediante un adaptador de almacenamiento. **Sin migraciones**; una dependencia nueva (`sharp`), condicionada a una prueba previa en este equipo.

## 1. Decisiones

### 1.1 Estado tras la revisión del propietario (19/10/2026)

| # | Estado | Condición del propietario | Cómo se cumple en este diseño |
|---|---|---|---|
| C-3 | **Aprobada** | — | §5, §6 (tocar para editar + hojas) |
| C-4 | **Aprobada** | — | §10 (solo foto de portada) |
| E-1 | **Aprobada** | — | §9 (el editor exige un borrador guardado en servidor) |
| E-2 | **Aprobada con condición** | Solución propia sencilla, mantenible y con pruebas de deshacer/rehacer | §4.5: un módulo puro `history.ts` de menos de 150 líneas, sin dependencias, con interfaz mínima y pruebas unitarias que cubren todas sus ramas, más e2e de AT-07 |
| E-3 | **Modificada** | Mantener el botón Guardar y la recuperación local; estudiar el autoguardado en servidor con indicador visible, control de versiones y conflictos entre dispositivos | §8 (diseño) y §8 bis (evaluación de impacto). **Recomendación: incluirlo en la Fase 4** |
| E-4 | **Aprobada con condición** | Expiración, atributos seguros, validación de permisos, protección frente a accesos no autorizados | §9.1: caducidad por inactividad y absoluta, `HttpOnly`/`Secure`/`SameSite=Strict`/`Path`, permisos comprobados en cada petición, revocación, `Origin`, rate limit y pruebas específicas |
| E-5 | **Aprobada con condición** | Comprobar antes la compatibilidad de `sharp` y tener una alternativa segura si falla | §10.4: prueba aislada → nativa; si falla → variante WebAssembly de `sharp`; si también falla → subidas desactivadas con mensaje claro (nunca se procesan imágenes de forma insegura) |

### 1.2 Propuesta original (se conserva como se presentó)

| # | Decisión | Recomendación | Alternativa | Impacto |
|---|---|---|---|---|
| **C-3** | Edición en el sitio (F-041/F-042) | **"Tocar para editar"**: tocar un texto de la vista previa abre su hoja con el campo enfocado y la barra de formato (negrita, cursiva, tamaño, alineación). Sin `contenteditable` | `contenteditable` sobre la vista previa | Recomendada: evita T-1 (IME móvil, pegado de HTML, selección), es accesible y reutiliza las validaciones. AT-06 se adapta (§13) |
| **C-4** | Foto de portada en la Fase 4 | **Sí**, solo portada; galería en la Fase 5 | Sin fotos hasta la Fase 5 | Añade ~30 % de esfuerzo y la dependencia `sharp` |
| **E-1** | ¿El editor exige un borrador guardado en servidor? | **Sí.** Los borradores solo locales siguen en el wizard hasta que se guardan con email | Editor también en modo local | Las fotos necesitan un borrador en servidor; evita duplicar la persistencia. El wizard ya pide el email antes de guardar |
| **E-2** | Gestión del estado | **Reducer puro + historial de instantáneas** (como `wizardReducer`), sin dependencias nuevas | Zustand + Immer (lo que preveía §3.1) | Cambia una elección de §3.1: motivo en §4.4. Se documentará en el plan maestro si se aprueba |
| **E-3** | Guardado en servidor | **Explícito** (botón y Ctrl/Cmd+S) + copia local automática; el autoguardado en servidor queda en la Fase 6, como estaba previsto | Autoguardado ya en la Fase 4 | Hoy cada `PUT` crea una fila en `InvitationVersion`; autoguardar exige agrupar versiones (Fase 6) |
| **E-4** | Sesión de edición | **Cookie HttpOnly firmada** por invitación, emitida al presentar el `editKey` | Mantener la clave solo en memoria (se pierde al recargar) | Sin migración. La clave sale de JavaScript tras el primer uso |
| **E-5** | Dependencia `sharp` | Instalar, **tras una prueba aislada** de que carga en este equipo (control de aplicaciones de Windows, INC-1). Si se bloquea, usar su variante WebAssembly | Procesar en el navegador | El servidor no debe confiar en imágenes ya procesadas por el cliente |

## 2. Alcance

| Incluido | Ids | Estado actual |
|---|---|---|
| Ruta del editor, acceso y sesión de edición | F-040, BL-3 | [N] |
| Vista en vivo con el renderizador | F-040, RF-04, T-2 | Renderizador [E] |
| Hojas de edición con Cancelar/Aplicar | F-045, T-3 | [N] |
| Tocar para editar + barra de formato | F-041/F-042 (adaptado, C-3) | `data-field` en el renderizador [E]; `doc.textStyles` [E] |
| Deshacer/rehacer | F-043 | [N] |
| Hojas de contenido: Portada (nombres, conector, monograma, frase, fecha visible, lugar), Saludo, Ceremonia, Fiesta, Programa | F-064 (parcial), F-065…F-067 | Campos en el esquema [E] |
| Colores (paletas de la plantilla + ajuste por token con control AA) | F-062 | `theme.colors` [E], `contrastRatio` [E] |
| Tipografía (lista cerrada) | F-061 | `FONTS` [E] |
| Cambiar de plantilla y paleta sin perder datos | RF-03, AT-05, condición 10 | Garantizado por el esquema [E]; UI [N] |
| Foto de portada con encuadre (si C-4) | F-064, AT-10 (parcial) | `hero.photo` [E], `Asset` [E] |
| Diseño móvil y de escritorio | F-053 | [N] |
| Guardado automático en servidor + botón Guardar + copia local + conflictos entre dispositivos (E-3 modificada) | AT-11 (parte), T-4, F-050/F-051 (adelantados de la Fase 6) | `PUT` con versión [E] |
| Accesos desde el wizard y el panel | — | [N] |

**Fuera de alcance**: activar/ordenar secciones y sus formularios restantes (Fase 5), música (Fase 5, con D-7), galería de fotos (Fase 5), interfaz para ver y restaurar versiones, fusión de cambios por campo y compartir la vista previa (Fase 6), sobre/apertura (Fase 8), vídeo de portada (post-MVP), checklist (post-MVP), estilo avanzado por sección (post-MVP, §7 del plan maestro).

## 3. Arquitectura

```
/[locale]/editar/[slug]  (Server Component: noindex, no-store, solo el armazón)
   └─ EditorApp (cliente)
        ├─ arranque: #k= → POST edit-session → GET documento     ┐
        ├─ editorReducer (estado + historial)                     │  features/editor/*
        ├─ LivePreview ── InvitationView (@inv/templates/render)  │
        ├─ TopBar · BottomNav · SidePanel · Sheet(s)              │
        └─ api.ts · backup.ts                                     ┘
                │ fetch (cookie de edición o sesión del panel; Origin comprobado)
                ▼
/api/v1/invitations/[slug]                GET/PUT       [E] ampliado: cookie y sesión además de EditKey
/api/v1/invitations/[slug]/edit-session   POST/DELETE   [N]
/api/v1/invitations/[slug]/assets         POST          [N] (C-4)
/uploads/[...key]                         GET           [N] solo adaptador local
                ▼
src/server/invitations/edit-access.ts   resolveEditAccess()            [N]
src/server/invitations/edit-session.ts  firmar/verificar cookie        [N]
src/server/invitations/invitations.ts   updateDraft + validaciones     [E] ampliado
src/server/assets/{assets,image}.ts     subida, cuota, limpieza, sharp [N]
src/server/storage/{storage,local}.ts   interfaz StorageProvider       [N]
packages/template-engine                rutas editables (lista blanca) [N]
packages/templates                      validateThemeOverrides()       [N]
```

Reglas de capas de §3.2 sin cambios: las rutas validan y delegan; los servicios se prueban sin HTTP; el motor no depende de Next ni de Prisma.

## 4. Estado, historial y deshacer/rehacer

### 4.1 Forma del estado

```ts
type Snapshot = { doc: InvitationDoc; templateId: string; paletteId: string };

interface EditorState {
  present: Snapshot;
  past: Snapshot[];          // máx. 100
  future: Snapshot[];
  saved: { version: number; snapshot: Snapshot };   // última versión confirmada por el servidor
  sheet: null | { id: SheetId; draft: Snapshot; focusField?: FieldPath };
  // El estado de guardado vive en el módulo de autoguardado (§8), no en el historial
}
```

- `dirty` se **deriva** (`present !== saved.snapshot` por referencia y, si difiere, comparación estructural), no se guarda.
- Acciones: `load`, `openSheet`, `editDraft` (cambia la copia de la hoja), `applySheet`, `cancelSheet`, `setTemplate`, `setPalette`, `undo`, `redo`, `saveStart`, `saveOk`, `saveError`, `conflict`, `replaceFromServer`.

### 4.2 Reglas (T-3)

1. Mientras una hoja está abierta, se edita **su copia** (`sheet.draft`); la vista en vivo muestra esa copia.
2. **Aplicar** ⇒ un único paso de historial (`past.push(present)`, `present = draft`, `future = []`). Si no hay cambios, no se añade paso.
3. **Cancelar** (botón, Esc o "atrás" del sistema) ⇒ se descarta la copia; el historial no cambia. Si había cambios, se pide confirmación en línea ("¿Descartar los cambios?").
4. Cambiar plantilla o paleta (controles directos, sin hoja) ⇒ un paso por acción.
5. Deshacer/rehacer **no se permiten con una hoja abierta**: dentro de un campo de texto, Ctrl+Z es el deshacer nativo del campo.
6. Guardar no vacía el historial; deshacer después de guardar vuelve a marcar cambios sin guardar.
7. Límite de 100 pasos: al superarlo se descarta el más antiguo.

### 4.3 Atajos

Ctrl/Cmd+Z deshacer, Ctrl/Cmd+Shift+Z y Ctrl+Y rehacer, Ctrl/Cmd+S guardar. Solo fuera de campos de texto y sin hoja abierta. Los botones de la barra superior usan `disabled` real cuando la pila está vacía (AT-06, AT-07).

### 4.4 Por qué no Zustand + Immer (E-2)

- El documento es pequeño (decenas de kB) y las actualizaciones inmutables comparten los subárboles que no cambian: 100 instantáneas cuestan poco más que una.
- Mismo patrón que `wizardReducer`, ya probado y entendido; módulo puro, probado sin React.
- Evita dos dependencias. Si aparece un problema medible de memoria o rendimiento, se puede migrar a parches de Immer sin cambiar la interfaz del reducer.

### 4.5 Condición de E-2: sencillez, mantenibilidad y pruebas

- **Separación en dos módulos puros**:
  - `history.ts`: genérico (`History<T>`), sin React ni conocimiento del documento. Interfaz completa: `initHistory`, `commit`, `undo`, `redo`, `canUndo`, `canRedo`, `reset`. Objetivo: menos de 150 líneas.
  - `state.ts`: reducer del editor que **usa** `history.ts` y añade hojas, plantilla y paleta.
- Sin efectos secundarios, sin temporizadores ni E/S en ninguno de los dos: el autoguardado (§8) es un módulo aparte.
- **Pruebas obligatorias** (bloquean el paso 4.2):
  - Unitarias de `history.ts` con **cobertura del 100 % de ramas** (medirla requiere la dependencia de desarrollo `@vitest/coverage-v8`, hoy no instalada; si no se aprueba, cada rama tendrá una prueba con nombre y se revisará a mano): deshacer/rehacer con la pila vacía (sin cambios), rehacer tras un nuevo cambio (se vacía), límite de 100 (se descarta el más antiguo), commit sin cambios (no añade paso), secuencias largas aleatorias comparadas con un modelo de referencia trivial (prueba de propiedades sin dependencias: generador con semilla fija).
  - Unitarias del reducer: Aplicar = un paso, Cancelar = ningún paso, deshacer un cambio de plantilla, deshacer después de guardar marca cambios sin guardar.
  - E2E: AT-07 en escritorio y móvil, atajos de teclado y botones `disabled` reales.
- Documentación en la cabecera de cada módulo (reglas de §4.2), siguiendo el estilo de `wizard.ts`.

## 5. Registro de campos editables

Un único registro, `features/editor/fields.ts`, relaciona cada ruta de campo con su hoja, su etiqueta (clave i18n), su tipo de control y si admite formato:

```ts
{ path: "couple.names.0", sheet: "hero", label: "editor.fields.name1", input: "text", format: true }
{ path: "greeting.text",  sheet: "greeting", input: "textarea", markdownLite: true, format: true }
```

Se usa para: (1) tocar para editar (`data-field` del renderizador → hoja + campo), (2) llevar los errores del servidor (`fields["doc.greeting.text"]`) a la hoja y al campo, (3) la lista blanca de claves de `doc.textStyles`, que se moverá a `@inv/template-engine` para que el servidor también la aplique.

Prueba de cobertura: se renderiza cada plantilla con un documento completo y se comprueba que **todo `data-field` de las secciones de esta fase tiene entrada en el registro**, y al revés.

Ajuste mínimo del renderizador [N]: `couple.names` hoy es un único `data-field`; se separan los dos nombres (`couple.names.0`, `couple.names.1`) para que tocar "Lucía" abra el campo correcto (AT-06). Sin cambios visuales (se comprueba con las instantáneas existentes).

## 6. Componentes

| Componente | Responsabilidad | Notas de accesibilidad |
|---|---|---|
| `EditorApp` | Arranque, acceso, estados de carga y error, montaje del diseño | Encabezado `h1` oculto visualmente con los nombres |
| `TopBar` | Volver al panel, estado de guardado, deshacer, rehacer, Guardar | Estado de guardado en `role="status"` |
| `LivePreview` | `PhoneFrame` + `InvitationView` (`embedded`, modo completo), delegación de clic sobre `[data-field]`, resaltado del campo y desplazamiento a la sección de la hoja abierta | La vista previa no añade paradas de tabulación; la vía de teclado es la lista de secciones |
| `SectionList` | Lista de lo editable en esta fase (Portada, Saludo, Ceremonia, Fiesta, Programa) + Diseño, Colores, Tipografía | Botones reales; en la Fase 5 se añaden interruptores y orden |
| `Sheet` | Contenedor común: cabecera con **Cancelar · título · Aplicar**; `<dialog>` modal en móvil, panel lateral en escritorio | Foco al primer campo (o al campo tocado), vuelta del foco al origen, Esc = Cancelar |
| `HeroSheet`, `GreetingSheet`, `VenueSheet` (×2), `ScheduleSheet` | Formularios con validación del esquema Zod por campo | Errores junto al campo con `aria-describedby`; resumen enlazado si hay varios |
| `FormatBar` | Negrita, cursiva, tamaño (−/%/+ entre 50 y 200), alineación → `doc.textStyles[path]` | `aria-pressed` en los botones de estado |
| `DesignSheet` | Plantilla y paleta reutilizando las tarjetas de la galería de la Fase 3 | Igual que la galería auditada (P1-3/P1-4) |
| `ColorsSheet` | Paletas de la plantilla; ajuste por token; contraste en vivo; "Restaurar colores del diseño" | No se puede aplicar un par que no cumpla AA: botón deshabilitado + motivo visible |
| `TypographySheet` | Fuente de títulos y de texto de la lista cerrada, con muestra usando los nombres | Las fuentes se cargan al abrir la hoja |
| `PhotoField` (C-4) | Subir, sustituir, quitar, encuadre (toque/arrastre + flechas del teclado) | Progreso anunciado; errores del contrato en texto |
| `ConflictDialog`, `RecoverDialog`, `NoAccess` | Ver §8 y §3 | Acciones reales, sin botones decorativos |

## 7. Experiencia móvil y escritorio

| Ancho | Diseño |
|---|---|
| < 768 px | Barra superior (56 px) · vista previa a todo el ancho · barra inferior (64 px + `safe-area-inset-bottom`) con **Contenido**, **Diseño**, **Estilo** y **Ver completa** · las hojas ocupan toda la pantalla (`100dvh`) |
| 768–1023 px | Igual que móvil; hojas como panel de 480 px a la derecha sobre la vista previa |
| ≥ 1024 px | Dos columnas: vista previa en marco de teléfono (fija) a la izquierda y panel a la derecha con la lista de secciones; las hojas se abren dentro del panel, sin modal |

Detalles móviles:
- **Acciones de la hoja arriba** (Cancelar/Aplicar en la cabecera): el teclado virtual tapa la parte inferior.
- Campos con `font-size` ≥ 16 px (sin zoom en iOS), objetivos táctiles ≥ 44 px, `enterkeyhint` adecuado.
- **Botón "atrás" del sistema**: abrir una hoja añade una entrada de historial; `popstate` la cierra con la regla de Cancelar (§4.2).
- Tocar para editar usa `click` (no `touchstart`), así desplazarse por la vista previa no abre hojas.
- Viewports de prueba: 375×667, Pixel 7 (412×915), 768×1024 y 1280×720. Sin desplazamiento horizontal en ninguno.

## 8. Guardado (E-3 modificada: autoguardado en servidor + Guardar + recuperación local)

### 8.1 Qué se guarda y cuándo

- Se guarda en el servidor el **estado aplicado** (`present`): cada paso de historial (Aplicar una hoja, cambiar plantilla/paleta, deshacer, rehacer). **No** se guarda lo que se está escribiendo dentro de una hoja abierta: hasta Aplicar no forma parte de la invitación (T-3). Así las escrituras son pocas y siempre de documentos ya validados.
- **Programación** (módulo puro `autosave.ts`, con reloj y red inyectados):
  - Primer envío **2 s** después del último paso (agrupa cambios seguidos).
  - Como mucho una petición en vuelo; si hay cambios mientras tanto, al terminar se envía **solo el último estado**.
  - Intervalo mínimo de **5 s** entre envíos (≤ 120 por 10 min, dentro del límite de §8.4).
  - Fallos de red o 5xx: reintentos con espera creciente (2, 4, 8… hasta 60 s) y reintento inmediato al recuperar la conexión (`online`) o al volver a la pestaña.
  - **Se detiene** (sin reintentos automáticos) ante 409, 401/403, `VALIDATION` o 413, hasta que la persona decida (§8.3).
- **Botón Guardar** (y Ctrl/Cmd+S): envía ya, sin esperar, y crea un **punto de control de versión** (§8.4). Es útil antes de cerrar o para marcar una versión importante.
- **Al salir**: si hay cambios no confirmados por el servidor, aviso `beforeunload`; en `pagehide` se intenta un último envío con `fetch(…, {keepalive: true})` si el cuerpo ocupa menos de 60 kB (límite de los navegadores); si no, queda la copia local.

### 8.2 Indicador de estado (lo que la persona ve)

Siempre visible en la barra superior (no es un aviso que desaparezca). Texto + icono, nunca solo color:

| Estado | Texto | Cuándo |
|---|---|---|
| Guardado | "Guardado en el servidor · hace 1 min" (con hora exacta al pasar el ratón o al tocar) | El servidor confirmó **exactamente** el estado actual (misma versión y mismo contenido) |
| Pendiente | "Cambios sin guardar" | Hay pasos aún no enviados (durante los 2 s de espera) |
| Guardando | "Guardando…" | Petición en vuelo |
| Sin conexión | "Sin conexión · guardado solo en este dispositivo" | Fallo de red; la copia local está al día |
| Error | "No se pudo guardar · Reintentar" (botón real) | 5xx tras agotar reintentos, `VALIDATION`, 413 |
| Conflicto | "Modificada en otro dispositivo · Resolver" (botón real) | 409 |
| Sesión caducada | "Tu sesión de edición ha caducado · tus cambios están en este dispositivo" + enlace a cómo volver a entrar | 401 |

- **"Guardado" solo aparece tras la respuesta 200 del servidor**; la copia local nunca muestra ese texto. Esta es la garantía principal de que la persona sabe cuándo sus cambios están realmente en el servidor.
- Accesibilidad: región `role="status"` que solo anuncia los cambios relevantes (guardado tras cambios, error, conflicto, sin conexión), no cada "Guardando…", para no saturar los lectores de pantalla.

### 8.3 Conflictos entre dispositivos (T-4)

- **Detección**: el `PUT` lleva la versión base; si otro dispositivo guardó antes → 409 [E].
- **Detección temprana** [N]: al volver a la pestaña (`visibilitychange`) y al recuperar la conexión, el cliente consulta solo la versión (`GET …?fields=version` → `{version, updatedAt}`). Si cambió y no hay cambios locales pendientes, carga la versión nueva y lo indica ("Actualizada con los cambios hechos en otro dispositivo"); si hay cambios pendientes, abre el diálogo de conflicto **antes** de que la persona siga editando.
- **Diálogo de conflicto**, con acciones reales y consecuencias explícitas:
  - *Usar la versión del otro dispositivo*: carga la del servidor. Los cambios de este dispositivo se conservan en la copia local 30 días y se pueden recuperar.
  - *Mantener mis cambios*: se guardan encima. El texto avisa de que se perderán los cambios del otro dispositivo; queda un punto de control con la versión sobrescrita (§8.4), recuperable en la Fase 6.
- **Nunca se sobrescribe automáticamente.** No hay fusión por campo en esta fase (Fase 6 si se necesita).
- Dos pestañas en el mismo dispositivo: se comportan como dos dispositivos. Además, `BroadcastChannel` avisa en la otra pestaña ("La invitación está abierta en otra pestaña") para evitar conflictos.

### 8.4 Cambios en el servidor (sin migraciones)

| Cambio | Detalle |
|---|---|
| Tipo de guardado | El `PUT` acepta `saveKind: "auto" \| "manual"` (por defecto `"manual"`, compatible con el wizard [E]) |
| **Puntos de control de versión** | Hoy cada `PUT` crea una fila en `InvitationVersion` [E]; con autoguardado serían cientos por sesión. Nueva regla: `manual` crea una fila salvo que la última tenga menos de 30 s; `auto` solo si la última fila tiene más de 10 min. Antes de sobrescribir tras un conflicto, siempre se crea una fila con la versión que se pierde. `docVersion` sigue subiendo en cada guardado (el bloqueo optimista no cambia). La unicidad `(invitationId, version)` [E] admite huecos. **No requiere migración** |
| Consulta de versión | `GET /api/v1/invitations/<slug>?fields=version` → `{version, updatedAt}` (sin documento) |
| Límites | Se separan lecturas y escrituras: escrituras 120 / 10 min por IP **y** 120 / 10 min por invitación; lecturas 240 / 10 min por IP. Un 429 deja el estado "Sin conexión/Reintentar" y la copia local al día; no se pierde nada |
| Limpieza de imágenes | Solo al crear un punto de control, no en cada autoguardado |
| `lastActivityAt` | Se actualiza en cada guardado [E] (sirve a la retención D-8) |
| Ediciones limitadas | `unlimitedEdits` es `true` por defecto [E, C-1]. Si algún día se activa el límite, `auto` **no** debe descontar ediciones: queda anotado en el servicio con una prueba |

### 8.5 Copia local y recuperación (se mantienen)

- Tras cada paso, y también mientras una hoja tiene cambios sin aplicar, `localStorage["inv:editor:<slug>"] = {snapshot, sheetDraft?, baseVersion, updatedAt}`. **Nunca** contiene la clave ni la cookie. Caduca a los 30 días (D-8).
- Se borra cuando el servidor confirma ese mismo estado y no hay hoja con cambios.
- Al abrir: si la copia es distinta de lo guardado en el servidor → "Tienes cambios de [fecha] que no llegaron al servidor. ¿Recuperarlos?" (Recuperar / Descartar). Si la versión del servidor es más reciente que `baseVersion`, la recuperación pasa por el diálogo de conflicto.

### 8.6 Errores

`VALIDATION` → se abre la hoja del primer campo con error; `FORBIDDEN` (caducada/suspendida) → modo solo lectura con explicación; `RATE_LIMITED` → espera indicada; red → reintentos (§8.1); 401 → "Sesión caducada" (§9.1).

**Límite de tamaño del cuerpo** [N]: `readJson` acepta un máximo (propuesto 256 kB) y responde 413 antes de leer el JSON.

## 8 bis. Evaluación de impacto del autoguardado en la Fase 4 (E-3)

**Conclusión: es razonable hacerlo ahora.** Recomiendo incluirlo en la Fase 4 con el diseño de §8. Motivos: las escrituras son de pasos ya validados (pocas y pequeñas), el bloqueo optimista ya existe y está probado, no hace falta migración y evita que la persona pierda trabajo entre dispositivos, que es lo que más pesa en la percepción de fiabilidad.

| Área | Impacto | Valoración |
|---|---|---|
| **Arquitectura** | Nuevo módulo puro `autosave.ts` (programación, reintentos, estados) separado del historial; parámetro `saveKind`; política de puntos de control en `updateDraft`; consulta de versión; límites separados de lectura y escritura | Moderado y localizado. Sin migración ni dependencias |
| **Datos** | Más escrituras de `Invitation.doc` (como mucho una cada 5 s por editor activo); filas de versión acotadas (≈ 6/h en uso continuo + guardados manuales) | Bajo. Sin el cambio de puntos de control sería alto (una fila por guardado) |
| **Seguridad** | Mismo endpoint, misma autorización (§9) y comprobación de `Origin`; el `keepalive` lleva `Origin` y la cookie como cualquier petición del sitio; más peticiones ⇒ límites por invitación además de por IP; en los registros nunca aparece el contenido del documento | Sin superficie nueva relevante. La sesión de edición necesita renovación deslizante (§9.1) para no caducar a mitad de una sesión larga |
| **Privacidad** | Los datos llegan al servidor antes (sin pulsar Guardar). Ya estaban cubiertos por el consentimiento de guardar el borrador [E] | Sin cambio de base jurídica; se menciona en la política (12a) |
| **Conflictos** | Más probables porque se guarda sin intervención | Mitigado con detección temprana, `BroadcastChannel` y diálogo explícito; nunca se sobrescribe sin decisión |
| **UX** | Indicador permanente; desaparece el riesgo de olvidar guardar | Positivo. El riesgo es la confusión entre "local" y "servidor", que se evita con los textos de §8.2 |
| **Pruebas** | +1 módulo unitario con temporizadores simulados; +5 pruebas de integración; +5 e2e (incluido sin conexión con `context.setOffline`) | Moderado. Las e2e esperan a textos de estado con tiempo límite, sin pausas fijas, para no ser inestables |
| **Esfuerzo** | ≈ +15–20 % sobre la Fase 4 | Aceptable |
| **Fase 6** | Su núcleo se reduce a la interfaz de versiones (ver y restaurar), la vista previa compartible y, si hace falta, la fusión por campo | El plan de la Fase 6 se ajustará al cerrarse la Fase 4 |

**Alternativa si prefieres no hacerlo ahora** (cumple el requisito de que la persona sepa cuándo sus cambios están en el servidor):
- Guardado manual con el mismo indicador permanente de §8.2, separando claramente "Guardado solo en este dispositivo" de "Guardado en el servidor · hace X".
- Recordatorio visible si hay cambios sin enviar durante más de 2 minutos o al abrir la vista completa.
- Aviso `beforeunload`, último envío con `keepalive` y recuperación local.
- La misma detección temprana de conflictos al volver a la pestaña.
- El coste es ≈ 60 % del autoguardado (comparten indicador, conflictos y recuperación) y deja abierto el riesgo de olvidar guardar en otro dispositivo.

## 9. Acceso y sesión de edición (E-4)

1. El enlace de edición pasa a ser `/editar/<slug>#k=<clave>` [N]. Los enlaces ya enviados (`/crear?i=<slug>#k=`) siguen funcionando: el wizard detecta el enlace y redirige al editor conservando el fragmento.
2. Al abrir, el cliente lee `#k=`, lo **borra de la barra de direcciones** (como ya hace el wizard [E]) y llama a `POST …/edit-session` con `Authorization: EditKey`.
3. El servidor verifica la clave [E] y emite una cookie:
   - `HttpOnly`, `Secure` (también en `localhost`), `SameSite=Strict`, `Path=/api/v1/invitations/<slug>`, caducidad de 12 h.
   - Valor: `base64url({inv, kh, exp}).HMAC-SHA256`, con clave derivada de `AUTH_SECRET`; `kh` = prefijo del hash de la clave, así **cambiar la clave invalida las cookies**. Sin estado en la BD: **sin migración**.
4. `resolveEditAccess(req, slug)` acepta, en este orden: cabecera `EditKey` [E], cookie de edición [N] o **sesión del panel de la pareja propietaria** [N]. Los tres dan los mismos permisos sobre esa invitación y ninguno sobre otras (AT-23).
5. **CSRF**: toda petición que cambia estado (`PUT`, `POST`, `DELETE`) exige `Origin` igual a `APP_URL`; si no, 403. Se suma a `SameSite=Strict`.
6. Desde el wizard, tras guardar, "Seguir editando" crea la sesión con la clave que ya está en memoria y navega a `/editar/<slug>` **sin clave en la URL**. Desde el panel, "Editar" funciona con la sesión del panel.
7. Sin clave, cookie ni sesión → pantalla `NoAccess`: "Abre el enlace de tu correo o entra en tu panel", con enlace real a `/acceso`.
8. `DELETE …/edit-session` (botón "Salir de la edición en este dispositivo") borra la cookie.

### 9.1 Condiciones de E-4: requisitos de la cookie de edición

| Requisito | Implementación |
|---|---|
| **Expiración** | Doble: **inactividad de 12 h** (renovación deslizante: el servidor reemite la cookie en un guardado correcto cuando le quedan menos de 6 h) y **máximo absoluto de 7 días** desde su emisión (`iat` dentro del valor firmado; pasado ese plazo hay que volver a entrar con el enlace o el panel). `Max-Age` en la cookie y `exp`/`iat` comprobados en el servidor (no se confía en que el navegador la borre) |
| **Atributos seguros** | `HttpOnly`, `Secure`, `SameSite=Strict`, `Path=/api/v1/invitations/<slug>` (por la regla de rutas de las cookies no se envía a otro slug que empiece igual), sin `Domain` (solo el host exacto). En producción, prefijo `__Secure-`. Nunca legible por JavaScript |
| **Integridad** | Valor `base64url(payload).HMAC-SHA256`; clave derivada con HKDF de `AUTH_SECRET` y contexto `"edit-session-v1"`; comparación en tiempo constante; versión en el payload para poder rotar el formato |
| **Validación de permisos en cada petición** | Se recalcula siempre: el `inv` del payload debe ser la invitación de ese slug; `kh` debe coincidir con el hash actual de la clave; el estado no puede ser `DELETED` (404) y `EXPIRED`/`SUSPENDED` solo permiten lectura (403 al escribir). La cookie no da acceso a ninguna otra invitación ni al panel |
| **Revocación** | `DELETE …/edit-session`; cambio de clave (invalida todas las cookies de esa invitación); cambio de `AUTH_SECRET` (invalida todas). La regeneración de clave como función visible queda para el panel (Fase 10a), pero el mecanismo funciona desde ahora |
| **Protección frente a accesos no autorizados** | `Origin` obligatorio en escrituras (§9.5); rate limit en la emisión (20 / 10 min por IP, el mismo cubo que la verificación [E]); respuesta idéntica para "no existe" y "clave incorrecta" [E]; la clave nunca se registra en logs ni se guarda en el navegador; `Cache-Control: private, no-store` en todas las respuestas [E] |
| **Pruebas específicas** | Unitarias: firma, manipulación de cada parte, caducidad por inactividad y absoluta, renovación, cambio de clave, otra invitación, versión de formato desconocida. Integración: cookie de otra invitación → sin acceso; cookie con `Origin` ajeno → 403; invitación suspendida → solo lectura; `DELETE` → acceso retirado. E2E: recargar mantiene el acceso; "Salir de la edición" lo retira; la cookie no aparece en `document.cookie` |

## 10. Imágenes (C-4, E-5)

### 10.1 Flujo

1. El cliente envía `multipart/form-data` a `POST /api/v1/invitations/<slug>/assets` (campo `file`, `purpose=hero`).
2. Servidor, en este orden:
   1. Acceso (§9) + `Origin` + rate limit (propuesto: 30 subidas / 10 min por IP y por invitación).
   2. `Content-Length` obligatorio y ≤ 10 MB, comprobado **antes** de leer el cuerpo → `UPLOAD_TOO_LARGE` (413) [código E].
   3. Tipo por **bytes mágicos** (JPEG, PNG, WebP), no por extensión ni por el `Content-Type` del cliente → `UPLOAD_TYPE` (415) [código E]. Un `.exe` renombrado se rechaza (AT-10).
   4. `sharp` con `limitInputPixels` (40 MP) y ≤ 8000 px por lado; `.rotate()` aplica la orientación EXIF; redimensionado a un máximo de 1600 px de ancho; salida **WebP** de calidad 80. La salida **no conserva metadatos** (EXIF/GPS).
   5. Cuota: máximo 30 archivos guardados por invitación (configurable) → error con mensaje claro.
   6. Se guarda con clave aleatoria de 128 bits (`<aleatorio>.webp`, sin nombres ni ids) mediante `StorageProvider`, y se crea la fila `Asset` [E] (`kind=IMAGE`, `mime`, `bytes`, `width`, `height`).
   7. Respuesta: `{id, url, width, height}`. El cliente pone `hero.photo = {id, url, focusX: 50, focusY: 50}` en la copia de la hoja.
3. El encuadre (`focusX/Y` [E]) se ajusta tocando o arrastrando sobre la miniatura, o con las flechas del teclado.

### 10.2 Seguridad y privacidad

- **Validación al guardar** [N]: toda foto del documento debe ser un `Asset` **de esa invitación** (mismo id y url). Hoy el esquema acepta cualquier URL `https`; sin esta regla, una invitación pública podría cargar imágenes de terceros que **registren la IP de los invitados**.
- Las imágenes se sirven con `Content-Type: image/webp`, `X-Content-Type-Options: nosniff` [E global], `X-Robots-Tag: noindex` y caché inmutable.
- Antes de publicar, la imagen es accesible solo con su URL no adivinable. Se documentará en la política de privacidad (12a).
- HEIC no se admite: se muestra un mensaje que lo explica (iOS suele convertir a JPEG al subir; se verificará en las pruebas manuales).
- **Limpieza** [N]: después de cada guardado, se borran los archivos no referenciados ni por el documento actual ni por las 10 últimas versiones, con más de 24 h de antigüedad. La purga completa de invitaciones caducadas pertenece a 12a (retención).

### 10.3 Almacenamiento

- Interfaz `StorageProvider { put, delete, publicUrl }` [N], prevista en §3.1 del plan maestro.
- Adaptador **local** para desarrollo y pruebas: disco en `apps/web/.dev-uploads/` (en `.gitignore`), servido por `/uploads/[...key]` con una expresión estricta de clave (sin `..`, `/` ni `\`). `safeMediaUrl` ya acepta `/uploads/` [E].
- El adaptador local **se niega a arrancar con `APP_ENV=production`**, igual que el resto de validaciones de entorno [E].
- El adaptador S3-compatible de producción se añade en 12a (D-10). Su URL `https` ya la acepta el renderizador.

### 10.4 Condición de E-5: compatibilidad de `sharp` y alternativa segura

Paso 4.0, **antes de añadir nada al proyecto**:

1. En una carpeta temporal fuera del repositorio (directorio de trabajo de la sesión), instalar `sharp` y ejecutar un script que convierta una imagen JPEG de prueba con EXIF/GPS a WebP y compruebe que la salida no tiene metadatos.
2. Resultado:
   - **Carga nativa correcta** → se usa la variante nativa.
   - **Bloqueada por el control de aplicaciones de Windows** (como SWC en INC-1) → se prueba la **variante WebAssembly** oficial de `sharp` (`@img/sharp-wasm32`) con el mismo script; si funciona, se usa en desarrollo y pruebas en este equipo. Producción (Linux, 12a) usará la nativa, y las pruebas de integración se ejecutarán en CI con ella.
   - **Ninguna funciona** → **las subidas quedan desactivadas** con un mensaje claro ("La subida de fotos aún no está disponible"), C-4 se aplaza y se informa. **No** se acepta como alternativa procesar las imágenes solo en el navegador y confiar en ellas, ni guardar el archivo original sin procesar.
3. Se informa del resultado (tiempos y memoria con una foto de 12 MP) antes de seguir con 4.7.

Además, en cualquier variante: `limitInputPixels`, tamaño máximo comprobado antes de leer el cuerpo, un solo procesado a la vez por instancia (cola en memoria) para acotar la memoria, y tiempo máximo por imagen (p. ej. 10 s) con error controlado.

## 11. Validaciones del servidor añadidas

`validatePayload` [E] se amplía con:

| Regla | Motivo |
|---|---|
| `theme.titleFont` / `theme.bodyFont` vacíos o de la lista cerrada | Hoy se ignoran al pintar, pero se guardan; se rechazan |
| `theme.colors`: solo claves de `TOKEN_NAMES` y, con la paleta resultante, título y texto con contraste ≥ 4,5:1 sobre el fondo y la superficie | Mismo umbral que las pruebas del catálogo; AA garantizada también contra peticiones manipuladas |
| Claves de `textStyles` en la lista blanca de campos editables | Evita basura en el documento |
| Fotos = `Asset` de la invitación | §10.2 |
| Tamaño del cuerpo ≤ 256 kB | §8 |

## 12. Cambio de plantilla (condición 10, RF-03, AT-05)

- Cambiar plantilla o paleta **nunca toca el contenido** del documento (nombres, textos, lugares, horario, foto, estilos de texto).
- Los ajustes de color se conservan **si cumplen AA** con la nueva plantilla. Si no, se descartan y se avisa ("Se han restaurado los colores del nuevo diseño para mantener la legibilidad"); con deshacer se recupera todo.
- Las fuentes elegidas se conservan (siempre son válidas).
- Prueba unitaria: para cada par de plantillas del catálogo, el documento tras el cambio es igual salvo `templateId`/`paletteId` (y, si procede, `theme.colors`).

## 13. Pruebas

### 13.1 Unitarias (Vitest)
- Historial: aplicar, deshacer, rehacer, límite de 100, rehacer se vacía al cambiar, aplicar sin cambios no añade paso, cancelar no deja rastro.
- Reducer: hojas, cambio de plantilla/paleta, colores descartados por contraste, `dirty` derivado, estados de guardado y conflicto.
- Registro de campos: cobertura en ambos sentidos frente al renderizador (§5).
- Validaciones nuevas: fuentes, colores/contraste, claves de `textStyles`, fotos ajenas.
- Cookie de edición: firma, manipulación, caducidad, cambio de clave.
- Imágenes: bytes mágicos; una imagen de prueba con EXIF y GPS sale sin metadatos; límites de píxeles.
- Almacenamiento local: claves con `..`, `/`, `\` rechazadas.
- Copia local: nunca contiene la clave; caducidad de 30 días.
- `autosave.ts` (temporizadores simulados): espera de 2 s, intervalo mínimo de 5 s, una sola petición en vuelo con envío del último estado, reintentos con espera creciente, reanudación con `online`, detención ante 409/401/403/`VALIDATION`/413, y el estado "Guardado" **solo** tras una respuesta 200 que corresponde al estado actual.
- Política de puntos de control: `auto` antes y después de 10 min, `manual` antes y después de 30 s, punto de control previo a sobrescribir.

### 13.2 Integración (BD real, `test:int`)
- `edit-session` con clave correcta e incorrecta (misma respuesta que "no existe").
- `GET/PUT` con cookie, con sesión de la pareja propietaria y con sesión de otra pareja (403/404, AT-23).
- `Origin` distinto → 403; cuerpo > 256 kB → 413; versión obsoleta → 409.
- Subidas: JPG y PNG correctos → WebP; `.exe` renombrado → 415; > 10 MB → 413; cuota superada; rate limit; foto ajena en el documento → `VALIDATION`.
- Limpieza de archivos huérfanos respetando las 10 últimas versiones y la antigüedad de 24 h.
- Autoguardado: `saveKind` crea o no la fila de versión según §8.4; `GET ?fields=version` no devuelve el documento; límites de escritura por IP y por invitación (429); renovación deslizante y caducidad absoluta de la cookie; sobrescribir tras un conflicto deja un punto de control con la versión perdida.

### 13.3 E2E (Playwright, escritorio + móvil, sin clics forzados)

| Prueba | Cubre |
|---|---|
| Wizard → guardar → "Seguir editando" abre el editor sin clave en la URL | Acceso |
| Panel → "Editar" | Acceso con sesión |
| Sin acceso → pantalla con enlace a `/acceso` | §9.7 |
| **AT-06 adaptada**: tocar "Lucía" en la portada abre la hoja con "Nombre 1" enfocado y la barra de formato; escribir "X", Aplicar → la portada muestra "LucíaX"; Deshacer habilitado | F-041/F-042 (C-3) |
| **AT-07**: Deshacer → "Lucía", Rehacer habilitado; Rehacer → "LucíaX" | F-043 |
| Cancelar descarta los cambios de la hoja | T-3 |
| **AT-09 (parte global)**: Colores → token "Títulos" a un color válido, Aplicar → los títulos cambian; Cancelar no aplica; un color sin contraste no se puede aplicar | F-062 |
| Tipografía: cambiar la fuente de títulos | F-061 |
| **AT-05**: con saludo "Los esperamos con alegría", cambiar de plantilla lo conserva; Deshacer vuelve a la plantilla anterior | RF-03, condición 10 |
| Autoguardado: aplicar un cambio → "Guardando…" → "Guardado en el servidor" **sin pulsar Guardar**; recargar → mismo contenido | E-3, AT-11 (parte servidor) |
| Botón Guardar: envía de inmediato y el indicador lo confirma | E-3 |
| Sin conexión (`context.setOffline`): "Sin conexión · guardado solo en este dispositivo"; al volver, se guarda solo | §8.1, §8.2 |
| Conflicto: dos contextos editan; el segundo recibe el diálogo y ambas acciones funcionan; nunca se sobrescribe sin decisión | T-4, §8.3 |
| Detección temprana: el contexto A guarda; el B vuelve a la pestaña sin cambios pendientes y se actualiza con aviso | §8.3 |
| Cerrar con una hoja con cambios sin aplicar → al volver se ofrece recuperarlos | §8.5 |
| Sesión caducada (cookie retirada en la prueba) → estado "Sesión caducada" y los cambios siguen en el dispositivo | §8.2, §9.1 |
| **AT-10 (parte foto)**: subir JPG → aparece en la portada como WebP; `.exe` renombrado → mensaje de error | C-4 |
| Móvil 375×667: acciones de la hoja visibles, "atrás" cierra la hoja, sin desplazamiento horizontal | F-053 |
| Solo teclado: abrir la hoja desde la lista, editar, aplicar, deshacer y guardar | A11y |
| Editor en inglés: abrir, editar y guardar | Condición 9 |
| Las 62 e2e existentes siguen en verde | Regresión |

AT-08 (secciones), la parte de "Música" y "estilo por sección" de AT-09, la parte de vídeo de AT-10 y la vista previa de AT-12/AT-13 **no pertenecen a esta fase** y se indicarán como pendientes en `DEVELOPMENT_PROGRESS.md`.

### 13.4 Medidas
- **RF-04**: script `perf-editor.mjs` (como `perf-gallery.mjs`): 20 cambios de texto con CPU×4; tiempo del evento `input` al cambio en el DOM de la vista previa con `MutationObserver`; **mediana < 300 ms y p95 < 500 ms**.
- axe: 0 violaciones con el editor cerrado, con una hoja abierta y con cada diálogo, en móvil y escritorio.
- Lighthouse del editor (móvil): objetivo ≥ 90 en rendimiento y 100 en accesibilidad.

## 14. Criterios de aceptación de la Fase 4

1. AT-05, AT-06 (adaptada a C-3), AT-07, AT-09 (parte global) y AT-10 (parte foto, si C-4) en verde en escritorio y móvil.
2. RF-04 medido: mediana < 300 ms y p95 < 500 ms.
3. Cancelar nunca modifica el documento ni el historial; Aplicar crea exactamente un paso.
4. Cambiar plantilla o paleta conserva todo el contenido (prueba sobre todo el catálogo).
5. Ningún valor que el servidor rechace puede aplicarse desde la UI; los errores del servidor llevan a la hoja y al campo correctos.
6. Nunca hay clave, token ni cookie legible por JavaScript en `localStorage`, `sessionStorage`, la URL tras cargar ni el HTML.
7. Peticiones con `Origin` ajeno → 403; pareja ajena → 403/404 (AT-23).
8. Autoguardado: todo cambio aplicado llega al servidor sin acción de la persona (con conexión); el indicador muestra "Guardado en el servidor" **solo** tras la confirmación del servidor; sin conexión o con error, el indicador lo dice y la copia local está al día.
9. Conflictos entre dispositivos: nunca se sobrescribe sin decisión explícita; ninguna de las dos opciones pierde datos sin dejar un punto de control o una copia local recuperable.
10. Filas de `InvitationVersion` acotadas según §8.4 (prueba de integración con 100 autoguardados seguidos).
11. Cookie de edición conforme a §9.1 (caducidad, atributos, permisos y revocación probados).
12. Historial conforme a §4.5 (módulo sencillo y pruebas de deshacer/rehacer).
13. (C-4) Imágenes sin EXIF/GPS, tipos falsos rechazados, límites respetados, ninguna URL externa en las fotos del documento; `sharp` verificado según §10.4.
14. axe 0 violaciones; todo operable con teclado; foco gestionado en hojas y diálogos; el indicador de guardado se anuncia sin saturar.
15. Lint, tipos, unitarias, integración y e2e en verde; sin regresiones; sin clics forzados; sin pausas fijas en las e2e de autoguardado.
16. `DEVELOPMENT_PROGRESS.md` actualizado con resultados reales y con lo que queda pendiente.

## 15. Migraciones y dependencias

- **Migraciones: ninguna.** Se usan `Invitation`, `InvitationVersion` y `Asset`, que ya existen; la sesión de edición no guarda estado en la BD; los puntos de control del autoguardado usan la tabla de versiones actual (admite huecos). Si en la Fase 6 se quiere distinguir "automático/manual" en el historial visible, esa migración se propondrá entonces.
- **Dependencias**: `sharp` (o su variante WebAssembly, §10.4). Opcional: `@vitest/coverage-v8` (desarrollo) para medir la cobertura de §4.5. Ninguna más: sin Zustand, Immer ni librerías de UI.
- **Configuración**: `.dev-uploads/` en `.gitignore`; variables nuevas solo con valores por defecto seguros (límites de subida). Sin proveedores externos.

## 16. Riesgos

| Riesgo | Mitigación |
|---|---|
| `sharp` bloqueado por el control de aplicaciones de Windows (como SWC, INC-1) | Prueba aislada antes de instalarla en el proyecto; variante WebAssembly como alternativa |
| Vista en vivo lenta en móviles modestos | `useDeferredValue` para la vista previa; medición desde el primer componente |
| Cookies en navegadores integrados (WhatsApp/Instagram) | Son de primera parte y `SameSite=Strict`, y se establecen en una petición del propio sitio; e2e + prueba manual en un navegador integrado antes de la beta |
| El alcance crece hacia la Fase 5 | Lista cerrada de hojas (§2); el resto queda anotado como pendiente |
| Archivos huérfanos o pérdida de una foto al deshacer después de la limpieza | Margen de 24 h y las 10 últimas versiones; la imagen ausente se muestra sin romper la vista |
| Imágenes muy grandes que agotan la memoria | `limitInputPixels`, tamaño máximo comprobado antes de leer el cuerpo, un procesado a la vez |
| Autoguardado: conflictos más frecuentes entre dispositivos | Detección temprana al volver a la pestaña, `BroadcastChannel`, diálogo explícito, punto de control antes de sobrescribir |
| Autoguardado: crecimiento de `InvitationVersion` | Política de puntos de control (§8.4) con prueba de integración |
| Autoguardado: límite de peticiones con varias personas detrás de la misma IP | Límite también por invitación; un 429 no pierde datos (copia local) y se muestra en el indicador |
| Confusión entre "guardado en el dispositivo" y "guardado en el servidor" | Textos de §8.2; "Guardado" solo tras confirmación del servidor |
| e2e inestables por temporizadores | Esperas a textos de estado con tiempo límite; módulo de programación probado con temporizadores simulados |

## 17. Orden de implementación (con un punto de control al final de cada paso)

| Paso | Contenido | Punto de control |
|---|---|---|
| 4.0 | Prueba aislada de `sharp` (fuera del proyecto, sin commit), §10.4 | Informe: nativa, WASM o subidas desactivadas |
| 4.1 | Acceso: `edit-session` con los requisitos de §9.1, `resolveEditAccess`, comprobación de `Origin`, límite del cuerpo, `GET/PUT` ampliados (`saveKind`, `?fields=version`, puntos de control, límites separados) | Integración verde |
| 4.2 | `history.ts`, estado y registro de campos; separar `data-field` de los nombres | Unitarias verdes con la cobertura de §4.5; instantáneas del renderizador sin cambios visuales |
| 4.3 | Ruta, `EditorApp`, diseños móvil y escritorio, `LivePreview`, `Sheet`, tocar para editar | e2e de acceso y hoja vacía; axe |
| 4.4 | Hojas de contenido y `FormatBar` | AT-06, AT-07 |
| 4.5 | Diseño, colores y tipografía + validaciones del servidor | AT-05, AT-09 (parte global) |
| 4.6 | `autosave.ts`, indicador de estado, botón Guardar, copia local y recuperación, conflictos y detección temprana, accesos desde el wizard y el panel, nuevo enlace de edición | AT-11 (parte servidor); e2e de autoguardado, sin conexión y conflicto |
| 4.7 | Imágenes (si C-4) | AT-10 (parte foto) |
| 4.8 | Medidas (RF-04, axe, Lighthouse), regresión completa, `DEVELOPMENT_PROGRESS.md` | Criterios de §14 |

En paralelo (condición 8), el plan del catálogo puede avanzar en sus mejoras E-1, E-2 y E-6 (numeración propia de `PLAN_MEJORA_CATALOGO.md`, distinta de las decisiones E-1…E-5 de este documento) sin tocar el editor; sus mejoras E-3/E-4 después de la Fase 5.
