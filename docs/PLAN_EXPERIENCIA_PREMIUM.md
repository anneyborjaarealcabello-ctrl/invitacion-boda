# Plan técnico y visual · Experiencia premium del invitado

> **Estado:** **aprobado con ajustes por la propietaria el 20/10/2026** (decisiones en §9). Todavía no se ha programado nada: cada etapa necesita autorización expresa y termina con una demostración en Chrome y la aprobación de la propietaria antes de la siguiente.
> **Origen:** UAT de la propietaria en Chrome tras la Etapa A de la Fase 5: «la invitación todavía es demasiado básica para un producto premium».
> **Relación con otros documentos:** amplía `DISENO_TECNICO_FASE5.md` (Etapa B, §5.1) y adelanta partes de la Fase 8 y de la apertura premium 8b descritas en `UAT_ROADMAP_Y_ARQUITECTURA.md`.

---

## 0. Resumen en lenguaje sencillo

**Por qué hoy se ve básica.** Lo que se ha construido hasta ahora es sobre todo el **editor** (dónde la pareja escribe y ordena su invitación). La **experiencia del invitado** (lo que ve quien abre el enlace) todavía no existe: estaba planificada para la Fase 8. Por eso:

- La **cuenta atrás** solo calcula los días una vez («333 días»). No tiene horas, minutos ni segundos, y no se mueve.
- La **música** solo se configura. Nadie la reproduce: estaba previsto hacerlo en la Fase 8.
- El **sobre con lacre** está diseñado sobre el papel (fase 8b), pero no programado.
- Las 4 plantillas son **provisionales**: cambian portada, colores y letra, pero el resto de secciones se ve igual en todas. El sistema para que cada plantilla tenga su propia composición es justamente la **Etapa B**.

**Qué propongo.** Construir ahora una **«Vista de invitado» privada**: la invitación tal como la verá un invitado en su móvil, con sobre, lacre, música y cuenta atrás en vivo. Solo la pareja puede abrirla, y no hace falta publicar nada. La futura página pública (Fase 8) reutilizará exactamente esa vista. Así podrás revisarlo todo en Chrome desde la primera etapa.

**En 5 etapas, cada una con una demostración para ti en Chrome:**

| Etapa | Qué verás | Esfuerzo |
|---|---|---|
| **P1** | Vista de invitado + cuenta atrás en vivo (días, horas, minutos, segundos) | Pequeño |
| **P2** | Sobre con los nombres, lacre con iniciales, apertura animada, la tarjeta sale y se despliega la invitación; botón «Saltar» | Grande |
| **P3** | Música que se escucha: reproducir, pausar, volumen (pistas de demostración de uso autorizado) | Medio |
| **P4** | Diseño premium: cada plantilla con su composición, fotos integradas, transiciones al desplazarse (Etapa B1) | Grande |
| **P5** | Secciones nuevas (historia, menú, alojamiento, transporte) y hoja de contactos visual para tu aprobación (Etapas B2 y B3) | Medio |

**Decisiones tomadas** (§9): vista de invitado y apertura adelantadas, biblioteca musical propia empezando con pistas de demostración, orden P1 → P2 → P3 → P4 → P5, dos plantillas insignia y commit local de recuperación antes de P1 (con autorización específica). El orden de la tabla es el orden aprobado.

---

## 1. Estado real del código (revisado el 20/10/2026)

