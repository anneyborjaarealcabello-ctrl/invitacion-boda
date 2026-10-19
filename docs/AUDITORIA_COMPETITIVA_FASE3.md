# Auditoría estratégica y técnica — investigación competitiva vs. Fase 3

> Fecha: 19/10/2026 · Código auditado: commit `3693491` (árbol limpio) · Investigación: paquete `investigacion_bodas_para_claude/` (extractos reconstruidos de un informe que evaluó el **estado reportado** de `99232bf`, sin acceso al código).
> Documento independiente: **no modifica** `docs/ARQUITECTURA_Y_PLAN.md` ni el roadmap.
> Limitación de independencia: la auditoría la hace el mismo agente que escribió el código. Se ha compensado con verificaciones reproducibles (código, pruebas, capturas), pero **no sustituye una revisión externa**.

## 0. Calidad de la fuente

| Documento | Estado |
|---|---|
| `01_INVESTIGACION_COMPETIDORES.md` | Completo: mercado, matriz puntuada, pricing, reseñas, auditoría de nuestro SaaS |
| `02_MATRIZ_COMPETITIVA.md` | **Solo contiene la sección de pricing**; la matriz está en el 01 |
| `03_AUDITORIA_NUESTRO_SAAS.md` | Completo (basado en estado reportado, no en código) |
| `04_OPORTUNIDADES_Y_MEJORAS.md` | Completo: priorización P0–P3 y roadmap |
| `05_ROADMAP_PROPUESTO.md` | **Vacío**; el roadmap está dentro del 04 |
| `06_RESUMEN_EJECUTIVO.md` | Completo |
| `INFORME_COMPLETO_RECUPERADO.md` | Mismas secciones que los extractos; sin las imágenes citadas |

Los datos de competidores (precios, nº de plantillas, reseñas) **no se han reverificado** en esta auditoría: se citan tal como los da la investigación.

## 1. Diagnóstico actualizado (verificado en código, `3693491`)

**Lo que existe y funciona** (con pruebas en verde: 200 unitarias, 37 integración, 46 e2e; Lighthouse 97–100; axe 0 infracciones):

- Creación sin cuenta: nombres → fecha validada → estilo preferido → propuesta → galería → guardar.
- Catálogo v2 + renderizador real compartido (tarjeta y vista completa), cambio de diseño sin perder contenido.
- Galería con filtros de estilo y color, cambio de nombres en vivo, vista completa con paletas.
- Borrador local versionado (v1→v2), servidor con `editKey`, 409 por versión, verificación de email (INC-9), magic link, panel con aislamiento.
- es/en, fuentes auto-alojadas, 0 peticiones a terceros.

**Lo que NO existe** (comprobado: solo hay campos de esquema o variables de entorno, ninguna funcionalidad):

| Capacidad del núcleo competitivo | Evidencia |
|---|---|
| Invitación pública (`/i/[slug]`) | No hay ruta; el renderizador solo se usa en el wizard |
| Editor de contenido (textos, secciones, fotos) | No hay editor; solo nombres y fecha son editables |
| Publicación | Ningún flujo cambia `status` a `PUBLISHED` |
| RSVP para invitados | `rsvp` solo en esquema/plantilla; sin endpoint ni formulario |
| Lista de invitados / import-export | Inexistente |
| Recordatorios | Inexistente |
| WhatsApp / QR | Solo un enum `channel`; sin enlace `wa.me` ni QR |
| Pago | Solo `STRIPE_SECRET_KEY` opcional en `env.ts` |
| Cifrado de alergias | Columna `dietaryEnc` + `DATA_ENCRYPTION_KEY`; sin código de cifrado (RSVP no existe) |
| Retención / purga | Solo documentada; ningún job borra borradores, tokens caducados ni logs |

**Conclusión**: hoy una pareja puede **elegir y guardar** un diseño, pero **no puede editar el contenido, publicar ni recibir confirmaciones**. Ningún invitado puede usar el producto todavía.

## 2. Conclusiones de la investigación superadas por la Fase 3

