# Roadmap revisado — PROPUESTA (pendiente de autorización)

> Fecha: 19/10/2026 · Base: commit `cca3d3a` (árbol limpio, sin remoto).
> **Estado: aprobado como base de planificación el 19/10/2026, con condiciones** (ver `ARQUITECTURA_Y_PLAN.md` §6 bis). Cambios respecto a esta propuesta: 9a modela invitados, grupos y hogares; 9b incluye enlace general y enlaces personales; publicaciones de la beta hasta la boda + 90 días. El texto siguiente se conserva como se propuso.
> Leyenda: **[R]** requisito existente (spec o plan maestro) · **[D]** directriz del propietario (Decisiones A–F del encargo) · **[P]** propuesta de este documento, pendiente de autorización.
> Se conservan los números de fase originales (1–12). Cuando una fase se divide, se usan sufijos (`7a`, `12a`…) para mantener la trazabilidad; **no se renumera**.

## 1. Estado real verificado (no solo documentado)

| Área | Implementado y probado | Solo documentado / esquema |
|---|---|---|
| Fase 1 | Monorepo, motor `InvitationDoc`, Auth.js magic link, panel con aislamiento (AT-23), Playwright | — |
| Fase 2 | Wizard, borrador local, `POST/GET/PUT /invitations`, `editKey`, 409, verificación de email (INC-9) | Consentimiento definitivo (sin política, F-165) |
| Fase 3 | Catálogo v2 (4×2 provisional), renderizador, propuesta, galería, filtros, vista completa, fuentes locales, `GET /templates` | Catálogo comercial (D-6) |
| UX P1-1…P1-4 | Propuesta, diálogo, tarjetas y filtros (e2e que fallan con el código previo) | — |
| Datos | Modelos `Rsvp`, `RsvpCompanion`, `GiftNotice`, `Order`, `Payment`, `Asset`, `PriceList` | **Sin código que los use** |
| Ausente | — | Editor, invitación pública, publicación, RSVP, lista de invitados (**sin modelo**), pago, subida de archivos, retención, correo de producción |

Última verificación ejecutada (antes del commit `cca3d3a`): lint/tipos 4/4, 200 unitarias, 37 integración, 62 e2e, axe 0, Lighthouse 97–100. **No se han vuelto a ejecutar para este documento** (no ha cambiado código).

## 2. Roadmap original frente al propuesto

### 2.1 Original (`ARQUITECTURA_Y_PLAN.md` §6)

1 ✅ → 2 ✅ → 3 ✅ → 4 Editor → 5 Secciones → 6 Guardado/historial/vista previa → 7 Publicación **y** pagos → 8 Invitación pública → 9 RSVP y regalos → 10 Panel y avanzadas → 11 i18n → 12 Pruebas/optimización/despliegue.

### 2.2 Propuesto [P]

| Orden | Fase (id original) | Contenido | Hito |
|---|---|---|---|
| 1 | **4** Editor | Editor de contenido con vista en vivo | — |
| 2 | **5** Secciones | Activar/ordenar secciones y formularios por sección | — |
| 3 | **6** (núcleo) | Guardado en servidor automático, historial mínimo, vista previa compartible | — |
| 4 | **8** Invitación pública + **publicación sin pago** (`7a`) | Página `/i/[slug]`, publicar/despublicar, compartir (enlace, WhatsApp manual, QR) | Bucle "crear → publicar → compartir" |
| 5 | **9a** Invitados | Modelo de invitados, alta manual, importación CSV, duplicados | [D] Decisión C |
| 6 | **9b** RSVP | Formulario público sin cuenta, vinculación con invitados, notificación por email | Bucle completo |
| 7 | **10a** Panel de respuestas | Lista y filtros, export XLSX (F-142), gestión de confirmaciones | **MVP funcional** |
| 8 | **12a** Puerta de producción | Política y retención, correo real, rate limit distribuido, almacenamiento, revisión externa, CI | Requisito para beta |
| 9 | **Beta gratuita** [D] Decisión B | Parejas reales con límites y control de abuso | Validación |
| 10 | **7b** Pagos | Checkout, paywall de publicación, migración de beta a planes | **MVP comercial** |
| 11 | **9c** Regalos | Aviso de regalo (F-124/F-125), datos bancarios con copiar (F-123) | Puede adelantarse a 9b si la beta lo pide |
| 12 | **10b** Avanzadas | Links por invitado (F-129/F-147), recordatorios (Decisión D), galería de invitados, playlist, visitas | Post-MVP |
| 13 | **11** i18n | it, pt-BR, idioma por invitado | Post-MVP |
| 14 | **12b** Optimización y despliegue final | Presupuestos en CI, pruebas de carga, runbooks | Continuo |

