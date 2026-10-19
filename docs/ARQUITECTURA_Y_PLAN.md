# Arquitectura y plan de implementación

> Fecha: 19/10/2026 · Fuente: los 10 documentos de `especificacion_matrimonio_pro/`.
> Leyenda de evidencia heredada: **[V]** verificada · **[O]** observada · **[I]** inferida · **[NA]** no accesible · **[P]** propuesta original nuestra (no existe evidencia en el producto de referencia).
> Nombre de producto: **pendiente** (ver §9). En código se usa el nombre provisional `invitaciones`.
> **Actualización 19/10/2026:** el propietario aprobó un roadmap revisado como base de planificación (ver §6 bis y §9 bis). La matriz original de §6 y las decisiones de §9 se conservan sin cambios para mantener la trazabilidad.

---

## 1. Resumen ejecutivo

SaaS B2C de pago único por evento que permite a una pareja crear, sin registro, la web/invitación de su boda: nombres → fecha → estilo → catálogo ya personalizado → editor visual sobre vista de móvil → vista previa con marca de agua → pago → publicación en una URL que se comparte por WhatsApp. Tras publicar, los invitados abren la invitación (apertura animada, música opcional), consultan la información, confirman asistencia (RSVP) y avisan de regalos; la pareja gestiona todo desde un panel privado.

Pieza técnica central: **un único documento `InvitationDoc` (JSON validado con Zod) compartido por todas las plantillas**. La plantilla solo aporta presentación; cambiar de plantilla no pierde contenido [V].

Diferencias deliberadas respecto al producto de referencia (corrigen la auditoría):

| Problema auditado | Corrección |
|---|---|
| Acepta el año 0027 en la fecha (C-4) [V] | Validación de rango en cliente **y** servidor: hoy − 1 año … hoy + 5 años; hora 00:00–23:59; zona horaria explícita del evento |
| "Modificaciones ilimitadas" vs "3 modificaciones más" (C-1) [O] | Una sola regla: ediciones ilimitadas mientras la invitación no expire; el campo `editsRemaining` existe pero desactivado |
| Carga inicial del constructor 10–15 s (C-7) [O] | Catálogo renderizado en servidor, división de código por paso, sin precarga global; objetivo TTI < 3 s |
| Responsive irregular | Diseño mobile-first; editor con drawer de secciones < 768 px; pruebas e2e en viewport iPhone |
| Errores inconsistentes (toasts genéricos, sin mensajes inline en S-10) [V] | Contrato de error único `{error:{code,message,fields?}}`, códigos tipados, mensajes inline en formularios y toasts para errores de red |

## 2. Funcionalidades por nivel de evidencia

**Verificadas [V] (~45)** — base firme del MVP: wizard nombres/fecha/estilo; catálogo personalizado con filtros y paginación; cambiar plantilla conserva datos; edición in-place; barra de formato; deshacer/rehacer; secciones on/off/orden con Portada fija; hojas de edición con Cancelar/Aplicar; estilo por sección; 21 formularios de sección; reanudar borrador local; vista previa con marca de agua; modal de contacto con email + 2 consentimientos; demo del invitado (sobre, música, secciones, RSVP visual); precios por mercado (endpoint público).

**Observadas [O] (~40)** — en DOM/código/marketing, no ejecutadas: guardado en servidor y respuesta de `guardar.php`; pago Stripe/PayPal/MercadoPago; pantalla post-pago; envío real de RSVP y notificaciones; regalos (aviso, contadores); playlist; links por invitado; galería de invitados; contenido del panel.

**Inferidas [I] / No accesibles [NA]** — interior del panel, emails, mesas, dedupe de RSVP, criterio de mercado por IP, límites de subida, retención de borradores. **Todo lo que construyamos aquí es [P] (propuesta original) y se marcará así en el código y en DEVELOPMENT_PROGRESS.md.**

## 3. Arquitectura definitiva

### 3.1 Stack

