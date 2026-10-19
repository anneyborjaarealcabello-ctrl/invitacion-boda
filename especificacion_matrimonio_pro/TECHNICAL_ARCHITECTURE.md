# TECHNICAL_ARCHITECTURE.md — Arquitectura técnica

## A. Tecnologías VERIFICADAS en el producto original

Obtenidas solo de forma legítima: rutas y scripts que el navegador descarga, peticiones de red de la propia sesión, endpoints públicos de solo lectura y políticas legales.

| Área | Evidencia | Hallazgo |
|---|---|---|
| Backend | Rutas `/motor/*.php`, `/enviar.php` | **PHP** (endpoints JSON por archivo) |
| Render de plantillas | POST `/motor/previsualizar.php?modo=editar&sentinelas=1` → HTML inyectado en `<iframe srcdoc>` | **Render server-side de la invitación**; el editor es un iframe |
| Frontend app | Scripts inline + `/motor/tel.js`, `/motor/crear/inplace.js`, `/assets/analytics.js` | **JavaScript vanilla** en una sola página `/crear/` con "pasos" (`.paso.activo`); sin framework SPA detectado |
| i18n | Diccionarios inline con 4 variantes separadas por `|` y atributos `data-ihtml-it/pt/en` | Traducciones embebidas en cliente |
| Persistencia cliente | localStorage: `mp_draft`, `mpNombres`, `mpFecha`, `mpPref`, `mp_favs`, `galVista`, `mpTourVisto`, `mp_vid`, `mp_gclid`, `mp_ref`, `mp_utm`, `mp_fbclid`, `mp_lang`, `mp_cookie_consent`, `mp_nombre` | Borrador y preferencias locales |
| Ficheros subidos | `/motor/uploads/img-YYYYMMDD-HHMMSS-hash.png`, assets por plantilla `/assets/<tpl>/*.webp` | Almacenamiento en el mismo servidor |
| Panel | `/panel/` formularios POST con `csrf` | Server-rendered + CSRF |
| Hosting/email | Política de privacidad | **Hostinger** (web + correo, UE); SMTP transaccional no nombrado |
| Pagos | DOM del paso de pago + privacidad | **Stripe**, **PayPal**, **MercadoPago** |
| Música/vídeo | `youtube.com/iframe_api` en la invitación | **YouTube IFrame API** |
| Mapas | Privacidad + botones "Abrir en Google Maps" | **Google Maps** (embed) |
| Tipografías | Lista de fuentes | **Google Fonts** |
| QR | Privacidad | **goqr.me / QR Server API** |
| IA | Privacidad | **Anthropic** (chat de diseño "Lule", asistente WhatsApp "Claudia", blog, asistente de ayuda `soporte.php`) |
| Mensajería | Privacidad | **WhatsApp Business (Meta)** |
| Analítica | `/motor/evento.php`, `/assets/analytics.js` | Analítica propia; **Google Ads/GA4** y **Meta Pixel** solo con consentimiento |
| PWA | Política de cookies | Service worker |
| Antispam | Campo `website` oculto | Honeypot |

### Endpoints observados en el código cliente

