# Decisiones de producto — estado

> Fecha: 19/10/2026 · Base: commit `cca3d3a`.
> Las decisiones originales D-1…D-12 están en `especificacion_matrimonio_pro/` y `docs/ARQUITECTURA_Y_PLAN.md` §9. **No se modifican aquí**: se registra su estado y, si una directriz nueva las afecta, el motivo.
> Tres grupos: **(1) directrices tomadas** (el propietario las dio en el encargo de planificación; se aplican como guía y se documentan) · **(2) requieren confirmación** (propuesta concreta lista para un sí/no) · **(3) siguen abiertas** (falta información o es una decisión de negocio/legal).

## 0. Aprobaciones del 19/10/2026

El propietario aprobó el roadmap revisado **como base de planificación** con diez condiciones (copiadas en `ARQUITECTURA_Y_PLAN.md` §6 bis). Efecto en este registro:

| Condición | Decisión registrada | Sustituye / resuelve |
|---|---|---|
| 1 | Numeración original con sufijos | **C-1 aprobada** |
| 2 | Publicación y RSVP antes de pagos | Directriz A **aprobada** |
| 3 | Beta gratuita con seguridad y producción obligatorias | Directriz B y **C-2 aprobadas** (12a bloquea la beta) |
| 4 | Publicaciones de la beta: hasta la boda + 90 días, condiciones comunicadas antes | **L-2 resuelta** (opción A con periodo de gracia de 90 días). Implica **C-8** (registrar el origen `beta` de cada publicación), que se concretará en el diseño de la Fase 8 |
| 5 | Invitados individuales, grupos y hogares/familias | **C-5 modificada**: no basta un campo `grupo`; la Fase 9a modelará invitado, grupo y hogar (migración en esa fase) |
| 6 | RSVP con invitados registrados y con enlace general, con privacidad y antiabuso | **C-6 modificada**: dos modos — enlace general (formulario abierto, emparejado con la lista) y enlaces personales por invitado u hogar (token no adivinable). Adelanta parte de F-129/F-147 a la beta. Requisito: el enlace general nunca revela nombres de la lista |
| 7 | Regalos y recordatorios automáticos fuera de la beta inicial | **C-7 aprobada**; Directriz D aprobada |
| 8 | Catálogo en paralelo al editor | Directriz E aprobada; D-6 sigue abierta |
| 9 | Soporte multi-idioma; beta en español | **C-10 aprobada** (con la precisión de mantener es/en técnicamente operativo) |
| 10 | Cambiar de plantilla sin perder datos | RF-03 pasa a criterio de aceptación explícito |

Siguen pendientes de confirmación: **C-3** (edición en el sitio), **C-4** (fotos en la Fase 4) y **C-9** (`noindex`). C-3 y C-4 se presentan con recomendación en `docs/DISENO_TECNICO_FASE4.md`.

### 0.1 Decisiones de la Fase 4 (revisión del 19/10/2026)

| Id | Estado | Condición |
|---|---|---|
| C-3 | Aprobada (tocar para editar + hojas) | — |
| C-4 | Aprobada (foto de portada en la Fase 4) | — |
| E-1 | Aprobada (el editor exige borrador en servidor) | — |
| E-2 | Aprobada con condición | Solución propia sencilla, mantenible y con pruebas de deshacer/rehacer |
| E-3 | **Aprobada (modificada)**: autoguardado en servidor + Guardar + recuperación local | Diseño en `DISENO_TECNICO_FASE4.md` §8 y §8 bis; implementado |
| E-4 | Aprobada con condición | Expiración, atributos seguros, validación de permisos y protección frente a accesos no autorizados |
| E-5 | Aprobada con condición | Comprobar antes la compatibilidad de `sharp`; alternativa segura si falla |

La Fase 4 fue autorizada e implementada el 19/10/2026 (resultados en `DEVELOPMENT_PROGRESS.md`); confirmada en el commit de cierre de la Fase 4.

### 0.2 Decisiones de la auditoría UAT (20/10/2026)

Contexto: `docs/UAT_MATRIZ_80_REQUISITOS.md` y `docs/UAT_ROADMAP_Y_ARQUITECTURA.md`.