| Capa | Elección | Motivo / alternativa descartada |
|---|---|---|
| Lenguaje | TypeScript `strict` | — |
| Monorepo | pnpm workspaces + Turborepo | Comparte el motor de plantillas entre editor, página pública y emails |
| Framework web | Next.js 15 (App Router) + React 19 | SSR/ISR para la invitación pública; Server Actions para el panel |
| Estilos | Tailwind CSS v4 + tokens CSS propios | Las plantillas usan variables CSS (tokens) para cambiar color/tipografía sin recompilar |
| Componentes | Radix UI primitives + componentes propios en `packages/ui` | Accesibilidad (focus, Esc, aria) |
| Validación | Zod (compartido cliente/servidor) | Un único esquema `InvitationDoc` |
| Estado del editor | Zustand + Immer (parches para undo/redo ≥ 50 pasos) | Historial barato y preciso |
| Base de datos | PostgreSQL 16 | `jsonb` para `doc`, tablas propias para RSVP/regalos |
| ORM | **Prisma** | Esquema ya redactado en DATABASE_SCHEMA.md, migraciones maduras. Drizzle descartado: menos ventaja aquí que coste de reescribir el esquema |
| Auth pareja | (a) `editKey` 128 bits hasheado (SHA-256) para borradores; (b) Auth.js v5 con magic link por email + adaptador Prisma para el panel | Sin contraseñas que perder; unifica C-6 |
| Auth admin | Auth.js + rol `ADMIN` (lista de emails permitidos) | Backoffice mínimo |
| Ficheros | Interfaz `StorageProvider`: S3-compatible (Cloudflare R2) en cloud, disco local en desarrollo | URLs prefirmadas; `sharp` → WebP |
| Pagos | Interfaz `PaymentProvider`; MVP solo **Stripe Checkout**; webhooks idempotentes (`ProcessedWebhook`) | PayPal/MercadoPago post-MVP |
| Email | Interfaz `Mailer`: Resend + React Email en cloud; en desarrollo, salida a consola/fichero claramente marcada | — |
| Rate-limit | Interfaz con Upstash Redis en cloud; memoria en desarrollo | — |
| Jobs | Route handlers protegidos + Vercel Cron (MVP) | Inngest solo si se necesitan colas reales |
| i18n | `next-intl` (es, en en MVP; it, pt-BR después) | Contenido por defecto de plantillas también localizado |
| Pruebas | Vitest (unit/contrato), Testing Library, Playwright (Chromium + WebKit móvil) | — |
| Calidad | ESLint, Prettier, `tsc --noEmit`, GitHub Actions | — |
| Observabilidad | Sentry (cuando haya despliegue) | — |
| Despliegue | Vercel + Neon (Postgres) + R2 + Resend | Ver decisiones §9 |

### 3.2 Vista de componentes

```
apps/web (Next.js)
 ├─ [locale]/(marketing)   landing, precios, legales, cookies           SSG
 ├─ [locale]/crear         wizard → galería → editor → resultado → pago   Client Components por paso (lazy)
 ├─ [locale]/panel         login magic link, resumen, RSVP, regalos       Server Components + Server Actions
 ├─ i/[slug]               invitación pública                             SSR + caché, invalidada al publicar/guardar
 ├─ preview/[slug]         vista previa con marca de agua (requiere editKey)  noindex
 └─ api/v1/*               REST JSON + webhooks
        │
        ▼
 src/server/  servicios de dominio (invitations, pricing, checkout, rsvp, gifts, auth, mail, storage)
        │                       ▲
        ▼                       │ mismo esquema y renderer
 packages/db (Prisma)    packages/template-engine (schema, defaults, reglas BL-1, markdown-lite, ics, render)
                         packages/templates (manifiestos + secciones por plantilla)
```

Reglas de capas: las rutas (`app/`) solo validan entrada, llaman a un servicio y traducen errores; los servicios contienen la lógica de negocio y son testeables sin HTTP; `template-engine` no depende de Next ni de Prisma.

### 3.3 Manejo de errores (unificado)

- `AppError(code, httpStatus, message, fields?)` con códigos cerrados: `VALIDATION`, `NOT_FOUND`, `UNAUTHORIZED`, `FORBIDDEN`, `CONFLICT_VERSION`, `RATE_LIMITED`, `PAYMENT_FAILED`, `ALREADY_PAID`, `UPLOAD_TOO_LARGE`, `UPLOAD_TYPE`, `INTERNAL`.
- Respuesta API: `{ "error": { "code", "message", "fields": { "campo": "mensaje" } } }`.
- Cliente: errores de campo → inline; red/servidor → toast con reintento; guardado → indicador de estado ("Guardado", "Guardando…", "Sin conexión, se guardará al volver").
- Errores 500 nunca exponen detalles; se registran con id de correlación.