| Endpoint | Método | Uso (observado/inferido) |
|---|---|---|
| `/motor/orden.php` | GET | Orden del catálogo, plantillas ocultas y privadas ✔ |
| `/motor/precios.php` | GET | Precios por moneda y mercado ✔ |
| `/motor/contador.php` | GET | Contador de parejas ✔ |
| `/motor/entradas.php` | GET | Catálogo de animaciones de entrada (sobres) por plantilla |
| `/motor/ornamentos.php?tpl=` / `adornos.php` | GET | Adornos/separadores por plantilla |
| `/motor/defaults.php` | GET | Contenido por defecto de plantilla |
| `/motor/cargar.php` | GET/POST | Cargar borrador por slug+clave [I] |
| `/motor/previsualizar.php` | POST | Render HTML de la invitación (modo editar/preview) ✔ |
| `/motor/guardar.php` | POST JSON | Crear/actualizar borrador → `{ok, slug, clave, link, link_edicion, estado, ediciones_restantes, ilimitadas}` |
| `/motor/subir-foto.php`, `subir-audio.php`, `subir-video.php` | POST multipart | Subidas |
| `/motor/codigo.php` | POST `{slug, clave, codigo}` | Validar código de descuento |
| `/motor/pagar.php`, `checkout-stripe.php`, `checkout-paypal.php`, `checkout-mp.php`, `confirmar-pago.php` | POST | Pago |
| `/motor/dominio.php?n1&n2`, `dominio-pedido.php` | GET/POST | Dominio propio |
| `/motor/amedida.php` | POST | Lead diseño a medida |
| `/motor/soporte.php` | POST | Asistente IA de ayuda |
| `/motor/regalos.php` | POST `{a:"aviso"|"lista", …}` | Mesa de regalos |
| `/motor/playlist.php` | POST `{a:"tema", …}` | Playlist |
| `/motor/recuerdos.php?slug=` | GET | Galería de invitados |
| `/motor/guardar-plantilla.php` | POST | Herramienta interna de plantillas |
| `/motor/evento.php` | POST | Analítica |
| `/motor/demo.php` | GET | Invitación demo |
| `/enviar.php` | POST FormData | RSVP |

## B. Tecnologías INFERIDAS (no verificadas)

| Área | Hipótesis | Cómo validarla |
|---|---|---|
| Base de datos | MySQL/MariaDB (habitual en Hostinger + PHP) o almacenamiento en ficheros JSON por slug | No verificable sin acceso; irrelevante para nuestra implementación |
| Email | SMTP de Hostinger o proveedor transaccional | Cabeceras de un email real recibido |
| Geolocalización de mercado | IP → país (cabecera CDN o servicio GeoIP) | Probar con VPN desde AR/BR/US |
| Plantillas | HTML/CSS por plantilla con "sentinelas" que marcan nodos editables | Inspeccionar `data-*` en el iframe del editor |
| Cron | Borrado de borradores, fotos a 30 días, avisos por email | Recibir email de aviso |

## C. Arquitectura RECOMENDADA para nuestra implementación

### C.1 Visión general

```
┌──────────────────────────────────────────────────────────────────────┐
│ Next.js 15 (App Router, TypeScript)  — desplegado en Vercel          │
│  ├─ (marketing)  landing, precios, blog (MDX), legales — SSG/ISR     │
│  ├─ (builder)    /crear  — Client Components + Zustand (estado D)    │
│  ├─ (panel)      /panel  — Server Components + Server Actions        │
│  ├─ (public)     /i/[slug] — SSR/ISR de la invitación (render puro)  │
│  └─ /api/*       Route Handlers (REST JSON) + webhooks               │
├──────────────────────────────────────────────────────────────────────┤
│ packages/template-engine  — schema Zod de D + renderer React→HTML    │
│ packages/templates        — plantillas (tokens, layout, assets)      │
├──────────────────────────────────────────────────────────────────────┤
│ PostgreSQL (Neon/Supabase) + Prisma │ Cloudflare R2 (S3) + imgproxy  │
│ Stripe (+ PayPal, MercadoPago adapters) │ Resend (email)             │
│ WhatsApp Cloud API │ Upstash Redis (rate limit, colas ligeras)       │
│ Inngest/Trigger.dev (jobs) │ Anthropic API (asistente) │ Sentry      │
└──────────────────────────────────────────────────────────────────────┘
```

### C.2 Decisiones clave