| Pieza | Qué existe | Qué falta | Dónde está |
|---|---|---|---|
| Renderizador de la invitación | Un único componente (`InvitationView`) para galería, editor y futura página pública. Es **estático**: se pinta una vez, sin interactividad. Escala con unidades de contenedor (`cqw`) | Partes «vivas» en el cliente (cuenta atrás, música, apertura, transiciones) | `packages/templates/src/render/` |
| Cuenta atrás | Calcula **solo los días** en el momento de pintar (`daysUntilEvent`, con zona horaria). Si no hay fecha muestra «Fecha por confirmar»; el día de la boda y después, un texto | Horas, minutos, segundos; actualización cada segundo; usar también la **hora** del evento | `sections.tsx` → `Countdown`; `template-engine/src/date.ts` (ya tiene `zonedToUtc`) |
| Música | Configuración en el editor (YouTube validado, «Intentar reproducir al abrir») | **Ningún reproductor.** Por decisión F5-2 la reproducción era de la Fase 8 | `template-engine/src/music.ts`, hoja Música |
| Sobre y lacre | En el documento existen `theme.envelope.paper` y `theme.envelope.seal` (colores, sin uso). Diseño funcional completo en `UAT_ROADMAP_Y_ARQUITECTURA.md` (8b-1 y 8b-2), pendiente de decisión U-3 | Componente, coreografía, configuración en el editor, valores por plantilla | — |
| Página del invitado | **No existe.** Solo hay rutas de acceso, crear, editar, panel y verificar | Vista de invitado (privada ahora; pública en la Fase 8) | `apps/web/app/[locale]/` |
| Composición por plantilla | Solo cambia la **portada** (`centered`, `framed`, `arch`, `split`) y el adorno. El resto de secciones es idéntico en las 4 plantillas | Variantes por sección y ritmo (§5.1 de la Fase 5) = **Etapa B1** | `catalog.ts`, `sections.tsx` |
| Fotos | Portada: cuadrada al 60 % del ancho, con esquinas o arco. Galería: cuadrícula fija de 2 columnas | Fotos a sangre, marcos por plantilla, mosaico/tira, visor a pantalla completa | `sections.tsx` → `Hero`, `Gallery` |
| Transiciones | Ninguna | Entradas suaves al desplazarse; apertura | — |
| Catálogo | 4 plantillas **provisionales de desarrollo** (`dev-*`, decisión D-6 abierta), sin ilustraciones ni texturas | Catálogo comercial con dirección de arte | `catalog.ts` |

**Conclusión:** los cuatro puntos de la UAT son reales. Ninguno es un fallo de la Etapa A: son piezas planificadas para la Etapa B y para las fases 8/8b. Lo que propongo es **adelantarlas y reordenarlas** para que la experiencia premium llegue antes que el resto de funciones de gestión.

---

## 2. Arquitectura propuesta: «Vista de invitado»

### 2.1 Idea

```
┌──────────────────────────── Vista de invitado ────────────────────────────┐
│  Capa de apertura (sobre + lacre)  ← cliente, opcional, saltable          │
│  ─────────────────────────────────────────────────────────────────────── │
│  InvitationView (la de siempre, pintada en el servidor, completa y legible)│
│    · «islas» vivas en el cliente: cuenta atrás, reproductor, galería       │
│    · entradas suaves al desplazarse                                        │
└────────────────────────────────────────────────────────────────────────────┘
```

- **Una sola vista para todo.** El mismo componente sirve para:
  - la **vista previa privada** que se añade ahora (`/editar/[slug]/invitado`, solo con la sesión de edición; `noindex`);
  - el botón **«Ver como invitado»** del editor y del panel;
  - la **página pública** de la Fase 8 (`/i/[slug]`), que solo añadirá publicar, enlaces personales y RSVP real.
- **Nunca bloquea la lectura.** La invitación se pinta completa en el servidor. El sobre, la música y la cuenta atrás se montan encima en el cliente. Sin JavaScript, o si algo falla, se ve la invitación normal.
- **«Islas» en el cliente.** El renderizador sigue siendo estático y probado. Las partes vivas son componentes pequeños con `"use client"` que reciben el estado inicial del servidor: así no hay saltos de diseño (CLS) ni diferencias entre servidor y cliente.
- **Mismo motor en el editor.** La vista previa del editor muestra la cuenta atrás en vivo. El sobre y la música solo suenan y se abren en «Ver como invitado», para no molestar mientras se edita.

### 2.2 Módulos nuevos

| Módulo | Contenido |
|---|---|
| `packages/template-engine` | `countdownParts(eventInstant, now)` → días/horas/minutos/segundos; `eventInstant(doc)` (fecha + hora + zona → instante UTC); ampliación de `theme.envelope` (§3.3); proveedores de música (§4) |
| `packages/templates/src/live/` | Islas cliente: `LiveCountdown`, `MusicPlayer`, `Reveal` (entradas al desplazarse), `GalleryViewer` |
| `packages/templates/src/opening/` | `EnvelopeOpening`: sobre, lacre, solapa y tarjeta (SVG + CSS) y su coreografía |
| `apps/web/app/[locale]/editar/[slug]/invitado/` | Ruta privada de la vista de invitado |
| `apps/web/src/features/editor` | Botón «Ver como invitado», hoja **Apertura** |