## 4. Estructura de carpetas

```
Invitaciones de Boda (aplicación)/
├─ especificacion_matrimonio_pro/      # los 10 documentos (sin cambios)
├─ docs/ARQUITECTURA_Y_PLAN.md         # este documento
├─ DEVELOPMENT_PROGRESS.md
├─ package.json · pnpm-workspace.yaml · turbo.json · .env.example · .gitignore
├─ .github/workflows/ci.yml
├─ apps/
│  └─ web/
│     ├─ app/
│     │  ├─ [locale]/(marketing)/ · crear/ · panel/
│     │  ├─ i/[slug]/ · preview/[slug]/
│     │  └─ api/v1/  (templates, pricing, invitations, uploads, checkout, public, panel, webhooks)
│     ├─ src/
│     │  ├─ server/   (servicios de dominio + adaptadores: mail, storage, payments, rate-limit)
│     │  ├─ features/ (wizard, gallery, editor, result, checkout, panel)
│     │  ├─ lib/      (errors, env, http, i18n)
│     │  └─ messages/ (es.json, en.json)
│     └─ tests/e2e/   (Playwright, AT-xx)
└─ packages/
   ├─ template-engine/ (schema.ts, defaults/, rules/, markdown-lite.ts, ics.ts, render/, tests)
   ├─ templates/       (una carpeta por plantilla: manifest.ts + overrides de sección)
   ├─ db/              (prisma/schema.prisma, migrations, seed.ts, client.ts)
   ├─ ui/              (Button, Chip, Toggle, BottomSheet, Modal, Toast, PhoneFrame…)
   └─ config/          (tsconfig base, eslint, tailwind preset)
```

## 5. Modelo de datos inicial

Base: el esquema Prisma de DATABASE_SCHEMA.md, con estos **ajustes [P]**:

| Cambio | Motivo |
|---|---|
| Quitar `LOCAL` de `InvitationStatus` | Un borrador local nunca existe en la BD |
| `Invitation.eventTimezone String` (IANA) | AT-20 exige DTSTART en la zona del evento |
| `Invitation.eventDate` validada en servicio (rango §1) | C-4 |
| Modelos `User`, `Account`, `Session`, `VerificationToken` de Auth.js; `Couple` ↔ `User` 1:1 | Magic link del panel |
| `Rsvp.dietary` cifrado (AES-256-GCM, clave en env) | RGPD, dato de salud |
| `Rsvp` dedupe: único por `(invitationId, email)`; sin email → por `(invitationId, nameNormalized)` en servicio | H-2 no verificada → regla propia [P] |
| `Template` en BD solo con metadatos de catálogo (id, nombre, categorías, colores, orden, oculta, privada); manifiestos y defaults **en código** (`packages/templates`) versionados | Las plantillas son código y deben pasar revisión/test |
| Diferir a post-MVP: `Table`, `TableSeat`, `Domain`, `Partner`, `PromoCode`, `MemoryUpload`, `PageView`, `SupportLead` | Fuera del MVP; se añaden con su migración en su fase |

Tablas MVP: `Couple`, `User/Account/Session/VerificationToken`, `Template`, `Invitation`, `InvitationVersion`, `CustomQuestion`, `Rsvp`, `RsvpCompanion`, `GiftNotice`, `Asset`, `PriceList`, `Order`, `Payment`, `ProcessedWebhook`, `ConsentRecord`, `EmailLog`, `AuditLog`.

## 6. Matriz de implementación (fases solicitadas ↔ especificación)