| Tema | Decisión | Motivo |
|---|---|---|
| Frontend | Next.js + React + Tailwind + Radix UI | SSR para invitación pública (SEO/OG), componentes accesibles |
| Estado del editor | Zustand + `immer` + historial (undo/redo con parches) | Undo/redo barato y preciso |
| Motor de plantillas | **Un único esquema `InvitationDoc` (Zod)**; cada plantilla = `TemplateManifest` (tokens de color, fuentes, entrada, adornos, CSS) + componentes de sección parametrizables | Cambiar plantilla sin perder datos (BL-1) |
| Preview en editor | Iframe con el mismo renderer que la página pública, comunicación `postMessage` para edición in-place (nodos con `data-field="saludo.texto"`) | Fidelidad 1:1, aislamiento CSS |
| Render público | `/i/[slug]` SSR con caché ISR invalidada al guardar/publicar | Rápido en móvil |
| Marca de agua | Render del modo `preview` con overlay + `noindex`; el HTML público solo existe si `status=published` | Muro de pago |
| Auth pareja | (1) Token de edición `edit_key` (128 bits) en link mágico; (2) tras pago, acceso al panel con email + magic link (sin contraseña) o contraseña opcional | Equivale a slug+clave sin fricción |
| Auth admin | Auth.js con proveedor Google + rol admin | Backoffice |
| Pagos | Interfaz `PaymentProvider` con implementaciones Stripe Checkout, PayPal Orders v2, MercadoPago Checkout Pro; webhooks idempotentes | Multi-mercado |
| Precios | Tabla `price_list` por mercado/moneda; detección mercado por `x-vercel-ip-country` con fallback a idioma | BL-4 |
| Media | Subida directa a R2 con URL prefirmada; post-proceso a WebP (sharp) y vídeo validado (ffprobe) en job | Escalabilidad |
| Música | YouTube IFrame API + `<audio>` para MP3 propios; biblioteca con licencias libres propias | Licencias |
| Mapas | Google Maps Embed API (sin coste por carga) + deep link "Cómo llegar" | Coste |
| Calendario | Generar `.ics` (RFC 5545, VALARM −1 día) + link Google Calendar | BL-1.8 |
| QR | Librería local (`qrcode`) — sin enviar URLs a terceros | Privacidad |
| Email | Resend + React Email; plantillas localizadas | DX |
| WhatsApp | Fase 1: links `wa.me` (sin API). Fase 2: WhatsApp Cloud API con plantillas aprobadas para notificar RSVP y enviar link | Coste/aprobación Meta |
| IA | Claude API para asistente de ayuda (RAG sobre FAQ) y "sugerir guía de montos"; nunca toma acciones | Opcional |
| i18n | `next-intl`, mensajes en JSON por idioma (es, it, pt-BR, en) | Mantenibilidad |
| Analítica | PostHog (self/EU) o Plausible; GA4/Meta Pixel con Consent Mode v2 | RGPD |
| Jobs | Inngest: limpieza borradores, borrado galería +30 d, expiración +12 m, recordatorios, liquidación partners | BL-14 |
| Observabilidad | Sentry + logs estructurados | |

### C.3 Contratos de API (REST JSON, prefijo `/api/v1`)

Autenticación: `Authorization: EditKey <edit_key>` para borradores; cookie de sesión para panel; endpoints públicos con rate-limit + honeypot + Turnstile opcional.