**Dependencias:** ninguna nueva para animaciones (CSS + Web Animations API, como ya fijaba el diseño de 8b). La música depende de la decisión del §4.

---

## 3. Diseño funcional y visual de cada pieza

### 3.1 Cuenta atrás en tiempo real (P1)

- **Cálculo:** instante del evento = fecha + hora + zona horaria (`zonedToUtc`, ya probado). Sin hora → se toma el **inicio de la ceremonia** si existe y, si no, las 00:00 de ese día en esa zona. La cuenta es correcta para invitados de cualquier país (todos ven lo mismo, porque se cuenta hasta un instante absoluto) y en los cambios de horario de verano.
- **Presentación:** cuatro bloques **Días · Horas · Minutos · Segundos** con las etiquetas editables de la hoja Cuenta atrás. Se actualiza cada segundo con un único temporizador sincronizado con el reloj (sin deriva) y se pausa cuando la pestaña no está visible.
- **Estados:**
  - Sin fecha: «Fecha por confirmar».
  - Menos de 1 día: horas, minutos y segundos.
  - Al llegar a cero: «¡Hoy es el gran día!».
  - Después de la boda: el texto actual.
- **Accesibilidad:**
  - Los lectores de pantalla **no** reciben un anuncio cada segundo, que sería insoportable. Se ofrece una frase completa estática: «Faltan 333 días, 4 horas y 12 minutos».
  - Con «reducir movimiento», las cifras cambian sin animación.
- **Sin saltos de diseño:** el servidor pinta ya los cuatro bloques con el valor del momento, y las cifras tienen ancho fijo (tabulares).
- **Variantes visuales (Etapa B1):** cifras grandes · anillo SVG · línea discreta, según la plantilla.

### 3.2 Música funcional (P3)

Ver §4: hay una decisión de producto y legal previa. Comportamiento común a cualquier fuente:

- **Nunca suena antes de un gesto del invitado.** Es una restricción de los navegadores (iOS y Android bloquean el sonido automático). El gesto natural es **tocar el lacre**: si «Intentar reproducir al abrir» está activo, la música empieza en ese momento. Sin sobre, empieza con el botón de música.
- **Controles:** botón flotante discreto (▶︎/❚❚) siempre accesible, con nombre accesible «Reproducir música» / «Pausar música». Al desplegarlo, volumen y título de la canción.
- **Volumen:**
  - En Android y en ordenador, deslizador de volumen.
  - **En iPhone/iPad el sistema no permite cambiar el volumen desde una web.** Ahí se muestra solo silenciar/activar y se usan los botones del teléfono. Es una limitación de Apple, no nuestra; se oculta el deslizador para no prometer algo que no funciona.
- **Respeto al invitado:**
  - Se pausa al cambiar de pestaña o al bloquear la pantalla.
  - Se recuerda la elección (silenciado o no) en ese dispositivo.
  - Se baja el volumen al reproducir un vídeo de la invitación.
  - El RSVP sigue funcionando sin música.
- **Pruebas:** reproductor simulado en las e2e (sin red externa). Prueba manual en iPhone y Android reales (INC-21).

### 3.3 Apertura con sobre y lacre (P2)

**Coreografía (≈ 3 s, saltable en todo momento):**

1. **Sobre cerrado** centrado sobre el fondo de la plantilla, con:
   - **los nombres** («Lucía & Tomás») en la letra de títulos de la plantilla;
   - o el nombre del invitado («Para la familia García») cuando existan los enlaces personales (Fase 9).
2. **Lacre** con las **iniciales** (`sealInitials`, ya existe) y un brillo sutil en reposo. Un texto discreto invita a «Toca el lacre para abrir».
3. **Al tocar:**
   - el lacre se parte en dos mitades;
   - la solapa gira en 3D (`rotateX`) mostrando el **forro** interior;
   - si está activada, la música empieza aquí (gesto válido).
4. **La tarjeta sale** del sobre. Es una miniatura de la **portada real** de la invitación, no una imagen fija.
5. **La tarjeta crece** hasta ocupar la pantalla (técnica FLIP: solo `transform`/`opacity`), el sobre se desvanece y queda la invitación completa con el foco en el título.