En paralelo desde ya (no bloquean el código): **D-6 catálogo** (ver `PLAN_MEJORA_CATALOGO.md`) y **D-3 marca**.

### 2.3 Razones de cada cambio

| Cambio | Razón | Riesgo del cambio | Mitigación |
|---|---|---|---|
| Fase 7 se divide en **7a publicación** y **7b pagos** | El pago no puede validarse sin algo que compartir; la publicación es técnicamente independiente del cobro | Publicar sin cobrar crea invitaciones "gratuitas" a gestionar al cerrar la beta | Marca de origen en la publicación (`beta`) desde el primer día (ver `PLAN_BETA_Y_MVP.md`) |
| **8 y 9 antes de 7b** [D] Decisión A | Completa el bucle que define el producto; permite beta con parejas reales | Sin ingresos durante la beta | Beta limitada en número y tiempo |
| **9 se divide** en 9a invitados, 9b RSVP, 9c regalos | La lista de invitados [D] Decisión C requiere un modelo nuevo; el RSVP debe poder vincularse a ella | Más migraciones | Migraciones aditivas, sin tocar datos existentes |
| **10 se divide** en 10a (panel de respuestas, MVP) y 10b (avanzadas) | Sin panel de respuestas el RSVP no aporta valor a la pareja | — | — |
| **12 se divide**; 12a pasa antes de la beta | P0 de producción (privacidad, correo, abuso) son obligatorios con usuarios reales | Retrasa la beta | Se prepara en paralelo a 9–10 |
| Recordatorios a 10b [D] Decisión D | No imprescindibles para el MVP; los automáticos requieren análisis legal | — | Recordatorio manual (copiar mensaje / `wa.me` por invitado) como P2 barato |
| 6 se reduce a su núcleo | La marca de agua y la vista previa "antes de pagar" (F-090) solo tienen sentido con 7b | — | Marca de agua se activa con 7b |

## 3. Detalle por fase pendiente

Formato: objetivo · funcionalidades · dependencias · riesgos · pruebas · criterios de aceptación · destino (**Beta**, **MVP comercial**, **Posterior**).

### Fase 4 · Editor — orden 1 · Beta
- **Objetivo**: que la pareja edite todo el contenido de su invitación viendo el resultado en vivo.
- **Funcionalidades**: F-040 vista en vivo, F-045 hojas de edición, F-043 deshacer/rehacer, F-061 tipografía, F-062 colores, F-053 móvil, F-064 portada (sin vídeo). F-041/F-042 edición en el sitio: **P2** (ver `PLAN_SIGUIENTE_FASE.md`, decisión pendiente). F-063 animación de entrada: Fase 8.
- **Dependencias**: renderizador (hecho), `PUT /invitations` (hecho). Fotos: **D-10 almacenamiento** (desarrollo con adaptador local; producción en 12a).
- **Riesgos**: T-1 edición en iframe; T-3 deshacer coherente con "Cancelar/Aplicar"; rendimiento de la vista en vivo (RF-04 < 300 ms).
- **Pruebas**: unitarias del estado del editor e historial; e2e AT-05, AT-06/07 (adaptadas si se pospone la edición en el sitio), AT-09; axe; medida de RF-04.
- **Aceptación**: ver `PLAN_SIGUIENTE_FASE.md` §5.

### Fase 5 · Secciones — orden 2 · Beta
- **Objetivo**: activar, ordenar y rellenar las secciones del MVP.
- **Funcionalidades**: F-044 lista de secciones, F-052 aviso de sección apagada, F-065–F-069, F-073, F-076, F-079, F-080 (formulario de RSVP configurable: canal, campos, ≤ 6 preguntas).
- **Dependencias**: Fase 4; reglas de secciones ya probadas en el motor (BL-1.2, BL-1.3).
- **Riesgos**: volumen de formularios; consistencia de validaciones con el esquema.
- **Pruebas**: AT-08, AT-19 (límite de 6 preguntas), regresión AT-05.
- **Aceptación**: cada sección MVP editable con validación del esquema; orden y activación reflejados en vivo; portada fija.