| Fase | Contenido | Funcionalidades (FEATURE_MATRIX) | Evidencia | Tests de aceptación | MVP |
|---|---|---|---|---|---|
| 1 | Configuración, arquitectura, auth, BD | Infra; F-140 (magic link); `editKey` | O/[P] | build + unit + migración | ✔ |
| 2 | Creación inicial | F-011, F-012 (con fecha corregida), F-013, F-015, F-050 | V | AT-01, AT-02, AT-03, AT-11 (local) | ✔ |
| 3 | Catálogo y sistema de diseño | F-020, F-021, F-027, F-028; tokens; 4 layouts × variantes | V | AT-01, AT-04 (parcial), AT-05 | ✔ |
| 4 | Editor visual | F-040, F-041, F-042, F-043, F-045, F-053, F-061, F-062, F-063 (1 sobre) | V | AT-06, AT-07, AT-09 | ✔ |
| 5 | Secciones dinámicas | F-044, F-052, F-064–F-069, F-073, F-076, F-079, F-080 | V | AT-08, AT-19 (límite 6) | ✔ |
| 6 | Guardado, historial, vista previa | F-050, F-051, F-090, F-091, F-092; `InvitationVersion` | V/O | AT-11, AT-12, AT-13 | ✔ |
| 7 | Publicación y pagos | F-100, F-101, F-103 (solo Stripe), F-104 | V/O | AT-14, AT-15 (Stripe) | ✔ |
| 8 | Invitación pública | F-120, F-121, F-122, F-123, F-128, F-132 | V | AT-17, AT-20, AT-12 (404 antes de pagar) | ✔ |
| 9 | RSVP y regalos | F-124, F-125, F-127 (canal email + wa.me) | O | AT-18, AT-19, AT-21 | ✔ |
| 10 | Panel y avanzadas | MVP: F-140–F-143, F-145, F-151. Post-MVP: F-129, F-130, F-144, F-146–F-150, F-102, F-105 | O/NA → [P] | AT-23 (MVP); AT-22, AT-24, AT-25, AT-16, AT-26 (post) | parcial |
| 11 | Internacionalización | es + en (MVP); it, pt-BR (post) | V | textos y defaults por idioma | parcial |
| 12 | Pruebas, optimización, despliegue | RNF-01…11, retención AT-29 | — | e2e completo, Lighthouse, axe | ✔ |

Nota: i18n se prepara desde la fase 1 (rutas `[locale]`, mensajes en JSON) para no reescribir textos en la fase 11.

## 6 bis. Roadmap aprobado (19/10/2026)

Aprobado por el propietario **como base de planificación**, con condiciones. Detalle y motivos en `docs/ROADMAP_REVISADO_PROPUESTA.md`; decisiones en `docs/DECISIONES_PRODUCTO_PENDIENTES.md`. La matriz de §6 sigue siendo la referencia de qué funcionalidades contiene cada fase; aquí cambia el **orden** y algunas fases se **dividen con sufijos** (no se renumera).

### Condiciones de la aprobación

| # | Condición | Efecto |
|---|---|---|
| 1 | Numeración original, divisiones con sufijo | 7a/7b, 9a/9b/9c, 10a/10b, 12a/12b |
| 2 | Publicación y RSVP antes de pagos | 8 + 7a y 9a/9b antes de 7b |
| 3 | Beta gratuita con requisitos de seguridad y producción obligatorios | 12a bloquea la apertura de la beta |
| 4 | Invitaciones publicadas en la beta: hasta la boda + 90 días, condiciones comunicadas antes | Cada publicación registra su origen (`beta`) desde la Fase 8 |
| 5 | Invitados individuales, grupos y hogares/familias | Fase 9a modela invitado, grupo y hogar |
| 6 | RSVP con invitados registrados **y** con enlace general, con privacidad y antiabuso | Fase 9b: enlace general + enlaces personales por invitado/hogar (adelanta parte de F-129/F-147) |
| 7 | Regalos y recordatorios automáticos fuera de la beta inicial | 9c y recordatorios automáticos después de la beta |
| 8 | Catálogo visual en paralelo al editor | Trabajo D-6 en paralelo a la Fase 4 (`docs/PLAN_MEJORA_CATALOGO.md`) |
| 9 | Soporte técnico multi-idioma; beta inicial en español | Se mantiene next-intl es/en y `doc.lang`; textos de la beta revisados solo en español |
| 10 | Cambiar de plantilla sin perder datos | RF-03 pasa a criterio de aceptación explícito en editor y publicación |

### Orden aprobado