**Adaptación a cada plantilla** (valores por defecto en el manifiesto, personalizables en la hoja Apertura):

| Plantilla | Papel | Forro | Lacre | Solapa |
|---|---|---|---|---|
| Aurora | marfil rosado | patrón floral fino | rosa empolvado | pico clásico |
| Litoral | arena | ondas | azul mar | recta |
| Salvia | lino verde | ramas | terracota | redondeada |
| Noche | azul noche | estrellas doradas | oro | pico clásico |

`theme.envelope` se amplía con `enabled`, `lining` (patrón) y `flap`, sin perder `paper` y `seal`. Los documentos antiguos reciben valores por defecto (`upgradeStoredDoc`, ya existe). Cambiar de plantilla no pierde la elección (RF-03).

**Reglas:**

- **Saltar:**
  - el botón «Ver invitación» está siempre visible desde el primer instante;
  - Esc también salta la animación.
- **Cuándo se repite (ajuste de la propietaria, 20/10/2026):**
  - **Cada nueva visita al enlace** vuelve a mostrar la apertura: el invitado puede revivirla cada vez que abre la invitación (por ejemplo, desde WhatsApp días después).
  - **Dentro de la misma visita no se repite innecesariamente:** al recargar la página o volver desde el mapa o el calendario se va directo a la invitación. Técnicamente se guarda una marca de «ya abierta» en el almacenamiento de la sesión de esa pestaña (`sessionStorage`), que el navegador borra al cerrarla. No se usa almacenamiento permanente ni cookies.
  - **Siempre se puede saltar** («Ver invitación», visible desde el primer instante, y la tecla Esc) y **siempre se puede volver a ver**: el botón «Ver la apertura de nuevo» está en el pie de la invitación y en el menú del reproductor.
  - Si el almacenamiento de la sesión no está disponible (modo privado estricto o navegadores integrados), se muestra la apertura en cada carga, siempre saltable.
- **Reducir movimiento:** fundido sencillo, sin 3D.
- **Accesibilidad:**
  - el sobre es un botón con nombre accesible «Abrir la invitación de Lucía y Tomás»;
  - lo decorativo queda oculto a los lectores de pantalla;
  - al terminar, el foco pasa al título.
- **Rendimiento:**
  - ≤ 15 kB de JS adicional;
  - 60 fps en un móvil medio (CPU ×4);
  - cero peticiones a terceros;
  - texturas con SVG y degradados, sin imágenes pesadas.
- **Originalidad:** diseño propio; ningún recurso ni coreografía copiados de la competencia.

**Configuración en el editor (hoja Apertura):**

- activar/desactivar;
- colores de papel y lacre (con comprobación de contraste de los nombres);
- forro;
- iniciales del lacre;
- botón **«Ver apertura»**, que reproduce la animación en la vista previa.

### 3.4 Diseño visual premium (P4 = Etapa B1 ampliada)

Base: el **sistema de composición y ritmo** ya aprobado en `DISENO_TECNICO_FASE5.md` §5.1 (variantes por sección, ritmo de fondos, separadores y densidad, y la regla de que dos plantillas difieran en al menos 4 secciones). Propongo ampliarlo con:

- **Fotos integradas:**
  - **Portada** con 3 tratamientos según la plantilla:
    - foto a sangre con degradado y nombres encima (con contraste garantizado);
    - foto en arco o marco;
    - foto tipo «polaroid» ligeramente girada.
  - **Galería:**
    - mosaico (alturas variadas) o tira deslizable;
    - **visor a pantalla completa** al tocar, con gestos, teclado y texto alternativo.
  - **Formas de foto** por plantilla (redondeada, arco, círculo).
- **Transiciones cuidadas:**
  - Al desplazarse, cada sección entra con un fundido y un desplazamiento corto (Intersection Observer, 400–600 ms, solo `opacity`/`transform`).
  - Las fotos se revelan con una cortina suave.
  - Nada se anima si el invitado pide reducir movimiento.
  - El contenido nunca está oculto para buscadores ni para lectores de pantalla.
- **Ritmo y aire:**
  - Bandas de color a todo el ancho y separadores con adornos propios.
  - Composiciones asimétricas en la plantilla «dividida».
  - Capitulares en el saludo tipo «carta».
