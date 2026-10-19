# IMPLEMENTATION_ROADMAP.md — Plan de desarrollo para Claude Code

> Documento ejecutable: incluye alcance MVP vs. equivalencia completa, historias de usuario, requisitos funcionales y no funcionales, y las 8 etapas con tareas, entregables y "Definition of Done". Referencias: F-xxx (FEATURE_MATRIX), BL-x (BUSINESS_LOGIC), AT-x (ACCEPTANCE_TESTS), endpoints #n (TECHNICAL_ARCHITECTURE §C.3).

---

## 0. Alcance

### MVP (lanzable, cobra dinero)

- Landing mínima + legales + cookies (F-001, F-005, F-008, F-165).
- Wizard nombres/fecha/estilo + galería con filtro por categoría (F-011…F-013, F-020, F-021, F-027, F-028).
- **8 plantillas propias** que cubran 4 estilos.
- Editor: preview móvil, edición in-place, secciones on/off/orden, hojas de edición para: Portada, Colores, Tipografía, Música, Saludo, Cuenta regresiva, Ceremonia, Fiesta, Programa, Galería, Vestimenta, Regalo (datos bancarios + mesa), Agenda, RSVP; undo/redo; autosave local (F-040…F-051, F-060…F-069, F-073, F-076, F-079, F-080).
- Animación de entrada: 1 sobre genérico configurable (color papel + lacre + iniciales) (F-063 reducido).
- Ver resultado con marca de agua + compartir preview (F-090, F-091).
- Contacto + pago **Stripe** en EUR/USD (F-100, F-101, F-103 parcial).
- Página pública de invitación + RSVP por email + agenda .ics + copiar datos + aviso de regalo (F-120…F-124, F-127, F-128).
- Panel: login por magic link, resumen, lista RSVP, export Excel, regalos avisados, editar (F-140…F-143, F-145, F-151).
- i18n ES + EN.

### Equivalencia completa (post-MVP)

- 50+ plantillas, filtro por color, vistas, favoritos, reveal (F-014, F-022…F-026).
- Banco de ~25 animaciones de entrada + puertas, vídeo de portada, MP3/MP4 propios, adornos y estilo por sección (F-046, F-063, F-064 completo).
- Secciones: Canción/playlist, Lugar, Hoteles, Hashtag/galería de invitados, Menú, Transporte (F-070…F-078).
- Links por invitado, galería de invitados con QR y ZIP, playlist en panel, texto de email al invitado, visitas (F-129, F-130, F-146…F-150).
- RSVP por WhatsApp (wa.me → luego Cloud API) y notificaciones WhatsApp (F-143).
- Código de descuento, factura, PayPal, MercadoPago, mercados AR/BR con moneda local (F-102, F-103, F-107).
- Dominio propio, organizador de mesas + "¿En qué mesa estoy?" (F-105, F-131, F-144).
- Diseño a medida (lead + pagos en dos partes + plantilla privada) (F-106).
- Asistente de ayuda IA, partners, checklist 0/6, tour (F-047, F-048, F-160, F-164).
- i18n IT + PT-BR; PWA.

---

## 1. Historias de usuario (con criterios resumidos; detalle en ACCEPTANCE_TESTS)