| Conclusión de la investigación (sobre `99232bf`) | Estado en `3693491` |
|---|---|
| "Auditoría independiente del commit" (P0) | **Parcialmente superada**: código auditado tres veces con pruebas reproducibles (Fases 1–2, cierre INC-9/A-5/A-7, Fase 3). Sigue faltando una revisión **externa** |
| "WCAG como quality gate" (P0) | **Mayormente superada en lo automatizable**: axe WCAG 2.1 A/AA 0 infracciones en 16 auditorías del flujo; Lighthouse accesibilidad 100. **Pendiente**: WCAG 2.2 manual (lector de pantalla, zoom 400 %/reflow) y ejecución en CI |
| "Performance budgets" (P1) | **Superada en definición y medición**: presupuesto fijado y cumplido (LCP móvil 2,27 s, TTI 2,31 s, 0 terceros). **Pendiente**: en CI y sobre la invitación pública (aún no existe) |
| "Render público responsive con preview fiel" | **Base superada**: un único renderizador (tarjeta = vista completa = futuro editor/pública), con contenedor fluido. **Pendiente**: la página pública |
| "Catálogo provisional no debe convertirse en comercial por inercia" | **Sigue vigente**: el sistema existe, el contenido sigue siendo provisional (ver §4) |
| Puntuación 2,65 de nuestro SaaS | **Sobrestimada para el producto real**: con los pesos de la propia investigación, RSVP/invitados (25 %) y publicación (15 %) puntúan como ausentes. Estimación propia orientativa: **≈ 2,0–2,3** (no es una medición; ver §3) |
| Privacidad (política real + retención) como P0 de producción | **Sigue vigente**: A-1 lo contiene (producción no arranca sin política), pero no hay política ni purga |
| Rate limit de producción (INC-8/D-10) | **Sigue vigente** (en memoria, IP de cabeceras) |

## 3. Matriz competitiva revisada (estado real tras la Fase 3)

Escala de la investigación (1 ausente … 5 referente). Valores de competidores: los de la investigación. Nuestra columna: estimación propia sobre código real.

| Capacidad (peso) | Referentes según la investigación | Nosotros `99232bf` (reportado) | Nosotros `3693491` (verificado) |
|---|---|---|---|
| Diseño / plantillas (20 %) | Zola 600+, Minted, Riley & Grey | Provisional, sin render | **2,5**: renderizador sólido y accesible, 8 variantes tipográficas provisionales; sin fotos, ilustración ni animación |
| RSVP / invitados (25 %) | Joy, Zola, Greenvelope, WataBoda | Ausente | **1**: ausente |
| Editor / usabilidad (15 %) | Canva, Zola | Wizard | **2**: wizard + galería excelentes en accesibilidad; sin editor de contenido |
| Móvil + i18n (15 %) | Joy, Say I do | es/en | **3,5**: móvil-first, es/en con paridad probada; sin idioma por invitado |
| Publicación / integraciones (15 %) | Greenvelope, Zola | Ausente | **1**: sin publicación, WhatsApp, QR ni email de producción |
| Privacidad / transparencia (10 %) | Variable | Buena base | **3,5**: seguridad fuerte; sin política ni retención operativa |
| **Total ponderado** | Competidores 3,85–4,48 | 2,65 | **≈ 2,0–2,3** |

**Ya tenemos** (ventaja real, verificada): creación sin cuenta, personalización desde el primer segundo, cambio de diseño sin pérdida, accesibilidad y rendimiento por encima de lo habitual, cero terceros (privacidad), seguridad de borradores y acceso.
**Nos falta**: todo el bucle editar → publicar → compartir → confirmar → gestionar.

## 4. Evaluación visual (capturas de `3693491`, escritorio y móvil)

Evidencia: capturas de propuesta, galería y vista completa (guardadas fuera de Git en `apps/web/.lighthouse/`).