- **Tipografía:**
  - Pesos 600/700 reales (INC-13) para las negritas.
  - Versalitas en fechas y lugares.
- **Límite honesto:** el código aporta el **sistema** (composición, fotos, movimiento). La sensación final de lujo depende también de la **dirección de arte**: ilustraciones, adornos, texturas de papel, combinaciones tipográficas. P4 entrega **2 plantillas «insignia» completamente cuidadas** como referencia de calidad (D-P4, aprobada con ajustes).
  - **Deben diferenciarse en las seis dimensiones**, no solo en colores:
    - composición de las secciones;
    - tratamiento de la fotografía;
    - tipografía;
    - sobre (papel, forro, solapa);
    - lacre (forma, relieve, iniciales);
    - animaciones (coreografía de apertura y entradas de sección).
  - Una prueba automática comprueba que difieren en todas ellas según sus manifiestos. La **aprobación visual de la propietaria en Chrome** es obligatoria antes de dar su diseño por terminado; la prueba no la sustituye.
  - Las otras dos plantillas provisionales reciben el sistema de composición sin el mismo nivel de acabado.

### 3.5 Secciones nuevas y aprobación visual (P5 = Etapas B2 y B3)

Sin cambios respecto a lo aprobado: Historia, Menú, Alojamiento y Transporte con sus variantes y sus hojas. Después, la **hoja de contactos**: todas las secciones × combinaciones × 360/768/1280 px, para tu aprobación visual antes de la Etapa C (preguntas del RSVP).

---

## 4. Música: decisión previa necesaria (reabre D-7)

**Problema:** la fuente aprobada hoy es YouTube. Las condiciones de uso de su reproductor exigen, en resumen, que el reproductor **sea visible** y no se use como «música de fondo» con el vídeo oculto. Hacerlo arriesga el bloqueo y no sería un producto serio. Además, cualquier canción comercial tiene derechos de autor. Este punto debe revisarlo un asesor legal antes de comercializar (en España, la comunicación pública de música).

| Opción | Cómo funciona | Control (play/pausa/volumen) | Riesgo legal | Mi valoración |
|---|---|---|---|---|
| **A · Biblioteca propia** | 20–40 pistas instrumentales con licencia comprada para este uso; la pareja elige | Total (audio propio) | Bajo (licencias claras) | **Recomendada para la beta**: rápida, fiable y premium |
| **B · Subir su canción** | La pareja sube un MP3/M4A (≤ 10 MB) y declara que tiene derecho a usarlo | Total | Medio (responsabilidad de la pareja; requiere condiciones legales) | Recomendada **junto a A**, cuando legal lo valide |
| **C · YouTube visible** | Mini-reproductor visible de YouTube dentro de la invitación | Parcial (sin volumen en iPhone; carga cookies de Google tras el gesto) | Medio (privacidad: aviso y consentimiento) | Mantener como opción secundaria |
| D · Spotify/Apple Music | Fragmentos de 30 s o requiere cuenta del invitado | Muy limitado | — | Descartada |

**Decisión (D-P2, aprobada con ajustes el 20/10/2026):**
- **Opción A**, biblioteca musical propia.
- **Al principio solo con pistas de demostración** cuyo uso esté autorizado: dominio público, o licencias que permitan expresamente este uso, documentadas con su origen y licencia en el repositorio.
- **No se compran licencias ni se contratan servicios sin autorización expresa** de la propietaria.
- **B (canción propia de los novios)** queda **prevista en la arquitectura** (proveedor `upload` en el registro extensible), pero desactivada hasta la revisión legal.
- **C (YouTube)** se mantiene como está (configuración) hasta decidir si se ofrece como reproductor visible.
- El esquema ya tiene un **registro de proveedores extensible** (Etapa A): añadir `library` y `upload` no rompe los borradores existentes.

---

## 5. Qué corresponde a cada fase