| Id | Estado | Contenido aprobado y ajustes de la propietaria |
|---|---|---|
| U-1 | **Aprobada (A, con ajustes)** | La matriz de 80 requisitos es la referencia oficial del alcance funcional; se mantiene el roadmap revisado. Ajuste: cada requisito tiene **una sola clasificación principal** (corregido el recuento: 45 beta + 23 comercial + 8 premium + 4 posterior = 80; las ampliaciones de 13, 14, 47, 51, 71, 75 y 79 son notas, no categorías) |
| U-2 | **Aprobada (A, con ajustes)** | Fase 5 incluye Historia, Alojamiento, Transporte y Menú informativo (opcionales, **desactivadas por defecto pero fáciles de descubrir y activar**), edición de fecha/hora/zona horaria en el editor y botón «Cómo llegar». Calidad visual exigida: historia como línea de tiempo elegante con fotos; menú con aspecto de carta cuidada; alojamiento y transporte integrados en el estilo de cada plantilla. Funcionamiento en móvil, tableta y ordenador; contenido conservado al cambiar de plantilla |
| U-7 | **Aprobada (A, con ajustes)** | Preguntas del RSVP de tipo texto, opción única y sí/no, con respuesta por persona. Añadidos: preguntas obligatorias u opcionales; plantillas preconfiguradas (menú, transporte, alojamiento); opciones infantiles; respuestas individuales de acompañantes y niños; totales por opción y exportación futura a Excel. **Alergias e intolerancias en un campo separado, protegido y de acceso restringido**, nunca como pregunta personalizada. **Menú informativo y selección de menú son conceptos distintos** (conectables en una evolución posterior) |
| U-3 | **Aprobada (20/10/2026, vía D-P1)** | La apertura premium se adelanta: vista de invitado privada (P1) y sobre + lacre + apertura (P2). Se repite en cada nueva visita, no al recargar en la misma; siempre saltable y siempre se puede volver a ver. Ver `docs/PLAN_EXPERIENCIA_PREMIUM.md` |
| U-8 | Pendiente | Se revisa antes de la Fase 8 (invitación pública) |
| U-4, U-5, U-6 | Pendientes | No bloquean la beta |

Diseño técnico derivado: `docs/DISENO_TECNICO_FASE5.md` (pendiente de aprobación).

## 1. Directrices tomadas (aprobadas el 19/10/2026; ver §0)

| Id | Directriz | Efecto en el plan | Decisión original afectada |
|---|---|---|---|
| A | Adelantar la Fase 8 (invitación pública) y la Fase 9 (RSVP) antes de la Fase 7 (pagos), sin renumerar | Fase 7 se divide en 7a (publicar) y 7b (pagos); orden en `ROADMAP_REVISADO_PROPUESTA.md` §2.2 | Ninguna D-x; cambia el orden de §6 del plan maestro (motivo: validar el bucle completo con parejas reales antes de cobrar) |
| B | Beta gratuita controlada (límites, abuso, interruptor, tratamiento al cierre, migración a planes), sin precios | `PLAN_BETA_Y_MVP.md` §2 | D-5 sigue abierta; la beta no fija precio |
| C | Gestión de invitados en el MVP: alta manual, CSV, validación, duplicados, corrección, protección de datos, confirmaciones | Nueva Fase 9a; requiere modelo nuevo | Amplía el alcance MVP de la spec (la spec solo tenía F-142 lista de respuestas y F-147 links post-MVP) |
| D | Recordatorios fuera del MVP inicial; WhatsApp automatizado solo con análisis de coste, permisos y cumplimiento | Fase 10b; recordatorio manual como P2 | Ninguna |
| E | Plan visual del catálogo (D-6) sin copiar a la competencia | `PLAN_MEJORA_CATALOGO.md` | D-6 sigue abierta (el plan prepara la decisión, no la cierra) |
| F | Marca D-3 abierta; no inventar nombre ni dominio | §3.1 de este documento | D-3 sigue abierta |

## 2. Requieren confirmación (propuesta lista)

> Estado al 19/10/2026: C-1, C-2, C-7 y C-10 aprobadas; C-5 y C-6 modificadas por las condiciones 5 y 6; C-8 implícita en la condición 4. Pendientes: C-3, C-4, C-9. La tabla se conserva tal como se propuso.

| # | Pregunta | Propuesta | Alternativa | Consecuencia de no decidir |
|---|---|---|---|---|
| C-1 | ¿Aceptas dividir fases con sufijos (7a/7b, 9a/9b/9c, 10a/10b, 12a/12b) en lugar de renumerar? | Sí | Renumerar 1–15 | Ninguna; solo trazabilidad |
| C-2 | ¿La puerta de producción (12a: privacidad, correo, rate limit distribuido, almacenamiento, revisión externa, CI) es **obligatoria antes de la beta**? | Sí, bloqueante | Beta cerrada solo con conocidos sin 12a completa | Sin 12a no hay usuarios reales legalmente |
| C-3 | Edición en el sitio (F-041/F-042) | Fase 4 entrega **hojas de edición** (F-045) como vía principal y accesible; edición en el sitio sobre la vista en vivo pasa a P2 (después de la beta si hace falta) | Incluirla en Fase 4 (+1–2 semanas, riesgo T-1) | Afecta AT-06/AT-07, que se adaptarían |
| C-4 | ¿Fotos (portada y galería) entran en la beta? | Sí, con adaptador de almacenamiento local en desarrollo y proveedor S3-compatible en 12a | Beta solo con portadas ilustradas/sin foto | Sin foto el producto se percibe pobre (auditoría competitiva) |
| C-5 | Hogares/grupos en la lista de invitados | Modelo simple: invitado con campo opcional `grupo` (texto); hogares formales post-MVP | Modelo `Household` desde el inicio | Afecta a la migración de 9a |
| C-6 | Vinculación RSVP ↔ invitado | Formulario público abierto (como la spec) + emparejamiento por email o nombre normalizado con la lista; links personales (F-129/F-147) post-MVP | Links personales en el MVP | Emparejar por nombre es ambiguo (H-2); se muestra "sin vincular" para revisión manual |
| C-7 | ¿Regalos (9c) entran en la beta? | No por defecto; se adelanta si las parejas de la beta lo piden | Sí | Spec los marca MVP; quedan para MVP comercial |
| C-8 | Marca de origen de publicaciones | Guardar desde la Fase 8 cómo se habilitó cada publicación (`beta`, `pago`, `cortesía`) | Decidir al llegar a 7b | Sin marca, el cierre de la beta es manual y propenso a errores |
| C-9 | Noindex de invitaciones públicas | `noindex` por defecto (OPEN_QUESTIONS 13) | Indexable con opción | Privacidad de la pareja |
| C-10 | Interfaz de la app y correos en la beta | Solo español (es-ES/LatAm neutro); inglés ya existe en interfaz pero no se promete | es + en | Alcance de traducción |

