# Plan de beta gratuita y MVP

> Fecha: 19/10/2026 · Base: commit `cca3d3a` · **Aprobado como base de planificación (19/10/2026) con condiciones.**
> Cambios por la aprobación: §2.6 → se aplica la opción A con **boda + 90 días**; §3 → la Fase 9a modela **invitados individuales, grupos y hogares/familias** (no solo un campo `grupo`) y la 9b admite **enlace general y enlaces personales** por invitado u hogar (con un token no adivinable, rate limit y sin revelar la lista desde el enlace general); regalos y recordatorios automáticos quedan fuera de la beta; la beta sale en español manteniendo es/en operativos.
> No se fijan precios (D-5 abierta). Las cifras de límites son **valores iniciales propuestos**, configurables, no compromisos.

## 1. Tres alcances

| Alcance | Para qué | Fases (ids originales) | Condición de salida |
|---|---|---|---|
| **Beta gratuita** | Validar el bucle crear → publicar → compartir → confirmar con parejas reales | 4, 5, 6 (núcleo), 8 + 7a, 9a, 9b, 10a, **12a** | Criterios de §4 |
| **MVP comercial** | Cobrar | Beta + 7b (pagos, marca de agua) + 9c (regalos) + catálogo D-6 + marca D-3 | Primer pago real reconciliado |
| **Posterior** | Diferenciar y crecer | 10b, 11, 12b, add-ons | — |

## 2. Beta gratuita controlada

### 2.1 Qué incluye

| Área | Incluido | Ids |
|---|---|---|
| Crear | Wizard actual, catálogo, borrador local, verificación de email | F-011…F-015, F-020/21/27/28, F-050 |
| Editar | Hojas de edición con vista en vivo, secciones, colores y tipografía de la lista cerrada, fotos (si C-4) | F-040, F-043, F-044, F-045, F-052, F-053, F-061, F-062, F-064…F-069, F-073, F-076, F-079, F-080 |
| Guardar | Guardado automático en servidor, historial mínimo, vista previa compartible | F-051, F-091 |
| Publicar | Publicar/despublicar sin pago, URL pública, `noindex` | F-104 (sin pago), F-120…F-123, F-128, F-132 |
| Compartir | Copiar enlace, WhatsApp manual (`wa.me`), QR descargable | P1-8 |
| Invitados | Alta manual, CSV, duplicados, corrección, export | 9a, F-142 |
| RSVP | Formulario sin cuenta, acompañantes, alimentación cifrada, preguntas, aviso a la pareja | F-124*, F-127, F-143, BL-7 |
| Panel | Resumen, respuestas, estado por invitado, XLSX | F-140…F-142, F-151 |

\* F-124 (regalos) solo si se adelanta 9c (C-7).

### 2.2 Qué no incluye

Pagos y marca de agua · recordatorios automáticos · WhatsApp por API · links personales por invitado · galería de invitados · mesas · dominios propios · it/pt · eventos no boda.

### 2.3 Límites (valores iniciales, configurables sin desplegar)

| Límite | Valor propuesto | Motivo |
|---|---|---|
| Parejas en la beta | Cupo total (p. ej. 50–200) **a decidir (L-1)** | Coste de soporte y de correo |
| Invitaciones publicadas por pareja | 1 | Una boda por pareja |
| Invitados en lista | 500 | Bodas grandes de LatAm sin abrir abuso |
| RSVP por invitación | 1.000 | Tope anti-spam |
| Fotos por invitación | 12 (portada + galería), ≤ 10 MB cada una antes de procesar | Almacenamiento |
| Publicaciones nuevas por día (global) | Configurable | Control de crecimiento |
| Vigencia de publicación beta | Hasta la fecha de la boda + N días (spec F-104: 12 meses; ver §2.6) | Retención |

### 2.4 Control de abuso

- **Verificación de email obligatoria** antes de publicar (ya existe para crear la pareja).
- Rate limit **distribuido** (12a) en creación, publicación, RSVP e importación CSV.
- Honeypot y tope de RSVP (BL-7); `noindex` por defecto.
- Contenido: texto libre y fotos de la pareja son públicos → **mecanismo de denuncia** (enlace en el pie) y estado `SUSPENDED` (ya existe en el enum) con acción en un panel interno mínimo o script auditado (`AuditLog` existe).
- URLs: rechazar enlaces que no sean YouTube (P1-10) y validar `mapsUrl`; nada de HTML libre.
- Cuentas desechables: limitar por dominio/IP si aparecen patrones; no se bloquea por adelantado.

### 2.5 Interruptor de emergencia

| Interruptor | Efecto | Lo que **no** hace |
|---|---|---|
| `BETA_NEW_PUBLICATIONS` = off | Ninguna invitación nueva puede publicarse gratis; el botón muestra un mensaje claro (sin botones decorativos) | No despublica las existentes |
| `BETA_SIGNUPS` = off | No se aceptan nuevas verificaciones de pareja | No afecta a parejas existentes |
| `PUBLIC_RSVP` = off (por invitación o global) | El formulario se sustituye por un aviso | No borra respuestas |