| Funcionalidad | Planificación original | Propuesta |
|---|---|---|
| Cuenta atrás con segundos | Etapa B1 (variantes) + Fase 8 (pública) | **P1**, ahora |
| Vista de invitado privada | No existía (solo Fase 8 pública) | **P1**, ahora (base de la Fase 8) |
| Reproductor de música | Fase 8 | **P3**, ahora (tras decidir §4) |
| Sobre + lacre + apertura (8b-1) | Fase 8b-1, con la página pública (U-3 pendiente) | **P2**, ahora en la vista privada |
| Tarjeta que sale del sobre (FLIP, 8b-2) | 8b-2 (comercial) | **P2**: una coreografía; las otras 2 siguen en 8b-2 |
| Composición por plantilla, fotos, transiciones | Etapa B1 | **P4** (ampliada con fotos, visor y entradas) |
| Secciones nuevas + hoja de contactos | Etapas B2, B3 | **P5** |
| Constructor de preguntas RSVP | Etapa C | Sin cambios, después de P5 |
| Publicar, URL pública, enlaces personales, QR, WhatsApp | Fase 8 / 7a / 9 | Sin cambios: la Fase 8 reutilizará la vista de P1–P4 |

---

## 6. Etapas, demostraciones en Chrome y criterios de aceptación

Cada etapa termina con: pruebas en verde, actualización de `DEVELOPMENT_PROGRESS.md`, informe y **tu revisión en Chrome** (`bash iniciar.sh`) antes de seguir. Sin commits ni pushes sin tu autorización.

### P1 · Vista de invitado + cuenta atrás en vivo
- **Demo en Chrome:**
  - Editor → «Ver como invitado»: la invitación a pantalla completa, como en un móvil.
  - La cuenta atrás corre segundo a segundo.
  - Si cambias la hora o la zona horaria en «Fecha y hora», la cifra cambia.
  - En el modo móvil de Chrome (F12 → icono de móvil) se ve como en un teléfono.
- **Aceptación:**
  - cálculo correcto con hora y zona;
  - sin deriva tras 10 minutos;
  - pausa con la pestaña oculta;
  - 0 saltos de diseño;
  - axe sin infracciones;
  - la vista solo se abre con la sesión de la pareja.

### P2 · Apertura con sobre y lacre
- **Demo:** «Ver como invitado» empieza con el sobre y los nombres.
  - Tocar el lacre → apertura → la tarjeta sale y se despliega la invitación.
  - Probar «Ver invitación» (saltar), Esc y «Ver la apertura de nuevo».
  - Recargar: en la misma visita no se repite. Cerrar la pestaña y abrir de nuevo el enlace: se repite (nueva visita).
  - Hoja Apertura: cambiar colores y ver el resultado con «Ver apertura».
  - Las 4 plantillas con su sobre.
- **Aceptación:**
  - saltable desde el primer instante y siempre se puede volver a ver;
  - se repite en cada nueva visita y no al recargar dentro de la misma (prueba e2e con dos contextos de navegador);
  - movimiento reducido;
  - foco y lector de pantalla correctos;
  - ≤ 15 kB de JS;
  - 60 fps (traza de rendimiento con CPU ×4);
  - sin JavaScript se ve la invitación.

### P3 · Música
- **Demo:** elegir una de las pistas de demostración de la biblioteca (uso autorizado, origen y licencia documentados).
  - Abrir como invitado: suena al tocar el lacre.
  - Pausar, reanudar, volumen.
  - Cambiar de pestaña (se pausa) y volver.
  - Silenciar y recargar (se recuerda).
- **Aceptación:**
  - nunca suena sin gesto;
  - controles accesibles con teclado y lector;
  - en iPhone sin deslizador de volumen;
  - prueba manual en iPhone y Android reales antes de la beta.

### P4 · Diseño premium (B1 ampliada)
- **Demo:**
  - las 4 plantillas con composiciones claramente distintas;
  - las 2 plantillas insignia, distintas en composición, fotografía, tipografía, sobre, lacre y animaciones;
  - portada con foto a sangre;
  - galería en mosaico y tira con visor;
  - entradas suaves al desplazarse.
- **Aceptación:**
  - regla de diferenciación (≥ 4 secciones distintas entre plantillas);
  - RF-03 (cualquier documento en cualquier variante);
  - contraste AA, también con texto sobre foto;
  - LCP < 2,5 s y CLS < 0,05 en móvil;
  - **tu aprobación visual de ambas plantillas insignia en Chrome** (obligatoria para darlas por terminadas).