## 3. Siguen abiertas

### 3.1 Marca (D-3) — necesarias antes del lanzamiento público

No se propone nombre ni dominio. Decisiones que dependen de D-3:

| # | Decisión | Bloquea |
|---|---|---|
| M-1 | Nombre comercial | Todo lo siguiente |
| M-2 | Dominio(s) por mercado (ES/LatAm) | URLs de invitaciones públicas (**cambiarlo después rompe enlaces ya compartidos**), `APP_URL`, `AUTH_URL` |
| M-3 | Dominio y remitente de correo, SPF/DKIM/DMARC | Correo de producción (12a), entregabilidad |
| M-4 | Entidad legal responsable (razón social, NIF, domicilio) | Política de privacidad, términos, aviso legal, DPA con la pareja |
| M-5 | Logotipo, favicon e identidad de la interfaz (tokens neutros actuales) | Interfaz pública |
| M-6 | Texto del pie de crédito (F-132) y de la marca de agua (F-090) | Fase 8 y 7b |
| M-7 | Tono y glosario (tú/vosotros/ustedes por mercado) | Textos de la beta |
| M-8 | Comprobación de marca registrada y nombres de redes | Lanzamiento público |

**Consecuencia para la beta**: una beta **cerrada** puede usar un dominio técnico provisional solo si se acepta que los enlaces de esa beta podrán redirigirse después; la beta **abierta** necesita M-1…M-4.

### 3.2 Comerciales y legales

| Id | Decisión | Estado | Cuándo debe cerrarse |
|---|---|---|---|
| D-4 | Mercados y monedas | Provisional: EU/EUR + LatAm/USD | Antes de 7b |
| D-5 | Precio y política de descuentos (sin tachados ficticios) | Abierta | Antes de 7b; condiciona el mensaje de fin de beta |
| D-6 | Catálogo comercial | Provisional 4×2; plan en `PLAN_MEJORA_CATALOGO.md` | Antes de la beta abierta |
| D-7 | Música | **Revisada el 20/10/2026 (D-P2):** biblioteca propia, empezando solo con pistas de demostración de uso autorizado; sin compras ni contrataciones sin autorización; canción propia de los novios prevista tras revisión legal; YouTube validado (Etapa A) como configuración | Implementación en P3 de `PLAN_EXPERIENCIA_PREMIUM.md` |
| D-8 | Caducidad de borradores 30 días | Provisional | Antes de 12a (retención) |
| D-9 | Acceso por enlace mágico | Provisional | — |
| D-10 | Proveedores: correo, almacenamiento, rate limit, hosting, observabilidad | Abierta | 12a (almacenamiento antes de la Fase 4 si C-4 = sí, al menos la interfaz) |
| D-11 | Repositorio remoto y CI | Abierta | Antes de 12a |
| D-12 | Otros eventos (no bodas) | Abierta; fuera del MVP | Post-MVP |
| L-1 | Duración de la beta y número de parejas | Abierta | Antes de abrirla |
| L-2 | Qué pasa con las invitaciones de la beta al cerrarla (ver opciones en `PLAN_BETA_Y_MVP.md` §2.6) | **Resuelta 19/10/2026**: se mantienen hasta la boda + 90 días; condiciones comunicadas antes de abrir la beta | Redactar el texto de condiciones antes de la beta |
| L-3 | Plazos de retención de RSVP e invitados tras la boda | Abierta (spec: borrado tras expiración) | 12a |
| L-4 | Base jurídica de los datos de invitados (pareja responsable, plataforma encargada) y DPA | Abierta, requiere asesoría | Antes de 9a en producción |
| L-5 | Recordatorios por email: consentimiento del invitado | Abierta | Antes de 10b |
| L-6 | WhatsApp automatizado (API Business): coste por conversación, plantillas, opt-in | No evaluado | Sin fecha |

### 3.3 Validación con usuarios (no se puede decidir sin datos)

- ¿Qué peso tiene la estética frente a la gestión de invitados en la decisión de compra?
- ¿La pareja importa realmente un CSV o prefiere teclear/pegar?
- ¿El recordatorio manual por WhatsApp es suficiente durante la beta?
- Disposición a pagar y momento (antes/después de publicar).