### Fase 6 (núcleo) · Guardado e historial — orden 3 · Beta
- **Objetivo**: no perder trabajo y poder enseñarlo.
- **Funcionalidades**: guardado automático en servidor con 409 resuelto en la UI (T-4), `InvitationVersion` con restauración básica, F-091 compartir vista previa (enlace privado de solo lectura). F-090 marca de agua → 7b.
- **Dependencias**: Fases 4–5.
- **Riesgos**: conflictos entre dispositivos; enlaces de vista previa que filtren el `editKey`.
- **Pruebas**: AT-11 (servidor), AT-12 (parte sin marca de agua), AT-13; conflicto 409 en e2e.
- **Aceptación**: cerrar el navegador nunca pierde más de N segundos de cambios; la vista previa compartida no permite editar ni revela claves.

### Fase 8 + 7a · Invitación pública y publicación sin pago — orden 4 · Beta
- **Objetivo**: una URL pública que los invitados abren desde el móvil.
- **Funcionalidades**: `/i/[slug]` SSR con el mismo renderizador (F-122), F-120 apertura (versión accesible), F-121 música con gesto, F-123 copiar datos bancarios, F-128 .ics (motor hecho), F-132 pie de crédito; **publicar/despublicar** (F-104 sin pago), compartir por enlace, **WhatsApp manual** (`wa.me`, sin API) y **QR local**.
- **Dependencias**: Fases 4–6; decisión de beta (B) para el derecho a publicar sin pago.
- **Riesgos**: invitaciones públicas indexadas (noindex por defecto, OPEN_QUESTIONS 13); picos de tráfico (RNF-04); `editKey` en HTML o `Referer`.
- **Pruebas**: AT-12 (404 antes de publicar), AT-17, AT-20, AT-29 (expiración), Lighthouse en la página pública (RNF-01), axe, prueba de que no aparece ningún secreto en el HTML.
- **Aceptación**: preview = pública byte a byte en contenido; LCP móvil < 2,5 s; publicación revocable.

### Fase 9a · Invitados — orden 5 · Beta [D] Decisión C
- **Objetivo**: que la pareja tenga su lista de invitados en la plataforma.
- **Funcionalidades** (nuevas respecto a la spec original, salvo F-142/F-147): alta manual; importación CSV con previsualización; validación; detección de duplicados; corrección de errores antes de confirmar; hogares/grupos (opcional); export.
- **Dependencias**: **migración nueva** (modelo de invitado y, si se aprueba, de hogar); política de privacidad (datos de terceros: la pareja es responsable, la plataforma encargada — BL-14).
- **Riesgos**: datos personales de terceros; CSV mal formados (codificación, separadores `;`/`,`, Excel); inyección de fórmulas al exportar (CSV injection).
- **Pruebas**: unitarias del parser y deduplicación; integración de la importación transaccional; e2e de importación con errores corregidos; export sin inyección de fórmulas.
- **Aceptación**: un CSV de 500 filas se previsualiza, se corrigen errores y se importa sin duplicados; nada se guarda hasta confirmar; se puede borrar un invitado y sus datos.

### Fase 9b · RSVP — orden 6 · Beta
- **Objetivo**: confirmar asistencia sin cuenta, desde el móvil, en menos de 60 s.
- **Funcionalidades**: F-127 formulario (acompañantes, niños, alimentación, preguntas), BL-7 deduplicación, honeypot, rate limit, notificación por email a la pareja (F-143), email al invitado con .ics, canal WhatsApp (`wa.me`, BL-7) sin API; vinculación con la lista de invitados (9a).
- **Dependencias**: 8, 9a; **cifrado de `dietaryEnc`** (dato de salud, RNF-06); correo de producción para la beta (12a).
- **Riesgos**: spam; datos de salud; deduplicación ambigua por nombre (H-2).
- **Pruebas**: AT-18, AT-19, AT-21 (si 9c), carga con k6 sobre el endpoint (RNF-04).
- **Aceptación**: reenvío actualiza y no duplica; alergias cifradas en reposo; honeypot rechaza en silencio.

### Fase 10a · Panel de respuestas — orden 7 · Beta
- **Funcionalidades**: F-141 resumen (hecho en parte), F-142 lista con filtros y export XLSX, estado por invitado (respondido/no), F-145 regalos avisados (si 9c), F-151 editar desde el panel.
- **Aceptación**: AT-23 completo (incluido XLSX).

### Fase 12a · Puerta de producción — orden 8 · **Obligatoria antes de la beta**
- P0 de `AUDITORIA_COMPETITIVA_FASE3.md`: política y retención con purga automática, correo real (D-10), rate limit distribuido y proxy de confianza (INC-3, INC-8), almacenamiento de archivos (D-10), revisión de seguridad **externa**, remoto y CI con integración/e2e/axe/presupuestos (D-11, INC-16), observabilidad (Sentry, RNF-09), copias de seguridad.