| Orden | Fase | Contenido (ids de §6) | Hito |
|---|---|---|---|
| 1 | 4 | Editor (F-040, F-043, F-045, F-053, F-061, F-062, F-064; F-041/F-042 según diseño técnico) | — |
| 2 | 5 | Secciones (F-044, F-052, F-064–F-069, F-073, F-076, F-079, F-080) | — |
| 3 | 6 (núcleo) | Guardado en servidor, historial, vista previa compartible (F-050, F-051, F-091) | — |
| 4 | 8 + 7a | Invitación pública y publicación sin pago (F-120–F-123, F-128, F-132; F-104 sin pago) + compartir | Crear → publicar → compartir |
| 5 | 9a | Invitados, grupos y hogares; alta manual, CSV, duplicados | — |
| 6 | 9b | RSVP (F-127) con enlace general y enlaces personales | Bucle completo |
| 7 | 10a | Panel de respuestas (F-140–F-142, F-151) | MVP funcional |
| 8 | 12a | Puerta de producción (privacidad, retención, correo, rate limit distribuido, almacenamiento, revisión externa, CI) | Requisito de la beta |
| 9 | — | **Beta gratuita** | Validación |
| 10 | 7b | Pagos (F-100, F-101, F-103) y marca de agua (F-090) | MVP comercial |
| 11 | 9c | Regalos (F-124, F-125) | MVP comercial |
| 12 | 10b | Avanzadas (recordatorios, F-146, F-149, F-150, F-144…) | Posterior |
| 13 | 11 | it, pt-BR, idioma por invitado | Posterior |
| 14 | 12b | Optimización y despliegue final | Continuo |

## 7. MVP

Incluido:
- Landing mínima, páginas legales (textos propios, revisión legal pendiente), banner de cookies (rechazar por defecto).
- Wizard (nombres, fecha validada, estilo), reanudar borrador, catálogo personalizado con filtro por estilo, cambiar nombres desde el catálogo.
- **Catálogo inicial: 4 composiciones originales × 2 paletas = 8 plantillas** (propuesta para reducir el cuello de botella R-2).
- Editor: vista de móvil, edición in-place con barra de formato, deshacer/rehacer, panel de secciones (on/off/orden), hojas para Portada, Colores, Tipografía, Música (solo enlace YouTube o sin música), Saludo, Cuenta regresiva, Ceremonia, Fiesta, Programa, Galería, Vestimenta, Regalo, Agenda, RSVP; subida de imágenes; un sobre configurable.
- Autosave local + guardado en servidor al dar email; link privado de edición.
- Vista previa con marca de agua; compartir preview (`navigator.share` con alternativa copiar/WhatsApp).
- Contacto + consentimientos registrados; pago Stripe (EUR y USD); webhook idempotente → publicación → email con links.
- Invitación pública: apertura, música con gesto, secciones activas, mapas por enlace, .ics, copiar datos bancarios, aviso de regalo, RSVP (email; WhatsApp por `wa.me`).
- Panel: magic link, resumen, lista RSVP con totales, exportación XLSX, regalos avisados, editar invitación.
- Retención automática (borradores 30 días, expiración 12 meses tras el evento).
- Idiomas es + en.

Excluido del MVP (post-MVP, ya planificado): PayPal/MercadoPago y mercados AR/BR con moneda local, códigos de descuento, factura, dominio propio, mesas, galería de invitados, links por invitado, playlist de invitados, vídeo de portada y MP3 propios, estilo por sección avanzado y adornos, tour, checklist, asistente IA, partners, diseño a medida, it/pt-BR, PWA.

## 8. Riesgos técnicos

| # | Riesgo | Mitigación |
|---|---|---|
| T-1 | Edición in-place dentro de un iframe (selección, IME móvil, pegado con HTML) | `contenteditable="plaintext-only"` donde exista, sanitización al confirmar, puente `postMessage` tipado con origen comprobado, e2e en WebKit |
| T-2 | Fidelidad editor ↔ página pública | El mismo renderer en los dos sitios; tests de snapshot por plantilla |
| T-3 | Undo/redo coherente con hojas "Cancelar/Aplicar" | La hoja trabaja sobre una copia; "Aplicar" genera **un** paso de historial |
| T-4 | Concurrencia (dos pestañas o dos dispositivos) | `docVersion` con bloqueo optimista → 409 y diálogo de resolución |
| T-5 | Webhooks duplicados o fuera de orden | `ProcessedWebhook` + transacción + estado de `Order` monotónico |
| T-6 | Rendimiento en navegadores in-app (WhatsApp/Instagram) | Invitación sin JS pesado; sobre en CSS; música solo tras gesto; pruebas en dispositivos reales |
| T-7 | XSS por markdown ligero o textos | Parser propio que solo produce `<em>/<strong>`; nunca `dangerouslySetInnerHTML` de entrada de usuario sin pasar por él; CSP |
| T-8 | Datos sensibles (alergias, IBAN) | Cifrado de columna, minimización, retención automática |
| T-9 | Arte de plantillas (propiedad intelectual) | Solo fuentes OFL de Google Fonts y ornamentos SVG propios; ningún asset del original |
| T-10 | Entorno local sin Node/Git/Docker (estado actual) | Ver §9, decisión D-1 |

