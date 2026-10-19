# Plan de la siguiente fase — Fase 4 · Editor

> Fecha: 19/10/2026 · Base: commit `cca3d3a` · **Resumen de alto nivel. El diseño técnico detallado está en `docs/DISENO_TECNICO_FASE4.md`, que prevalece si hay diferencias.** No se ha empezado.
> La Fase 4 se mantiene como siguiente fase tanto en el roadmap original como en el propuesto: el reordenamiento (Decisión A) solo afecta a 7, 8 y 9.

## 1. Objetivo

Que la pareja, tras crear su invitación, edite su contenido con **vista en vivo** desde el móvil y el escritorio, sin perder cambios y sin romper el diseño elegido.

## 2. Alcance

| Incluido | Ids | Notas |
|---|---|---|
| Pantalla de editor `/editar/[slug]` con acceso por `editKey` (fragmento `#k=`) o sesión de la pareja propietaria | F-040 | Reutiliza la autorización existente del `PUT` |
| Vista en vivo con el renderizador `InvitationView` | F-040, RF-04 | Actualización < 300 ms |
| Hojas de edición por campo/sección (vía principal y accesible) | F-045 | Sustituye a la edición en el sitio si se aprueba C-3 |
| Deshacer/rehacer con historial en memoria | F-043 | Coherente con "Aplicar/Cancelar" de cada hoja (T-3) |
| Colores: paletas de la plantilla + ajuste dentro de listas cerradas | F-062 | Sin colores libres que rompan AA |
| Tipografía dentro de la lista cerrada | F-061 | |
| Portada: nombres, fecha, texto, layout de la plantilla | F-064 | Foto según C-4 (ver §3) |
| Diseño móvil: barra inferior, hojas a pantalla completa | F-053 | |
| Cambiar de plantilla/paleta sin perder contenido | RF-03 | Ya garantizado por el esquema |
| Guardado explícito con `docVersion` y 409 visible | — | El autoguardado completo es Fase 6 |

**Fuera de alcance**: edición en el sitio (F-041/F-042, si C-3 = P2), secciones adicionales (Fase 5), autoguardado e historial en servidor (Fase 6), publicación (Fase 8), animación de entrada (F-063, Fase 8).

## 3. Decisiones necesarias antes de empezar

| # | Decisión | Propuesta |
|---|---|---|
| C-3 | Edición en el sitio | Hojas de edición en Fase 4; en el sitio como P2 |
| C-4 | Foto de portada en Fase 4 | Sí, con **adaptador de almacenamiento** (interfaz) e implementación local en disco solo para desarrollo/test (`.dev-assets/`, ignorado en git); proveedor real en 12a (D-10). Si no se aprueba, la portada sin foto y A-1 pasa a la Fase 5 |
| — | Migraciones | Ninguna prevista si C-4 = no. Si C-4 = sí, el modelo `Asset` ya existe; se verificará si hace falta algún campo y se documentará antes de migrar |

## 4. Tareas

| # | Tarea | Depende de | Pruebas |
|---|---|---|---|
| T1 | Ruta y carga del editor: `editKey` del fragmento o sesión; 401/403/404 con mensajes del contrato de errores | — | Integración: acceso con clave correcta, incorrecta, sin clave, pareja ajena (AT-23) |
| T2 | Estado del editor (documento, cambios pendientes, deshacer/rehacer) como módulo puro | — | Unitarias: aplicar, deshacer, rehacer, límite de historial, cancelar hoja |
| T3 | Layout del editor: vista en vivo + panel (escritorio) / vista + barra + hojas (móvil) | T1 | e2e 375×667, Pixel 7, 1280×720; axe |
| T4 | Hojas de edición de portada, saludo, ceremonia, fiesta, horario (secciones ya existentes) con validación del esquema Zod | T2, T3 | Unitarias de validación; e2e AT-05 |
| T5 | Selector de paleta y tipografía con vista previa | T2 | Contraste AA por combinación (unitarias); e2e |
| T6 | Cambio de plantilla conservando contenido | T2 | e2e: cambia plantilla y el texto permanece (RF-03) |
| T7 | Guardar: `PUT` con `docVersion`; 409 → aviso con opción de recargar sin perder la copia local | T2 | Integración 409; e2e de conflicto con dos contextos |
| T8 | (Si C-4) Subida de foto de portada: validación de tipo y tamaño, procesado (redimensionado, WebP, sin EXIF), adaptador de almacenamiento | T4 | Unitarias del procesado (EXIF eliminado); integración de rechazo de tipos/tamaños; e2e de subida |
| T9 | Enlaces de entrada al editor desde `/panel/[slug]` y desde el final del wizard | T1 | e2e |
| T10 | Medición: RF-04 (< 300 ms de cambio a vista), Lighthouse del editor, axe | T3–T7 | Script de medida + Lighthouse |
| T11 | Actualizar `DEVELOPMENT_PROGRESS.md` con resultados reales | Todo | — |

Restricciones que se mantienen: nada de `editKey`, tokens ni secretos en `localStorage`; sin clics forzados en e2e; datos de prueba con prefijo `dev-`/`e2e-`; sin proveedores externos.

## 5. Criterios de aceptación

1. **AT-05**: editar un texto se refleja en la vista en vivo en < 300 ms (medido, mediana de 20 cambios, móvil CPU×4).
2. **AT-07** (deshacer/rehacer; corregido el 19/10/2026: la versión anterior citaba por error AT-09, que es "estilos"): deshacer y rehacer funcionan en todas las hojas; "Cancelar" en una hoja no deja rastro en el historial.
3. AT-06/AT-07 adaptadas a hojas de edición (si C-3), indicando en `DEVELOPMENT_PROGRESS.md` que la versión en el sitio queda pendiente.
4. Ningún campo acepta un valor que el esquema rechace; los errores se muestran junto al campo y se anuncian (a11y).
5. Guardar con versión obsoleta muestra el conflicto y no pierde cambios.
6. Cambiar plantilla o paleta conserva todo el contenido.
7. Acceso: sin clave → no se ve contenido; pareja ajena → 403/404 (AT-23).
8. axe 0 violaciones en editor (móvil y escritorio); todo operable con teclado; foco gestionado al abrir/cerrar hojas.
9. Lint, tipos, unitarias, integración y e2e (desktop + móvil) en verde; sin regresión de las 62 e2e existentes; Lighthouse del editor ≥ 90 en rendimiento móvil (objetivo, no requisito de la spec).
10. (Si C-4) La foto subida no conserva EXIF/GPS; tipos no imagen rechazados; tamaño máximo respetado.

## 6. Riesgos

| Riesgo | Mitigación |
|---|---|
| Vista en vivo lenta con documentos grandes | Renderizado con transición diferida (`useDeferredValue`), medición desde T3 |
| Conflictos de estado entre hoja y historial | Módulo puro con pruebas antes de la UI (T2) |
| Alcance del editor crece hacia la Fase 5 | Solo secciones ya existentes en el wizard; el resto, Fase 5 |
| Almacenamiento local de fotos se cuela en producción | El adaptador local falla al arrancar si `APP_ENV=production` (como el resto de validaciones de entorno) |

## 7. Estimación relativa

Fase de esfuerzo **alto** (la mayor hasta ahora en UI). Sin T8: ~70 % del esfuerzo; T8 añade ~30 %.