### Fase 7b · Pagos — orden 10 · MVP comercial
- F-100 contacto y consentimientos de compra, F-101 pantalla de pago, F-103 Stripe, webhook idempotente (ya hay tabla), F-090 marca de agua previa al pago; **paso de beta a planes** (ver `PLAN_BETA_Y_MVP.md`). Depende de D-4 y D-5. Pruebas AT-14, AT-15.

### Fase 9c · Regalos — orden 11 · MVP comercial (adelantable)
- F-124 aviso de regalo, F-125 "el más elegido" (regla hecha), F-123. AT-21.

### Fase 10b · Avanzadas — orden 12 · Posterior
- F-129/F-147 links por invitado, F-146 galería de invitados, F-149 visitas, F-150 playlist, recordatorios (Decisión D), F-144 mesas (add-on).

### Fase 11 · i18n — orden 13 · Posterior
- it, pt-BR; idioma por invitado (P2 de la investigación).

### Fase 12b · Optimización y despliegue final — continuo
- k6, Lighthouse CI, runbooks, RNF-03 disponibilidad.

## 4. Priorización consolidada

| # | Prio | Mejora | Impacto | Esfuerzo | Dependencias | Fase |
|---|---|---|---|---|---|---|
| 1 | P0 | Política de privacidad y retención con purga | Legalidad de la beta | Medio | D-3, legal | 12a |
| 2 | P0 | Correo de producción | Sin él no hay acceso ni RSVP | Bajo | D-10 | 12a |
| 3 | P0 | Rate limit distribuido / proxy de confianza | Abuso | Medio | D-10 | 12a |
| 4 | P0 | Cifrado de alergias | Dato de salud | Bajo | 9b | 9b |
| 5 | P0 | Revisión de seguridad externa | Independencia de la auditoría | Medio (externo) | — | 12a |
| 6 | P1 | Editor con vista en vivo | Núcleo | Alto | — | 4 |
| 7 | P1 | Secciones y formularios | Núcleo | Medio | 4 | 5 |
| 8 | P1 | Guardado automático en servidor | Pérdida de trabajo | Medio | 4 | 6 |
| 9 | P1 | Invitación pública + publicar | Núcleo | Alto | 4–6 | 8/7a |
| 10 | P1 | Compartir: enlace, WhatsApp manual, QR | Canal principal | Bajo | 8 | 8 |
| 11 | P1 | Lista de invitados + CSV | [D] C | Medio | migración, legal | 9a |
| 12 | P1 | RSVP sin cuenta | Núcleo | Alto | 8, 9a | 9b |
| 13 | P1 | Panel de respuestas + XLSX | Valor para la pareja | Medio | 9b | 10a |
| 14 | P1 | Catálogo comercial | Conversión | Alto (diseño) | D-6 | paralelo |
| 15 | P1 | Pagos | Ingresos | Alto | D-4, D-5 | 7b |
| 16 | P2 | Edición en el sitio (F-041/F-042) | Rapidez de edición | Alto | 4 | 4+ |
| 17 | P2 | Apertura animada accesible | Efecto "wow" | Medio | 8 | 8 |
| 18 | P2 | Fotos de portada y galería | Estética | Medio | D-10 | 4/5 |
| 19 | P2 | Recordatorio manual por invitado | Respuesta | Bajo | 9a | 10b |
| 20 | P2 | Regalos | Spec MVP | Medio | 8 | 9c |
| 21 | P3 | Recordatorios automáticos por email | Respuesta | Medio | consentimiento | 10b |
| 22 | P3 | WhatsApp automatizado (API) | — | Alto + coste | análisis legal/coste | Sin fecha |
| 23 | P3 | Mesas, galería de invitados, dominios, partners, IA | Expansión | Alto | MVP validado | Posterior |

## 5. Riesgos del roadmap revisado

| Riesgo | Nivel | Mitigación |
|---|---|---|
| Beta con catálogo provisional ⇒ feedback sesgado por la estética | Alto | Avanzar D-6 en paralelo; si no hay arte a tiempo, beta explícitamente "de funcionalidad" |
| Publicaciones gratuitas difíciles de convertir a pago | Medio | Reglas de fin de beta definidas antes de abrirla |
| Datos de invitados (terceros) sin base contractual | Alto | DPA y política antes de 9a en producción |
| Crecer el alcance (invitados) retrasa la beta | Medio | 9a con mínimo viable: manual + CSV + duplicados |
| Sin CI ni remoto | Medio | D-11 antes de 12a |