### P5 · Secciones nuevas + hoja de contactos (B2, B3)
- **Demo:** Historia, Menú, Alojamiento y Transporte en todas las plantillas; hoja de contactos en HTML para revisar de un vistazo.
- **Aceptación:** criterios de la Fase 5 §8 y tu aprobación visual. Después, Etapa C.

### Página de demostración
Desde P1 se añade una página **solo de desarrollo**, `/demo`, con invitaciones de ejemplo ficticias: una por plantilla, con fotos de muestra libres de derechos y fecha a 100 días. Así puedes comparar sin crear borradores. No existe en producción.

---

## 7. Pruebas

| Tipo | Qué se prueba |
|---|---|
| Unitarias (motor) | `countdownParts` y `eventInstant`: zonas horarias (Madrid, Ciudad de México, Buenos Aires), cambio de horario de verano, sin hora, sin fecha, el mismo día y después; ampliación de `theme.envelope` con compatibilidad; proveedores de música nuevos |
| Unitarias (plantillas) | Todas las variantes × documento máximo/mínimo; sobre de cada plantilla con contraste AA de los nombres; regla de diferenciación |
| e2e (escritorio y móvil) | Reloj simulado (`page.clock`) para comprobar el avance de la cuenta atrás; apertura: tocar, saltar, Esc, recordar, movimiento reducido emulado, sin JavaScript; música con reproductor simulado: gesto, pausa, volumen, ocultar pestaña; acceso privado a la vista de invitado |
| Accesibilidad | axe en vista de invitado (antes y después de abrir), hoja Apertura y reproductor |
| Rendimiento | Presupuesto de JS por etapa; traza de fotogramas de la apertura (CPU ×4); Lighthouse móvil de la vista de invitado |
| Visual | Capturas de cada etapa (sobre cerrado, abriéndose, invitación) en 360/768/1280 px y las 4 plantillas, para la hoja de contactos |
| Manual | iPhone (Safari) y Android (Chrome), también abriendo desde WhatsApp (INC-21), antes de la beta |

---

## 8. Riesgos

| Riesgo | Mitigación |
|---|---|
| Apariencia «premium» subjetiva | Revisión visual tuya en cada etapa; 2 plantillas insignia como referencia; posibilidad de incorporar dirección de arte externa (D-P4) |
| Música y derechos de autor | Decisión §4 y revisión legal antes de comercializar |
| Animaciones lentas en móviles modestos | Solo `transform`/`opacity`; presupuesto medido; movimiento reducido; siempre saltable |
| Navegadores integrados (WhatsApp/Instagram) | Prueba manual (INC-21); la invitación se ve aunque falle la apertura |
| Alcance creciente | Una etapa cada vez, con tu aprobación entre etapas |

---

## 9. Decisiones (aprobadas el 20/10/2026)

| # | Decisión | Resultado |
|---|---|---|
| **D-P1** | Adelantar ahora la vista de invitado privada y la cuenta atrás funcional (y la apertura 8b-1 en P2; resuelve U-3) | ✅ **Aprobada** |
| **D-P2** | Fuente de música (§4) | ✅ **Aprobada con ajustes:** opción A con pistas de demostración de uso autorizado; sin compras ni contrataciones sin autorización; canción propia (B) prevista tras la revisión legal |
| **D-P3** | Orden de etapas | ✅ **Aprobada:** P1 → P2 → P3 → P4 → P5 |
| **D-P4** | Dos plantillas insignia | ✅ **Aprobada con ajustes:** diferenciadas en composición, fotografía, tipografía, sobre, lacre y animaciones; revisión visual de ambas en Chrome antes de darlas por terminadas |
| **D-P5** | Commit local de recuperación antes de P1 | ✅ **Aprobada condicionalmente:** lista de archivos revisada, sin información privada, stash de Codespaces protegido y **autorización específica** antes del commit. Sin push |
| **Ajuste** | Repetición de la apertura | ✅ Se repite en cada nueva visita, no al recargar en la misma; siempre saltable y siempre se puede volver a ver (§3.3) |

**Forma de trabajo acordada:** una etapa cada vez. Cada etapa necesita autorización expresa para empezar y termina con una demostración en Chrome y la aprobación de la propietaria antes de la siguiente. P1 **no** está autorizada todavía.