| # | Método y ruta | Auth | Request | Response 200 | Errores |
|---|---|---|---|---|---|
| 1 | `GET /templates` | — | `?lang` | `{templates:[{id,name,desc,categories[],colors[],order,hidden,private}]}` | — |
| 2 | `GET /templates/:id/defaults` | — | `?lang` | `InvitationDoc` por defecto | 404 |
| 3 | `GET /pricing` | — | (geo) | `{market, currency, chargeCurrency, prices:{invitation, strike, domain, custom, customDeposit, customBalance, tables, tablesXl, tablesUpgrade}, formatted:{…}}` | — |
| 4 | `POST /render` | — | `{templateId, doc, mode:"edit"|"preview", guest?}` | `text/html` | 400 schema |
| 5 | `POST /invitations` | — | `{templateId, doc, contact:{email, whatsapp?, marketingOptIn}, consents:{privacy:true, immediateExecution:true}, attribution:{ref?, gclid?, fbclid?, utm?}}` | `{id, slug, editKey, editUrl, status:"draft"}` | 400 email/consent, 429 |
| 6 | `GET /invitations/:slug` | EditKey | — | `{slug, templateId, doc, status, editsRemaining, unlimited}` | 401, 404 |
| 7 | `PUT /invitations/:slug` | EditKey | `{templateId, doc, version}` | `{ok, version}` | 409 versión, 422 schema |
| 8 | `POST /invitations/:slug/share-preview` | EditKey | `{email?}` | `{previewUrl}` | |
| 9 | `POST /uploads/sign` | EditKey | `{kind:"image"|"audio"|"video"|"logo"|"qr", mime, size}` | `{uploadUrl, assetId}` | 413 tamaño, 415 tipo |
| 10 | `POST /uploads/:assetId/complete` | EditKey | — | `{url, width?, height?, duration?}` | 422 vídeo > 40 s |
| 11 | `POST /promo/validate` | EditKey | `{slug, code}` | `{valid, discount, total, formattedTotal}` | 404, 410 caducado, 409 usado |
| 12 | `POST /checkout` | EditKey | `{slug, product:"invitation"|"domain"|"tables"|"tables_xl"|"tables_upgrade"|"custom_deposit"|"custom_balance", provider:"stripe"|"paypal"|"mercadopago", code?, invoice?}` | `{redirectUrl}` o `{clientSecret}` | 409 ya pagado |
| 13 | `POST /webhooks/stripe` · `/webhooks/paypal` · `/webhooks/mercadopago` | firma | evento | 200 | idempotente por `event_id` |
| 14 | `GET /domains/suggest` | EditKey | `?n1&n2` | `{suggestions:[{domain, available, price}]}` | |
| 15 | `POST /public/:slug/rsvp` | público | `{name, email?, attending, dietary?, song?, companions?:[{name, child:boolean}], answers?:{qId:value}, guestToken?, website:""}` | `{ok, whatsappUrl?}` | 400, 409 cerrado, 429 |
| 16 | `POST /public/:slug/gifts/notice` | público | `{itemId, name, message?, transferDone:true, website:""}` | `{ok}` | 400 |
| 17 | `GET /public/:slug/gifts/stats` | público | — | `{items:{id:count}, mostChosen?:id}` | |
| 18 | `POST /public/:slug/playlist` | público | `{name, song, website:""}` | `{ok}` | 400 |
| 19 | `POST /public/:slug/memories/sign` | público (galería activa) | `{mime, size}` | `{uploadUrl, id}` | 403 desactivada, 410 expirada |
| 20 | `GET /public/:slug/ics` | público | — | `text/calendar` | |
| 21 | `POST /auth/magic-link` | — | `{email}` | `{ok}` (siempre) | 429 |
| 22 | `GET /panel/:slug/summary` | sesión | — | `{daysLeft, confirmed:{people, adults, children, no}, visits, status, publicUrl}` | |
| 23 | `GET /panel/:slug/rsvps` | sesión | `?attending&q&page` | `{items:[…], total}` | |
| 24 | `GET /panel/:slug/rsvps.xlsx` | sesión | — | XLSX | |
| 25 | `POST /panel/:slug/guest-links` | sesión | `{label, seats}` | `{token, url}` | |
| 26 | `GET/PATCH/DELETE /panel/:slug/memories` | sesión | `{enabled}` / `{id}` | lista / ok | |
| 27 | `POST /panel/:slug/memories/zip` | sesión | — | `{jobId}` → email/descarga | |
| 28 | `GET /panel/:slug/gifts` · `/playlist` | sesión | — | listas | |
| 29 | `CRUD /panel/:slug/tables` | sesión + add-on | `{tables:[{name, capacity, guests:[rsvpId]}]}` | ok | 402 sin add-on |
| 30 | `GET /public/:slug/table?name=` | público + add-on | — | `{name, table}` | 404 |
| 31 | `PATCH /panel/:slug/settings` | sesión | `{rsvpChannel, notifyEmail, notifyWhatsapp, guestEmailText}` | ok | |
| 32 | `POST /support/chat` | — | `{messages:[…], lang}` | stream de texto | 429 |
| 33 | `POST /custom-design/leads` | — | `{styles[], email?, whatsapp?, notes?}` | `{ok}` | |
| 34 | `POST /partners` · `GET /partners/me` | — / sesión partner | registro / métricas | `{refCode}` | |
| 35 | `GET /stats/couples-count` | — | — | `{count}` | |