| ID | Como… | Quiero… | Para… | MVP | Tests |
|---|---|---|---|---|---|
| US-01 | pareja | escribir nuestros nombres y ver todos los diseños con ellos | imaginar nuestra invitación | ✔ | AT-01, AT-02 |
| US-02 | pareja | indicar la fecha (o "aún no") | tener nuestra cuenta regresiva | ✔ | AT-03 |
| US-03 | pareja | filtrar diseños por estilo/color y marcar favoritos | decidir más rápido | parcial | AT-04 |
| US-04 | pareja | cambiar de plantilla sin perder lo escrito | probar sin miedo | ✔ | AT-05 |
| US-05 | pareja | tocar un texto de la invitación y editarlo | personalizar sin formularios | ✔ | AT-06 |
| US-06 | pareja | deshacer/rehacer cambios | corregir errores | ✔ | AT-07 |
| US-07 | pareja | encender, apagar y reordenar secciones | mostrar solo lo que aplica | ✔ | AT-08 |
| US-08 | pareja | cambiar colores, tipografías, música y sobre | que sea "nuestra" | ✔ | AT-09 |
| US-09 | pareja | subir fotos y encuadrarlas | personalizar la galería y portada | ✔ | AT-10 |
| US-10 | pareja | volver otro día y encontrar mi borrador | no perder trabajo | ✔ | AT-11 |
| US-11 | pareja | ver el resultado final antes de pagar | decidir con seguridad | ✔ | AT-12 |
| US-12 | pareja | enviar la preview a mi pareja | decidir juntos | ✔ | AT-13 |
| US-13 | pareja | pagar una vez en mi moneda y publicar | compartir el link | ✔ | AT-14, AT-15 |
| US-14 | pareja | aplicar un código de descuento | pagar menos | ✘ | AT-16 |
| US-15 | invitado | abrir la invitación con su sobre y música | vivir la experiencia | ✔ | AT-17 |
| US-16 | invitado | confirmar asistencia con acompañantes y alergias | que los novios lo sepan | ✔ | AT-18, AT-19 |
| US-17 | invitado | agendar la boda en mi calendario | no olvidarla | ✔ | AT-20 |
| US-18 | invitado | copiar los datos bancarios o avisar un regalo | regalar sin incomodidad | ✔ | AT-21 |
| US-19 | invitado | subir fotos de la fiesta sin registrarme | compartir recuerdos | ✘ | AT-22 |
| US-20 | pareja | ver confirmaciones en un panel y exportarlas a Excel | organizarnos | ✔ | AT-23 |
| US-21 | pareja | crear links con el nombre de cada invitado | personalizar el envío | ✘ | AT-24 |
| US-22 | pareja | asignar mesas y que cada invitado consulte la suya | organizar el salón | ✘ | AT-25 |
| US-23 | pareja | reservar un dominio propio | link memorable | ✘ | AT-26 |
| US-24 | wedding planner | tener un link de referido y cobrar comisión | monetizar recomendaciones | ✘ | AT-27 |
| US-25 | pareja | pedir ayuda (asistente o humano) | resolver dudas | ✘ | AT-28 |
| US-26 | operador | que los datos expiren según la política | cumplir RGPD | ✔ | AT-29 |

## 2. Requisitos funcionales (RF)