- **Calidad estética**: limpia, coherente y legible, pero **genérica**: composiciones solo tipográficas, sin fotografía, ilustración, textura ni animación de apertura. Frente a Minted / Riley & Grey (referencia estética según la investigación) **no es vendible tal cual**. Confirma D-6 como el mayor bloqueo comercial.
- **Variedad**: 4 composiciones; "Litoral" (texto alineado a la izquierda) es la más débil visualmente.
- **Defectos de UX observados** (detalle en §5): CTA de la propuesta fuera de pantalla en móvil; botón "Elegir este diseño" fuera de la vista en el diálogo en pantallas de 720 px; tarjetas que no ocupan su columna en escritorio; filtros que ocupan ~40 % de la primera pantalla en móvil.

## 5. Lista priorizada

Tipos: **[D]** defecto técnico/UX · **[M]** mejora de producto · **[C]** decisión comercial.

### P0 — Bloqueantes (para producción, no para continuar el desarrollo)

| # | Tipo | Problema | Evidencia en código | Referencia investigación | Impacto para los novios | Complejidad | Dependencias | Fase | Criterio de aceptación |
|---|---|---|---|---|---|---|---|---|---|
| P0-1 | [C]+[M] | Sin política de privacidad ni retención operativa | `env.ts` exige `PRIVACY_POLICY_URL` en prod; no hay jobs de purga | 03 "Privacidad es el principal P0" | No se puede operar legalmente con datos reales | Media | D-3, asesoría legal | Antes de beta con usuarios reales | Política publicada; matriz de retención por dato; purga automática de borradores, tokens caducados y logs probada |
| P0-2 | [D] | Rate limit en memoria y basado en cabeceras | `security/rate-limit.ts`, `http/context.ts` (INC-3, INC-8) | 04 "Rate limit distribuido/trusted proxy" | Abuso (spam de correos) en producción | Media | D-10 | Antes de producción | Dos instancias comparten contadores; cabecera falsa no evade el límite |
| P0-3 | [C] | Sin proveedor de correo de producción | `mailer.ts` falla explícitamente en prod (INC-4) | 03 "email de producción" | Sin correo no hay verificación ni acceso | Baja | D-10 | Antes de beta | Envío real con SPF/DKIM; pruebas de entrega |

**Ningún P0 bloquea el inicio de la Fase 4**: todos son de puesta en producción.

### P1 — Necesario para un MVP competitivo

| # | Tipo | Problema | Evidencia | Referencia | Impacto | Complejidad | Dependencias | Fase | Criterio de aceptación |
|---|---|---|---|---|---|---|---|---|---|
| P1-1 | [D] | En móvil, "Me gusta este diseño" queda bajo el marco de 70 dvh: la acción principal no se ve sin desplazarse | `design.tsx` (RevealStep) + `phone-frame.tsx`; captura móvil | 01 fricción mínima | Abandono en el paso clave | Baja | — | Corrección antes de Fase 4 | Acción principal visible sin scroll en 375×667; e2e |
| P1-2 | [D] | En el diálogo de vista completa, "Elegir este diseño" queda fuera de la vista en pantallas de 720 px de alto | `design.tsx` (FullViewDialog); captura escritorio | — | No ven cómo elegir | Baja | — | Antes de Fase 4 | Botón visible sin scroll a 1280×720 y 375×667 |
| P1-3 | [D] | Tarjetas de galería más estrechas que su columna en escritorio | `TemplateCard` sin ancho completo; captura | — | Aspecto descuidado | Muy baja | — | Antes de Fase 4 | Tarjetas ocupan la columna; snapshot visual |
| P1-4 | [M] | Filtros ocupan ~40 % de la primera pantalla en móvil | captura móvil | — | Diseños "bajo el pliegue" | Baja | — | Antes de Fase 4 o en Fase 4 | Chips en una fila desplazable; ≥ 1 fila de tarjetas visible en 375×667 |
| P1-5 | [M] | Sin editor de contenido | No existe | 04 "Editor estructurado + live preview" | No pueden poner lugar, hora, textos | Alta | Renderizador (hecho) | **Fase 4 (sin cambios)** | Editar secciones MVP con vista en vivo; deshacer; cambio de diseño conserva todo |
| P1-6 | [M] | Sin invitación pública ni publicación | No existe | 04 "Publicación real" | No pueden compartir nada | Alta | Editor | **Adelantar Fase 8 (página pública) antes de Fase 7 (pago)** | URL estable; mismo renderizador; `editKey` nunca en HTML/referer |
| P1-7 | [M] | Sin RSVP | No existe | 04 "RSVP móvil sin cuenta" | El motivo de compra principal | Alta | Página pública | **Adelantar Fase 9 (RSVP) antes de Fase 7** | RSVP sin cuenta < 60 s; idempotente; alergias cifradas |
| P1-8 | [M] | Compartir por WhatsApp y QR | Solo enum | 04 "WhatsApp + QR" | Canal principal en España/LatAm | Baja | Publicación | Con la publicación | Enlace `wa.me` sin secretos; QR local reproducible |
| P1-9 | [C]+[M] | Catálogo comercial | 4×2 provisional (capturas) | 04 "Catálogo comercial" | Decisión de compra estética | Alta (diseño) | **D-6: diseñador/arte** | En paralelo, desde ya | 8–12 familias o 4 excepcionales; AA; aprobadas con usuarios |
| P1-10 | [D] latente | `music.youtubeUrl` acepta cualquier URL https | `schema.ts:111` | 04 D-7 | Riesgo al implementar el reproductor | Baja | Reproductor | Al implementar música | Solo dominios YouTube; prueba de rechazo |
| P1-11 | [M] | Lista de invitados (export) y vista de respuestas | Panel solo con totales | 01 Zola/Bodas.net/WataBoda | Organización real | Media | RSVP | Fase 10 (sin cambios) | Export XLSX (ya en spec F-142) |