### C.4 Componentes frontend (árbol)

```
app/
 (marketing)/page.tsx            Hero, Steps, FeatureGrid, PanelMockup, EnvelopeShowcase, Comparison,
                                 Reviews, PricingCards, Faq, BlogTeaser, Footer, CookieBanner
 crear/page.tsx                  BuilderShell (Header + StepDots + LangSelect + HelpButton)
   ├─ LoadingScreen
   ├─ Wizard (NamesStep, DateStep, StyleStep)
   ├─ Reveal (PhoneFrame, RevealActions)
   ├─ Gallery (NamesChip, CategoryChips, ColorSwatches, ViewModeSwitch, TemplateGrid/Carousel, LoadMore, CustomDesignCta)
   ├─ Editor
   │   ├─ Toolbar (ChangeTemplate, Hint, ProgressRing, UndoRedo, SeeResult)
   │   ├─ SectionsPanel (GlobalRows, SectionRow[], MobileDrawer)
   │   ├─ Canvas (PhoneFrame > PreviewIframe + InlineTextToolbar bridge)
   │   ├─ EditSheet (BottomSheet > SectionForm[sectionId] > SectionStyleBlock)
   │   └─ Tour
   ├─ ResultView (WatermarkOverlay, ShareWithPartnerModal, PublishButton)
   ├─ ContactModal → CheckoutStep (PriceBlock, Benefits, Reviews, PromoCode, InvoiceForm, PayButtons)
   └─ PublishedStep (LinkCopy, WhatsAppShare, DomainUpsell, EditLink)
 i/[slug]/page.tsx               InvitationRenderer (EnvelopeIntro, MusicGate, NavBar, Section[...], Footer)
 panel/…                         Login, Dashboard, Rsvps, GuestLinks, Gifts, Memories, Playlist, Tables, Settings
packages/template-engine         schema.ts, defaults/, render.tsx, sections/*.tsx, tokens.ts, markdown-lite.ts
```

### C.5 Seguridad

- `edit_key` aleatorio 128 bits, almacenado **hasheado** (SHA-256); nunca en logs; comparación en tiempo constante.
- Rate limiting por IP y por slug en endpoints públicos (RSVP 10/min, playlist 10/min, subidas 30/h).
- Honeypot + (opcional) Cloudflare Turnstile invisible en RSVP y regalos.
- Sanitización estricta del markdown ligero (sin HTML); CSP en la invitación pública (YouTube, Maps, fuentes).
- Validar tipo MIME real de subidas (magic bytes), límite de tamaño, escaneo opcional.
- Webhooks: verificación de firma, idempotencia.
- RGPD: DPA (pareja responsable / plataforma encargada), cifrado en reposo de datos de salud (alergias) y datos bancarios mostrados; exportación y borrado a petición; retenciones automáticas.
- Invitación pública con `noindex` por defecto (opción de indexar).

### C.6 Escalabilidad y rendimiento

- Página pública: HTML cacheado en CDN (ISR) → miles de visitas concurrentes el día del envío masivo por WhatsApp.
- Imágenes responsivas WebP/AVIF con `srcset`; vídeo portada ≤ 20 MB, `preload="metadata"`.
- Objetivo: LCP < 2,5 s en 4G; editor interactivo < 3 s (el original tarda ~10–15 s en la carga inicial: oportunidad de mejora).
- Base de datos: el documento `doc` en `jsonb` con versión; RSVPs y archivos en tablas propias (alto volumen).

### C.7 Despliegue

- Entornos: `dev` (local + Docker Postgres), `staging` (Vercel preview + Neon branch, Stripe test), `prod`.
- CI: GitHub Actions → lint, typecheck, unit (Vitest), e2e (Playwright) → deploy Vercel.
- Migraciones Prisma en pipeline; seeds de plantillas y precios.
- Dominios: `app.<marca>` (builder/panel), `<marca>` (marketing + invitaciones `/<slug>`), dominios propios vía Vercel Domains API.