## 9. Decisiones que requieren autorización

| # | Decisión | Recomendación |
|---|---|---|
| D-1 | Instalar herramientas en este equipo: Node.js 22 LTS, Git y pnpm (vía winget/corepack) | Sí; sin ellas no se puede construir ni probar nada |
| D-2 | Base de datos de desarrollo | **Resuelta (19/10/2026):** PostgreSQL 16 embebido vía npm `embedded-postgres` (`pnpm db:start`), sin instalar nada en el sistema |
| D-3 | Nombre de marca y dominio | Necesario antes de textos públicos y emails; mientras tanto, nombre provisional |
| D-4 | Mercados y moneda del MVP | España/UE en EUR + LatAm en USD, ambos con Stripe |
| D-5 | Precio y precio tachado | Precio propio; **sin precio tachado** salvo que haya un precio anterior real (Directiva Ómnibus) |
| D-6 | Catálogo MVP: 4 composiciones × 2 paletas | Aprobar o indicar si hay diseñador/ilustraciones propias |
| D-7 | Música | MVP solo enlace de YouTube o sin música; sin biblioteca propia hasta tener licencias |
| D-8 | Retención de borradores | 30 días sin actividad, aviso a los 23 días |
| D-9 | Acceso al panel | Magic link por email (sin contraseña) |
| D-10 | Cuentas externas (Stripe test, Resend, R2, Vercel) | Solo cuando llegue su fase (7–12); el código usará adaptadores locales hasta entonces |
| D-11 | Repositorio Git y remoto (GitHub privado) | `git init` local ya; remoto cuando quieras CI |
| D-12 | ¿Generalizar a otros eventos (`eventType`)? | No en MVP; dejar el modelo preparado |

## 9 bis. Estado de las decisiones (19/10/2026)

La tabla de §9 se conserva como registro original. Estado actual (detalle en `docs/DECISIONES_PRODUCTO_PENDIENTES.md`):

| # | Estado | Nota |
|---|---|---|
| D-1 | Resuelta | Node 22, Git, pnpm instalados |
| D-2 | Resuelta | `embedded-postgres` |
| D-3 | Abierta | Requisito de la beta abierta (nombre, dominio, entidad legal, remitente) |
| D-4 | Provisional | Debe cerrarse antes de 7b |
| D-5 | Abierta | No se fijan precios en la beta |
| D-6 | Provisional (4×2) | Mejora en paralelo a la Fase 4 (condición 8) |
| D-7 | Provisional | Restringir `youtubeUrl` a YouTube en la Fase 5 |
| D-8 | Provisional | Revisar en 12a (retención) |
| D-9 | Provisional | — |
| D-10 | Abierta | Interfaces con adaptadores locales hasta 12a |
| D-11 | Abierta | Antes de 12a |
| D-12 | Abierta, fuera del MVP | — |
| Beta | **Aprobada** con condiciones (§6 bis) | Publicaciones de la beta: boda + 90 días |

## 10. Orden de implementación (Fase 1 detallada)

1. `git init`, `.gitignore`, `.editorconfig`, licencia privada.
2. Monorepo pnpm + Turborepo; `packages/config` (tsconfig strict, ESLint, Prettier).
3. `apps/web` Next.js 15 + Tailwind v4 + next-intl (es/en) con página de salud.
4. `packages/db`: esquema Prisma MVP (§5), primera migración, seed de plantillas y precios **marcados como datos de desarrollo**.
5. `packages/template-engine`: `InvitationDocSchema`, validación de fecha (C-4), `deriveMonogram`, `deriveHashtag`, `markdownLite`, `buildIcs` con tests unitarios.
6. `src/lib/errors.ts` + envoltorio de route handlers con el contrato de error; `src/lib/env.ts` validado con Zod.
7. Auth: `editKey` (generar, hashear, comparar en tiempo constante) + Auth.js magic link con mailer de desarrollo.
8. Vitest + Playwright configurados; CI de GitHub Actions (lint, typecheck, unit, build).
9. Verificación: `pnpm lint`, `pnpm typecheck`, `pnpm test`, `pnpm build`, migración aplicada.