### P2 — Diferenciación

| # | Tipo | Mejora | Referencia | Fase propuesta | Nota |
|---|---|---|---|---|---|
| P2-1 | [M] | Sobre/apertura animada accesible (ya en spec F-120) | 04 | Fase 8 | Con `prefers-reduced-motion` y "saltar" |
| P2-2 | [M] | Recordatorios a quien no ha respondido | 01 Greenvelope | Tras RSVP | Nuevo respecto a la spec original → **decisión de alcance** |
| P2-3 | [M] | Importación de invitados (CSV/XLSX) y hogares | 01 Zola/Bodas.net | Tras RSVP | Nuevo respecto a la spec → **decisión de alcance** |
| P2-4 | [M] | Idioma por invitado / it, pt-BR | 04 Say I do | Fase 11 | Modelo preparado; contenido después |
| P2-5 | [M] | Métricas de apertura/RSVP sin PII innecesaria | 04 | Fase 10 | Base jurídica a revisar |
| P2-6 | [D] | Axe + Lighthouse + int/e2e en CI | INC-16 | Al crear remoto (D-11) | Hoy son scripts manuales |
| P2-7 | [M] | Fotos en la portada (subida) | spec F-064 | Fase 4/5 | Gran salto estético con coste bajo de diseño |

### P3 — Futuro (no antes de validar el núcleo)

Multi-evento y visibilidad por grupo, galería de invitados con QR, dominio propio, mesas/transporte/hoteles, app nativa, registry/fondos, IA, partners. Coincide con la investigación y con el "post-MVP" del plan.

## 6. Qué requiere validación con usuarios reales

1. **Estética del catálogo** (5–8 parejas del público objetivo): ¿pagarían por estos diseños? Hipótesis actual: no, sin arte propio.
2. **Precio** (D-5): disposición a pagar entre el rango observado (≈ 59 € – 169 €, según la investigación).
3. **RSVP con invitados mayores**: completar sin ayuda en < 60 s desde WhatsApp.
4. **Necesidad de lista de invitados e importación** frente a "un enlace por WhatsApp" (cultura de compartir en España/LatAm).
5. **Reveal frente a galería directa**: ¿la propuesta única acelera o retrasa la elección?

## 7. Riesgos