Implementación propuesta: tabla de configuración en BD con caché corta (cambio sin desplegar) y valor por defecto seguro en variables de entorno. **Requiere migración** en la Fase 8 (no ahora). Cada cambio queda en `AuditLog`.

### 2.6 Invitaciones publicadas al cerrar la beta (decisión L-2 abierta)

Cada publicación guarda su origen (`beta`) desde el primer día (C-8). Opciones para elegir **antes** de abrir la beta y comunicarlo en los términos:

| Opción | Para la pareja | Riesgo |
|---|---|---|
| **A. Se mantiene gratis hasta su boda + periodo de gracia** (recomendada) | Sin sorpresas; los invitados nunca encuentran un enlace roto | Coste de alojamiento acotado |
| B. Se mantiene gratis N meses y después pasa a modo lectura salvo pago | Incentiva la conversión | Enlaces rotos para invitados si la boda es posterior |
| C. Requiere pago al cerrar la beta para seguir publicada | Máxima conversión | Mala experiencia y riesgo reputacional; desaconsejada |

En ningún caso se borran respuestas sin aviso; la retención sigue L-3.

### 2.7 Paso de beta a planes de pago

1. 7b introduce `Order`/`Payment` reales (tablas ya existen).
2. Las publicaciones `beta` siguen la opción de §2.6; las nuevas exigen pago.
3. Si se ofrece ventaja a las parejas de la beta, se modela como **cupón o crédito** registrado, no como precio tachado (D-5, prácticas comerciales).
4. Correo informativo con antelación (requiere M-3).
5. Prueba: e2e de invitación `beta` que sobrevive al cambio y de invitación nueva que exige pago.

## 3. Gestión de invitados (Decisión C) — reparto

| Pieza | Fase | Motivo |
|---|---|---|
| Modelo `Guest` (nombre, nombre normalizado, email/teléfono opcionales, grupo, nº de plazas, notas, estado) | 9a | Base para todo lo demás |
| Alta, edición y borrado manual | 9a | Mínimo útil |
| Importación CSV: previsualización, mapeo de columnas, codificación (UTF-8/Windows-1252), separador `,`/`;`, validación por fila, corrección en pantalla, confirmación transaccional | 9a | La importación no guarda nada hasta confirmar |
| Detección de duplicados (nombre normalizado + email/teléfono) con fusión o descarte | 9a | Calidad de la lista |
| Export CSV/XLSX con neutralización de fórmulas (`=`, `+`, `-`, `@`) | 9a/10a | Seguridad |
| Vinculación respuesta ↔ invitado y estado "respondió/no respondió" | 9b | Requiere el RSVP |
| Confirmaciones al invitado (email con .ics si dejó email) | 9b | Requiere correo real |
| Links personales por invitado, idioma por invitado | 10b / 11 | Post-MVP |

**Protección de datos**: la pareja aporta datos de terceros → la plataforma actúa como encargada (BL-14); hace falta cláusula en términos/DPA (L-4), minimización (email/teléfono opcionales), borrado individual y total, retención ligada a la invitación (L-3), cifrado del campo de alimentación, sin uso de los datos para marketing.

## 4. Criterios para abrir y cerrar la beta

**Abrir** (todos): 12a completa · L-1, L-2 y política publicadas · D-3 (al menos M-1…M-4, o dominio provisional aceptado para beta cerrada) · e2e verdes del bucle completo en CI · revisión de seguridad externa sin hallazgos altos abiertos · copia de seguridad restaurada en prueba.

**Señales a medir** (sin analítica de terceros sin consentimiento): % de parejas que publican, % que comparten, respuestas por invitación, uso de CSV, incidencias de soporte, tiempo hasta publicar.

**Pasar a MVP comercial**: D-4, D-5, D-6 cerrados; 7b con AT-14/AT-15 en verde; fin de beta comunicado.

## 5. Recordatorios (Decisión D) — plan posterior

| Tipo | Qué es | Requisitos | Fase |
|---|---|---|---|
| Manual | Panel lista quién no respondió; botón "copiar mensaje" y `wa.me` con texto prellenado por invitado (lo envía la pareja desde su teléfono) | Teléfono opcional en `Guest` | P2, 10b (adelantable a la beta si es barato) |
| Email automático | Correo desde la plataforma a invitados sin respuesta, programado por la pareja | Consentimiento/base jurídica (L-5), baja en un clic, cola de trabajos, límites de envío, M-3 | P3, 10b |
| Integraciones futuras | WhatsApp Business API, SMS | Análisis de coste por conversación, plantillas aprobadas, opt-in explícito, cumplimiento (L-6) | Sin fecha; **no se implementa sin ese análisis** |