RF-01 El sistema debe permitir crear un borrador sin registro y persistirlo en el navegador (BL-2).
RF-02 Debe persistir el borrador en servidor al recibir email + consentimientos, devolviendo `slug` y `editKey` (#5).
RF-03 Todas las plantillas deben consumir el mismo `InvitationDoc`; cambiar plantilla no modifica `doc` (BL-1).
RF-04 El editor debe reflejar cada cambio en la preview en < 300 ms (excepto subidas).
RF-05 Debe existir historial de deshacer/rehacer de ≥ 50 pasos por sesión.
RF-06 La invitación pública solo es accesible si `status=PUBLISHED`; en otro caso, preview con marca de agua (solo con `editKey`).
RF-07 El precio y la pasarela se determinan por mercado (geo → idioma) (BL-4).
RF-08 El pago confirmado por webhook publica la invitación, envía email con link público, link de edición y acceso al panel (BL-5).
RF-09 El RSVP debe guardar, deduplicar y notificar según canal; email de confirmación al invitado si dejó email (BL-7).
RF-10 El panel debe listar RSVPs con totales (personas, adultos, niños, no asisten) y exportar XLSX.
RF-11 Debe generarse `.ics` con alarma −1 día.
RF-12 Los avisos de regalo deben registrarse y notificarse; la plataforma no procesa dinero de regalos (BL-8).
RF-13 Las retenciones (borradores, galería, expiración) se aplican automáticamente (BL-14).
RF-14 Interfaz en ES/EN (MVP) e IT/PT-BR (completo), incluido contenido por defecto de plantillas.
RF-15 Cada endpoint público debe tener rate-limit y honeypot.

## 3. Requisitos no funcionales (RNF)

| ID | Requisito | Métrica |
|---|---|---|
| RNF-01 | Rendimiento invitación | LCP < 2,5 s en Moto G4/4G; peso inicial < 1,5 MB sin vídeo |
| RNF-02 | Rendimiento editor | TTI < 3 s en escritorio (el original tarda 10–15 s) |
| RNF-03 | Disponibilidad | 99,9 % mensual en invitación pública |
| RNF-04 | Escalabilidad | 2.000 visitas/min a una invitación sin degradación (CDN) |
| RNF-05 | Seguridad | OWASP ASVS L1; `editKey` hasheado; CSP; dependabot |
| RNF-06 | Privacidad | RGPD: DPA, registro de consentimientos, cifrado de `dietary`, exportación/borrado |
| RNF-07 | Accesibilidad | WCAG 2.1 AA en app; invitación con contraste validado y `prefers-reduced-motion` |
| RNF-08 | Compatibilidad | iOS Safari 15+, Chrome Android 100+, navegadores in-app de WhatsApp/Instagram |
| RNF-09 | Observabilidad | Sentry + alertas de fallos de webhook y de email |
| RNF-10 | Calidad | Cobertura unit ≥ 70 % en `template-engine` y lógica de precios; e2e de los flujos 1–5 |
| RNF-11 | Legal | Textos de desistimiento UE/AR/BR; botón de arrepentimiento; sin precios tachados no justificados |

---

## 4. Etapas

### Etapa 1 — Infraestructura y configuración (≈ 1 semana)

Tareas:

1. Monorepo pnpm + Turborepo: `apps/web`, `packages/template-engine`, `packages/templates`, `packages/ui`, `packages/config`.
2. Next.js 15 + TS strict + Tailwind + ESLint + Prettier + Vitest + Playwright.
3. Postgres (Docker local, Neon en cloud) + Prisma con el esquema de DATABASE_SCHEMA.md + seed.
4. R2/S3 bucket + URLs prefirmadas; Resend; Stripe (modo test); Sentry; PostHog.
5. `next-intl` con `es`, `en`.
6. GitHub Actions (lint, typecheck, test, e2e) + entornos Vercel.

DoD: `pnpm dev` levanta todo; `pnpm test` verde; migración y seed aplicados; despliegue preview automático.

### Etapa 2 — Diseño y navegación (≈ 1 semana)

1. Tokens de diseño propios (UI_UX_SPEC §2) y librería `packages/ui`: Button, Chip, Swatch, SegmentedControl, Toggle, BottomSheet, Modal, Toast, PhoneFrame, RangeSlider, RepeaterList, MediaUploader, PhoneInput, ProgressRing, TourTooltip.
2. Layout marketing (landing mínima, legales, banner cookies con Consent Mode).
3. Shell del builder `/crear` con máquina de estados de pasos (`loading → wizard → reveal → gallery → editor → result → contact → checkout → published`) usando XState o reducer.
4. Storybook opcional.

DoD: navegación completa con datos mock entre todos los pasos; Lighthouse ≥ 90 en landing.

### Etapa 3 — Modelos de datos y backend (≈ 2 semanas)

1. `template-engine`: `InvitationDocSchema` (Zod) + `defaults` por idioma + `markdownLite` seguro + `deriveMonogram`, `deriveHashtag`, `buildIcs`.
2. Renderer de secciones (React server components → HTML string) con `data-field` para edición in-place; modos `edit|preview|public`.
3. Endpoints #1–#13, #15–#18, #20–#24, #35 con validación Zod, rate-limit (Upstash), honeypot.
4. Servicio de precios por mercado (BL-4) + detección geo.
5. Emails: borrador guardado, publicación (link + edición + panel), RSVP a pareja, confirmación a invitado, aviso de regalo.

DoD: tests unitarios de schema, precios, ICS, dedupe RSVP; contrato API documentado en OpenAPI (`/api/v1/openapi.json`).

### Etapa 4 — Funcionalidades principales (≈ 3 semanas)

1. Wizard + galería (filtro categoría, cambiar nombres) + reanudar borrador.
2. Editor: iframe preview + puente `postMessage` para edición in-place + barra de formato + undo/redo + panel de secciones + hojas de edición MVP + subidas de imágenes con encuadre.
3. Ver resultado con marca de agua; compartir preview (`navigator.share` + fallback copiar/WhatsApp).
4. Contacto + Stripe Checkout + webhook → publicación → pantalla "¡Su invitación está en línea!".
5. Página pública `/i/[slug]` con sobre, música, secciones, RSVP, agenda, regalos.
6. Panel: magic link, resumen, RSVPs, XLSX, regalos, editar.

DoD: AT-01…AT-21, AT-23, AT-29 en verde (e2e). **← Release MVP**

### Etapa 5 — Integraciones (≈ 2 semanas)

1. PayPal Orders v2 y MercadoPago Checkout Pro (adaptadores `PaymentProvider`), mercados AR/BR, conversión ARS.
2. Google Maps Embed + deep links; YouTube IFrame API; subida MP3.
3. WhatsApp: `wa.me` para RSVP canal WhatsApp y compartir; después Cloud API (plantillas: "nueva confirmación", "tu link está listo").
4. Facturación (datos fiscales en Order + generación PDF o integración con software contable).
5. Dominios propios (API de registrador + Vercel Domains).

DoD: pagos de prueba en los 3 proveedores; AT-14, AT-15, AT-26 verdes.

### Etapa 6 — Funcionalidades avanzadas (≈ 3–4 semanas)

1. Catálogo completo (objetivo ≥ 30 plantillas propias), filtro color, vistas, favoritos, reveal con recomendación por estilo.
2. Banco de animaciones de entrada, vídeo portada, estilo por sección, adornos.
3. Secciones restantes (Canción/playlist, Lugar, Hoteles, Hashtag, Menú, Transporte) y preguntas propias (≤ 6).
4. Links por invitado, galería de invitados (subida pública, moderación, QR, ZIP, purga 30 d).
5. Organizador de mesas + página "¿En qué mesa estoy?" + cartel QR (add-on).
6. Códigos de descuento; diseño a medida (lead, seña, saldo, plantilla privada).
7. Checklist 0/6, tour, asistente IA (Claude API, RAG sobre FAQ) + "Hablar con una persona".
8. Partners (`?ref`, atribución 90 días, panel de partner, liquidación).
9. i18n IT + PT-BR.

DoD: AT-16, AT-22, AT-24, AT-25, AT-27, AT-28 verdes.

### Etapa 7 — Pruebas y validación (≈ 1–2 semanas, continuo)

1. Suite e2e completa (ACCEPTANCE_TESTS) en Chromium + WebKit móvil.
2. Pruebas de carga (k6) sobre `/i/[slug]` y RSVP.
3. Pruebas de seguridad: rate-limit, IDOR con `editKey` ajeno, XSS en markdown, subidas maliciosas.
4. Accesibilidad (axe) y rendimiento (Lighthouse CI).
5. Revisión legal (textos de consentimiento, precios tachados, DPA).

DoD: 0 bugs críticos/altos abiertos; métricas RNF cumplidas.

### Etapa 8 — Despliegue (≈ 3 días)

1. Producción en Vercel + Neon + R2 + Resend con dominio propio y SPF/DKIM/DMARC.
2. Webhooks de pago en producción; claves live; alertas Sentry.
3. Jobs programados activos (Inngest).
4. Backups diarios de Postgres (PITR) y política de retención de R2.
5. Runbook: incidencias de pago, reenvío de link, restauración de invitación.

DoD: smoke test en producción (crear → pagar con tarjeta real de bajo importe/reembolso → RSVP → panel).

---

## 5. Prompts sugeridos para Claude Code (uno por etapa)

1. *"Lee PRODUCT_ANALYSIS.md, TECHNICAL_ARCHITECTURE.md y DATABASE_SCHEMA.md. Crea el monorepo de la Etapa 1 exactamente como se describe en IMPLEMENTATION_ROADMAP.md §4 Etapa 1 y deja los tests en verde."*
2. *"Implementa `packages/template-engine` con el schema de BUSINESS_LOGIC.md BL-1 y las reglas BL-1.1…BL-1.12, con tests unitarios por regla."*
3. *"Implementa los endpoints #1–#13 de TECHNICAL_ARCHITECTURE.md §C.3 con validación Zod y tests de contrato."*
4. *"Construye el builder `/crear` (UI_UX_SPEC S-02…S-12) y haz pasar AT-01…AT-15."*
5. *"Construye la página pública y el panel MVP y haz pasar AT-17…AT-23 y AT-29."*

## 6. Dependencias críticas entre etapas

```
E1 → E2 → E3(template-engine) → E4(editor, pública) → MVP
                      E3(pagos Stripe) → E4(checkout)
E4 → E5 (otros pagos, WhatsApp, dominios) → E6 (avanzadas) → E7 → E8
Contenido: diseño de plantillas propias (paralelo desde E2; bloquea catálogo de E6)
```

## 7. Riesgos de planificación

- El **diseño de plantillas** (arte propio) es el cuello de botella: presupuestar diseñador/ilustrador o assets con licencia comercial.
- Aprobación de **WhatsApp Business API** (semanas).
- Cumplimiento fiscal multi-país (IVA UE OSS, AFIP, NF-e Brasil).