| Riesgo | Tipo | Nivel | Mitigación |
|---|---|---|---|
| Lanzar con catálogo provisional | Comercial | **Alto** | D-6 en paralelo desde ya; no vender sin arte aprobado |
| Construir pago (Fase 7) antes de que exista algo que compartir | Producto | Alto | Reordenar: página pública + RSVP antes de pago |
| Crecer el alcance (guest list, recordatorios) sin validar | Producto | Medio | Validar con usuarios antes de comprometerlo |
| Editor in-place en iframe (T-1) inaccesible o frágil en móvil | Técnico | Medio | Hojas de edición (formularios, F-045) como vía principal accesible; in-place como mejora |
| Sin revisión externa del código | Técnico | Medio | Revisión externa antes de producción |
| Concentración del mercado "todo en uno" (fusión anunciada según la investigación) | Comercial | Medio | Posicionamiento enfocado (invitación + RSVP, España/LatAm, privacidad) |

## 8. Roadmap recomendado (propuesta; el roadmap original no se modifica)

1. **Corrección puntual P1-1…P1-4** (UX de propuesta, diálogo, tarjetas y filtros en móvil) — pequeña, antes de la Fase 4.
2. **Fase 4 · Editor** — mantener, con el editor por hojas/formularios como vía principal accesible y vista en vivo con el renderizador existente; incluir subida de foto de portada (P2-7) si D-10 (almacenamiento) se decide.
3. **Fase 5 · Secciones** — mantener (puede fusionarse con la 4: la lógica ya existe en el motor).
4. **Adelantar Fase 8 (página pública) y Fase 9 (RSVP) antes de la Fase 7 (pago)**, con WhatsApp/QR, para tener el bucle completo y **probarlo con parejas reales en una beta** (requiere decisión comercial: ¿publicación gratuita en beta?).
5. **Fase 7 · Pago** — cuando D-4/D-5 estén decididas.
6. **Puerta de producción**: P0-1…P0-3 + revisión externa + CI.
7. **En paralelo desde ya**: D-6 (diseñador/arte) y D-3 (marca).

## 8 bis. Estado de las correcciones P1-1…P1-4 (autorizadas, aplicadas sin commit)

| # | Corrección | Prueba (e2e, 375×667 y 1280×720, escritorio y móvil) | ¿La prueba falla con el código de `3693491`? |
|---|---|---|---|
| P1-1 | Marco compacto en la propuesta: "Me gusta este diseño" visible y no tapado sin desplazar | `ux-audit.spec.ts` | Sí |
| P1-2 | Marco compacto en el diálogo: paletas y "Elegir este diseño" visibles sin desplazar el diálogo | `ux-audit.spec.ts` | Sí |
| P1-3 | Tarjetas a ancho completo de columna; 4 columnas a partir de `lg` | `ux-audit.spec.ts` | Sí |
| P1-4 | Filtros en una fila con desplazamiento horizontal en móvil (envueltos desde `sm`); ≥ 50 % de la primera fila visible sobre la barra fija | `ux-audit.spec.ts` | Sí (0 % antes; 66 % ahora en 375×667) |

Contrapartida visual: el marco compacto muestra una ventana más baja de la invitación (la portada se ve recortada y el resto requiere desplazar dentro del marco). No se ha quitado contenido (subtítulo, aviso de catálogo provisional) para ganar más altura: es una decisión de producto.

Verificación tras las correcciones: lint y tipos 4/4; 200 unitarias; 37 integración; **62 e2e** (46 previas + 16 nuevas); axe 0 infracciones; Lighthouse `/crear` móvil 97 / escritorio 100, accesibilidad y buenas prácticas 100; galería 328 ms (escritorio) / 385 ms (móvil, CPU ×4).

## 9. Conclusión sobre la Fase 4

**Puede iniciarse**: no hay defectos técnicos bloqueantes; la base (renderizador, catálogo, borradores, seguridad) es sólida y verificada. Se recomienda **antes** una corrección puntual y pequeña de UX (P1-1…P1-4) y **decidir el reordenamiento** de las Fases 7–9, porque determina qué se construye justo después del editor.
