# DEVELOPMENT_PROGRESS.md

> Estado **real** del trabajo. Una funcionalidad solo se marca ✅ cuando tiene pruebas automáticas en verde.
> Leyenda: ✅ terminada y probada · 🟡 en curso · ⏸ bloqueada · ⬜ pendiente.
> Plan de referencia: [docs/ARQUITECTURA_Y_PLAN.md](docs/ARQUITECTURA_Y_PLAN.md).

## Última actualización: 20/10/2026

### Entorno local

| Herramienta | Versión | Nota |
|---|---|---|
| Node.js | 24.20.0 (LTS de winget) | `engines: >=22`; CI usa 22 |
| pnpm | 10.18.0 | Instalado globalmente con npm |
| Git | 2.55.0 | Rama `main`, sin remoto (D-11) |
| PostgreSQL | 16.14 (paquete npm `embedded-postgres`, fijado) | D-2 resuelta: sin instalación en el sistema |
| Navegador e2e | Microsoft Edge del sistema (`channel: "msedge"`) | Sin descargar binarios de Playwright |

### Cómo arrancar el entorno local

**Forma sencilla (una sola terminal de Git Bash):** `bash iniciar.sh` en la carpeta del proyecto. Arranca la base de datos, aplica migraciones y datos ficticios y arranca `pnpm dev` (vía corepack) en http://localhost:3000. Ctrl+C lo para todo (base de datos con `pg_ctl stop` y procesos node/postgres de esta carpeta).

Forma detallada:

```bash
pnpm install
pnpm db:start
```

`pnpm db:start` deja PostgreSQL en primer plano (Ctrl+C para parar). En otra terminal:

```bash
pnpm --filter @inv/db migrate:deploy
pnpm db:seed
pnpm dev
```

Acceso al panel en desarrollo: en `/acceso`, usar `dev-pareja-a@example.test` o `dev-pareja-b@example.test`; el correo con el enlace queda en `apps/web/.dev-mail/` (no se envía nada).

Pruebas: `pnpm test` (unitarias) · `pnpm test:int` (integración, requiere `db:start`) · `pnpm --filter @inv/web build` y luego `pnpm test:e2e` (requiere `db:start`, migración y seed).

`.env` en la raíz con secretos aleatorios, ignorado por Git (`.env.example` documenta las variables). Datos de la BD en `packages/db/.dev-pgdata/` (ignorado).

### Verificaciones ejecutadas (20/10/2026, Fase 5 · Etapa A — sin commit, base `7e09f0f`)

| Comando | Resultado |
|---|---|
| `pnpm lint` / `pnpm typecheck` (`--force`) | ✅ 8/8 tareas, 0 errores |
| `pnpm test` | ✅ **324 pruebas** (97 template-engine + 36 templates + 191 web) |
| `pnpm test:int` | ✅ **56 pruebas** (5 BD + 51 web): incluye límite de fotos, galería protegida en la limpieza y borrador guardado con la forma de la Fase 4 |
| `pnpm --filter @inv/web build` | ✅ |
| `pnpm test:e2e` (Playwright + Edge, escritorio y móvil) | ✅ **132 pruebas** = 104 anteriores + 24 de la Etapa A (`editor-phase5.spec.ts`) + 4 de accesibilidad (`a11y.spec.ts`). Repetidas completas sobre la BD ya convertida a UTF-8 |
| axe-core en e2e (`@axe-core/playwright`, WCAG 2.1 A/AA) | ✅ 0 infracciones: inicio, `/crear`, panel de secciones y 8 hojas (fecha, cuenta atrás, galería, regalos, agenda, confirmación, música, pie), escritorio y móvil |
| Comprobación manual en `pnpm dev` (navegador) | ✅ añadir sección, cambio de diseño y recarga: autoguardado «Guardado», persistencia, sin aviso de recuperación. Tras convertir la BD: regalo «🥂 Cena en Łódź 🍝» guardado por autoguardado y conservado al recargar |
| Migraciones | ✅ ninguna; `schema.prisma` sin cambios |

### Verificaciones ejecutadas (19/10/2026, cierre de la Fase 4 — repetidas completas justo antes del commit; base `cca3d3a`)

| Comando | Resultado |
|---|---|
| `pnpm lint` | ✅ 4/4 paquetes, 0 errores, 0 avisos |
| `pnpm typecheck` | ✅ 4/4 paquetes |
| `pnpm test` | ✅ 292 pruebas (77 template-engine + 35 templates + 180 web) |
| Cobertura `history.ts` (E-2) | ✅ 100 % sentencias, ramas, funciones y líneas (`@vitest/coverage-v8`) |
| Cobertura `autosave.ts` | 97,9 % líneas · 84,3 % ramas |
| `pnpm test:int` | ✅ 53 pruebas (5 BD + 48 web: acceso por clave/cookie/sesión, puntos de control, conflictos, fotos) |
| `pnpm test:e2e` (Playwright + Edge) | ✅ **104 pruebas** (52 escenarios × escritorio y móvil), 0 clics forzados |
| `pnpm build` | ✅ código de salida 0 ⚠ respaldo WASM (INC-1). `/editar/[slug]`: 14,2 kB propios, 161 kB JS inicial |
| `audit:a11y:editor` (axe-core, WCAG 2.1 A/AA) | ✅ 0 infracciones en 28 auditorías (editor, 8 hojas, descarte, contraste, conflicto; escritorio y móvil) |
| `perf:editor` (RF-04, Pixel 7, CPU ×4, 20 cambios) | ✅ mediana 25 ms · p95 40 ms · máx. 53 ms (límite: 300 ms) |
| Lighthouse 13.5.0 `/editar` | ✅ móvil 95 / 100 / 100 · escritorio 100 / 100 / 100 (rend. / accesib. / buenas prácticas) · 0 terceros |
| Migraciones | ✅ ninguna nueva; `schema.prisma` sin cambios |
| Prueba aislada de `sharp` (paso 4.0) | ✅ 0.34.5 nativo carga (también desde la ruta del proyecto); WASM no necesario |

### Verificaciones ejecutadas (19/10/2026, auditoría de la Fase 3 — sin commit, base `99232bf`)

| Comando | Resultado |
|---|---|
| `pnpm lint` | ✅ 4/4 paquetes, 0 errores, 0 avisos |
| `pnpm typecheck` | ✅ 4/4 paquetes |
| `pnpm test` | ✅ 200 pruebas (77 template-engine + 32 templates + 91 web) |
| Cobertura template-engine | ✅ 99,3 % líneas · 95,3 % ramas (umbral RNF-10: 70 %) |
| `pnpm db:test` | ✅ 5 pruebas de integración (PostgreSQL real) |
| `pnpm --filter @inv/web test:int` | ✅ 32 pruebas de integración (acceso/AT-23, borradores, INC-9, A-5, catálogo) |
| `pnpm test:e2e` (Playwright + Edge) | ✅ 46 pruebas (23 escenarios × escritorio y móvil), 0 clics forzados; 3 ejecuciones en verde en esta fase |
| `pnpm --filter @inv/web build` | ✅ código de salida 0 ⚠ respaldo WASM (INC-1). `/crear`: 152 kB JS inicial (antes 143 kB) |
| Migraciones (4) | ✅ `migrate status`: al día; `migrate diff` BD ↔ esquema: sin diferencias (la Fase 3 no añade migraciones) |
| `pnpm --filter @inv/db templates:sync` | ✅ idempotente: 4 sin cambios |
| Archivos sensibles pendientes en Git | ✅ 49 archivos revisados: sin `.env`, secretos, tokens, correos de desarrollo, informes ni datos de BD |
| Lighthouse 13.5.0 (Edge, build de producción) | ✅ ver "Auditoría de la Fase 3" |
| `pnpm --filter @inv/web audit:a11y` (axe-core 4.14, WCAG 2.1 A/AA) | ✅ 0 infracciones en 16 auditorías (8 pasos × escritorio y móvil) |
| `pnpm --filter @inv/web perf:gallery` | ✅ galería en 255 ms (escritorio) / 406 ms (móvil, CPU ×4); 0 peticiones a terceros |

## Fase 1 · Configuración, arquitectura, autenticación y BD — ✅

| Tarea | Estado | Evidencia |
|---|---|---|
| Monorepo pnpm + Turborepo + TS strict compartido | ✅ | `package.json`, `turbo.json`, `packages/config` |
| `InvitationDoc` (Zod) + reglas BL-1.x + markdown seguro + .ics | ✅ | template-engine (77 pruebas) |
| Validación estricta de fecha (corrige C-4) + días hasta el evento en su zona horaria | ✅ | `date.test.ts` (17) |
| Contrato de errores, entorno validado (`APP_ENV` ≠ `NODE_ENV`), `editKey`, slugs | ✅ | `errors`, `env`, `edit-key`, `slug` tests |
| Esquema Prisma MVP, migración, seed de desarrollo (2 parejas `dev-*@example.test`) | ✅ | `db.test.ts` (5) |
| **Auth.js v5 con enlace mágico** (adaptador Prisma, sesiones en BD, token de un solo uso, 15 min) | ✅ | `magic-link.test.ts` (6) + e2e |
| Sin enumeración de cuentas: mismo resultado para emails desconocidos, sin correo | ✅ | `magic-link.test.ts` + e2e |
| Vinculación `User` ↔ `Couple` idempotente y sin reasignación | ✅ | `access.int.test.ts` |
| Límite de solicitudes de enlace (10/15 min por IP, 3/15 min por email) | ✅ | `rate-limit.test.ts` (4) |
| Correo del enlace en es/en según el idioma de la página | ✅ | `magic-link.test.ts` + e2e en inglés |
| **Panel protegido** `/[locale]/panel`: redirección sin sesión; listado solo propio | ✅ | e2e + `access.int.test.ts` |
| Resumen `/[locale]/panel/[slug]` y API `GET /api/v1/panel/:slug/summary` (endpoint #22) | ✅ | `panel.test.ts` (5) + e2e |
| **AT-23**: otra pareja → 403 (página y API); inexistente → 404; sin sesión → 401 (API) / redirección (página) | ✅ | e2e + integración |
| Cierre de sesión | ✅ | e2e |
| **Playwright** con pruebas de humo (arranque, rutas es/en, acceso, panel, denegación, sin errores JS) | ✅ | `tests/e2e/smoke.spec.ts` |
| CI GitHub Actions | 🟡 | Escrito; no ejecutado (sin remoto, D-11). No incluye aún integración ni e2e (requieren BD en CI) |

### Criterios de aceptación de la Fase 1

| ID | Alcance verificado | Estado |
|---|---|---|
| AT-23 | Acceso con enlace mágico, "N confirmados" con 7 sí / 3 no, estado del borrador, 403 a otra pareja | ✅ parcial: falta el XLSX (Fase 10) y el estado "Publicada y activa" (Fase 7) |

## Fase 2 · Creación inicial — ✅

| Tarea | Estado | Evidencia |
|---|---|---|
| `packages/templates`: catálogo **provisional** 4 composiciones × 2 paletas (`dev-*`, `isDevData`), contraste AA validado | ✅ | `templates/index.test.ts` (8) |
| Migraciones: `Invitation.paletteId` (con relleno de filas existentes) y `Invitation.clientRef` único | ✅ | migraciones `…120000`, `…130000`; sin drift |
| Máquina de estados del wizard (nombres → fecha → estilo → guardar), pura | ✅ | `wizard.test.ts` (18) |
| Paso Nombres: obligatorios, recorte, máx. 40, errores específicos, atrás/continuar | ✅ | unit + e2e (AT-02) |
| Paso Fecha: validación C-4, "Todavía no tenemos fecha", zona IANA del navegador editable | ✅ | unit + e2e (AT-03) |
| Paso Estilo: 8 estilos opcionales que ordenan las propuestas; composición + paleta; el doc no cambia al cambiar de estilo | ✅ | unit (RF-03/AT-05) + e2e |
| Borrador local versionado y validado, caducidad 30 días, sin secretos, tolerante a fallos de almacenamiento | ✅ | `draft.test.ts` (10) + e2e |
| Modal "Reanudar / Empezar de nuevo" (conserva nombres) | ✅ | e2e (AT-11) |
| `POST /api/v1/invitations` (#5): Zod, pareja, consentimiento con versión de texto, slug único, `editKey` 128 bits (solo hash), versión 1, auditoría, correo con enlace privado, idempotencia por `clientRef` (409 DUPLICATE) | ✅ | `invitations.int.test.ts` + e2e |
| `GET /api/v1/invitations/:slug` (#6) con `Authorization: EditKey` | ✅ | int + e2e |
| `PUT /api/v1/invitations/:slug` (#7) con `docVersion` → 409 en conflicto, historial de versiones | ✅ | int + e2e (dos "dispositivos") |
| Enlace privado de edición: clave en el fragmento `#k=`, se borra de la barra al abrir; abre el borrador en otro dispositivo | ✅ | e2e (AT-11 servidor) |
| Integración con Fase 1: tras **verificar su email** (INC-9), la pareja entra al panel con enlace mágico y ve su borrador | ✅ | int + e2e (es/en) |
| Rate-limit: creación 20/h por IP; lectura/edición 120/10 min por IP | ✅ | código; limitador probado en unit |

### Criterios de aceptación de la Fase 2

| ID | Alcance verificado | Estado |
|---|---|---|
| AT-01 | Nombres en todas las propuestas (8) y en `localStorage`. *Alcance Fase 2: propuestas del catálogo provisional; la galería y el "reveal" son Fase 3* | ✅ |
| AT-02 | Segundo nombre vacío ⇒ no avanza (botón `aria-disabled` + mensaje); 41 caracteres ⇒ 40 | ✅ |
| AT-03 | 0027-06-26 ⇒ "Introduce una fecha válida…" y no se guarda (cliente y servidor); 2027-09-18 llega al doc | ✅ (la cuenta regresiva de la preview es Fase 4/8) |
| AT-11 | Reanudar, empezar de nuevo conservando nombres, y abrir el borrador del servidor en otro dispositivo | ✅ |

### Decisiones de la Fase 2 [P]

- El consentimiento para **guardar** el borrador es solo el de privacidad; el de inicio inmediato/pérdida del desistimiento se pide al **pagar** (S-10, Fase 7).
- `GET/PUT` con clave incorrecta o slug inexistente devuelven el mismo 404 (no confirman qué slugs existen). Sin cabecera `EditKey` ⇒ 401.
- AT-02 dice "botón deshabilitado": se usa `aria-disabled` (se anuncia como deshabilitado y no avanza) para que, al pulsarlo, la persona vea qué falta.
- La paleta se guarda en `Invitation.paletteId`, fuera del documento, igual que `templateId` (RF-03).
- La clave de edición solo vive en memoria; al recargar, para guardar cambios hay que volver a abrir el enlace del correo (mensaje explícito).

## Auditoría técnica previa al commit (19/10/2026)

| # | Criticidad | Hallazgo | Corrección | Prueba |
|---|---|---|---|---|
| A-1 | Alta | La casilla de privacidad citaba una "política provisional" inexistente y había opt-in de marketing sin marca (D-3) | Consentimiento de finalidad concreta; política solo enlazada si `PRIVACY_POLICY_URL` (obligatoria en producción); aviso explícito en desarrollo; casilla de marketing retirada; `textVersion = draft-email-consent-v1\|policy:<versión\|none>` | `env.test.ts`, `invitations.int.test.ts`, e2e |
| A-2 | Media | Enlace mágico construido con Host/X-Forwarded-Host (con `trustHost`): detrás de ciertos proxys permitiría enviar un token válido hacia un dominio ajeno. No explotable con `next start` (sonda HTTP en bruto) | `AUTH_URL` fijado a `APP_URL`; no se envía ningún enlace cuyo origen difiera de `APP_URL` | `magic-link.test.ts`, `security.spec.ts` |
| A-3 | Media | Botón "Continuar" con `aria-disabled` pero activo: señal contradictoria para lectores de pantalla; las pruebas lo ocultaban con clics forzados | `disabled` real + motivo asociado (`aria-describedby`) + errores al salir del campo; sin clics forzados en e2e | e2e AT-02/AT-03 |
| A-8 (INC-9) | Media | Un tercero podía insertar borradores en el panel de otra pareja usando su email | Verificación de titularidad con token de un solo uso (ver "Cierre de la auditoría") | int + e2e |
| A-4 | Media | `POST /invitations` envía correo a cualquier dirección; límite solo por IP (falsificable vía `X-Forwarded-For` sin proxy de confianza) | Límite adicional por destinatario (5/h) | código (limitador probado en unit) |
| A-5 | Baja | Plantilla del catálogo ausente en BD ⇒ error de clave foránea ⇒ 500 | Se traduce a `VALIDATION templateId` | `missing-template.int.test.ts` (HTTP real) |
| A-6 | Baja | `radiogroup` de estilos sin navegación con flechas ni tabulación única | Patrón WAI-ARIA (tabindex itinerante, flechas, Inicio/Fin) | e2e |
| A-7 | Baja | Al cargar el wizard, el foco saltaba del primer campo al título | Foco al título solo al cambiar de paso | e2e A-7 (escritorio y móvil) |

### Cierre de la auditoría (INC-9, A-5, A-7)

**INC-9 — verificación de titularidad del email (resuelta).**

- `POST /api/v1/invitations` crea el borrador **sin pareja** (`coupleId = null`) y sin crear ni modificar ninguna `Couple`; devuelve el `editKey` (edición sin cuenta, igual que antes).
- Se crea un `EmailVerification`: token de 256 bits (solo se guarda su SHA-256), caducidad 24 h, un solo uso, con el consentimiento dado (versión de texto, fecha, IP hasheada). El token solo viaja en el correo, en el fragmento `#t=`.
- `/[locale]/verificar`: abrir el enlace no verifica; hay que pulsar "Confirmar" (POST, acción de servidor con límite 20/10 min por IP). La confirmación es atómica (`updateMany … usedAt = null AND expiresAt > now`): solo entonces se crea/reutiliza la pareja, se vincula el borrador (solo si no tenía pareja), se registra el `ConsentRecord` con la fecha original y se audita.
- Errores genéricos (inválido = caducado = usado); la respuesta de `POST` es idéntica exista o no la cuenta del email.
- Ataques que impide: insertar borradores en el panel de otra pareja escribiendo su email; convertir un email ajeno en cuenta con acceso al panel; reutilizar o adivinar tokens; consumir el token mediante escáneres de enlaces; carreras de doble confirmación.
- Pruebas: `invitations.int.test.ts` (titular verifica, tercero no inserta, caducado, reutilizado, simultáneo, borrador eliminado, idioma del correo), `email-verification.test.ts` (3), e2e en es y en (flujo completo, ataque con email de pareja existente, recuperación del borrador local antes de verificar, sin panel antes de verificar, token reutilizado y falso).
- Además: el formulario de verificación ahora reacciona a cambios del fragmento (`hashchange`).

**A-5 — prueba añadida.** `missing-template.int.test.ts` invoca el route handler real de `POST /api/v1/invitations` con una plantilla del catálogo eliminada temporalmente de la BD: 400, `{error:{code:"VALIDATION", fields:{templateId:"invalid_style"}}}`, `x-request-id`, sin detalles internos y sin registros parciales (invitación, verificación, pareja, log de correo). La plantilla se restaura desde su manifiesto.

**A-7 — prueba añadida.** e2e (escritorio y móvil): foco inicial en "Nombre 1"; Tab/Enter por teclado; al cambiar de paso (adelante y atrás) el foco pasa al título; Tab desde el título llega al primer control. Sin clics forzados.

**Infraestructura de pruebas.** `tests/e2e/fixtures.ts`: cada prueba simula una IP de cliente propia (cabecera `X-Forwarded-For`, rango de documentación) para que los limitadores reales por IP no se agoten entre pruebas. Tercera pareja de desarrollo `dev-pareja-c@example.test` para la prueba de INC-9.

**Archivos de este cierre.** Nuevos: `packages/db/prisma/migrations/20261019140000_email_verification/`, `apps/web/src/server/invitations/email-verification.ts` (+ `.test.ts`), `apps/web/app/[locale]/verificar/{page.tsx,verify-form.tsx,actions.ts}`, `apps/web/src/server/invitations/missing-template.int.test.ts`, `apps/web/tests/e2e/fixtures.ts`. Modificados: `schema.prisma`, `seed.ts`, `invitations.ts`, `invitations.int.test.ts`, `messages/{es,en}.json`, wizard (`api.ts`, `api.test.ts`, `create-wizard.tsx`, `steps.tsx`, sin `marketingOptIn`), specs e2e y `helpers.ts`.

Verificado sin cambios: sesiones en BD con cookies httpOnly/SameSite; tokens de un solo uso y 15 min; sin enumeración de cuentas; aislamiento 403/404/401; `editKey` solo hasheado y comparado en tiempo constante; 409 por `docVersion`; migraciones `paletteId` (NOT NULL, todas las filas válidas) y `clientRef` (único, nulos permitidos); `.env`, `.dev-mail`, `.dev-pgdata`, `test-results` y `.next` ignorados; ningún secreto en los 77 archivos pendientes.

## Fase 3 · Catálogo de plantillas y sistema de diseño — ✅ auditada (sin commit)

Alcance autorizado: catálogo provisional 4×2 (D-6 sigue abierta), reveal (F-014) y filtro por color (F-022) incluidos; favoritos, modos de vista y paginación fuera; fuentes auto-alojadas; wizard reestructurado; tokens neutros.

| Módulo | Estado | Evidencia |
|---|---|---|
| 3.1 Manifiesto v2: tokens con nombre, fuentes de lista cerrada, composiciones, adornos SVG propios, tema con overrides validados | ✅ | `templates/index.test.ts` (13): contraste AA sobre fondo y superficie, overrides maliciosos descartados |
| 3.2 Renderizador de solo lectura (tarjeta / completo) con unidades de contenedor | ✅ | `render.test.tsx` (18 + 8 snapshots): BL-1.1/1.2/1.4/1.9, XSS, medios solo https, AT-05 en todas las composiciones, jerarquía de encabezados |
| 3.3 `GET /api/v1/templates` (#1) + `templates:sync` idempotente + solo plantillas publicadas seleccionables | ✅ | `catalog.int.test.ts` (5) |
| 3.5 Wizard: estilo preferido → propuesta → galería → guardar; borrador v2 con migración v1→v2 | ✅ | `wizard.test.ts`, `draft.test.ts` (37) + e2e migración v1 |
| 3.4 / 3.6 Propuesta (F-014), galería (F-020), filtros estilo (F-021) y color (F-022), cambio de nombres (F-028), vista completa con paletas (F-027 en solo lectura) | ✅ | e2e AT-01, AT-04 (parcial autorizado), AT-05, F-028, teclado y foco |
| 3.7 Fuentes auto-alojadas (`@fontsource`, OFL-1.1), ninguna petición a terceros | ✅ | `fonts.test.ts` (2) + e2e sin peticiones externas |
| 3.7 Medición Lighthouse, accesibilidad (axe) del flujo completo y presupuesto | ✅ | Scripts `perf:summary`, `audit:a11y`, `perf:gallery` |
| Mensajes: toda clave literal usada existe | ✅ | `messages-usage.test.ts` |

### Criterios de aceptación de la Fase 3

| ID | Alcance verificado | Estado |
|---|---|---|
| AT-01 | Estilo "Románticas" ⇒ propuesta con "Lucía & Tomás" y fecha; "Ver los 8 diseños" ⇒ todas las tarjetas personalizadas; nombres en `localStorage` | ✅ |
| AT-04 | Filtro por estilo, por color, combinación sin resultados y "Quitar filtros". *Favoritos y "Cargar más" fuera del alcance autorizado* | ✅ parcial (autorizado) |
| AT-05 | Saludo propio guardado en servidor ⇒ visible en la vista completa de otro diseño ⇒ al elegirlo y guardar, solo cambian `templateId`/`paletteId` | ✅ e2e + unit |
| AT-02, AT-03, AT-11, AT-23, INC-9 | Regresión de Fases 1 y 2 | ✅ |

### Errores encontrados y corregidos al integrar

| # | Tipo | Defecto | Corrección |
|---|---|---|---|
| F3-1 | Compilación | `create-wizard.tsx` usaba la firma antigua de `StyleStep` | Integración de propuesta y galería; indicador de progreso de 5 grupos |
| F3-2 | Accesibilidad | La vista previa incrustada añadía un segundo `<h1>` a la página y `<h2>` ajenos a su jerarquía | Modo `embedded` del renderizador (nombres en `<p>`, secciones en `<h3>`); prueba unitaria |
| F3-3 | Accesibilidad | Composición `split`: texto accesible "Lucía& Tomás" (sin espacio antes del salto de línea) | Espacio antes de `<br>`; prueba para todas las composiciones; snapshots de Litoral actualizados (solo ese cambio) |
| F3-4 | Funcional | Enter en el editor de nombres de la galería saltaba a "Guardar" (el envío implícito se atribuye al botón "Continuar", así que la guarda por *submitter* no servía) | Enter en esos campos cierra el editor si es válido y nunca envía el paso; guarda inútil retirada |
| F3-5 | Prueba | Prueba A-5 restauraba la plantilla con un campo eliminado del manifiesto | Restauración con `syncTemplates` |
| F3-6 | Prueba | Comprobación de `hash` vacío antes de hidratar (carrera solo en escritorio) | Espera explícita (`expect.poll`) |
| F3-7 | Accesibilidad (auditoría) | Monograma y conector "&" en color de acento: contraste 2,5:1 (< AA) en 6 de 8 portadas — detectado por axe | Texto siempre en `--inv-title`/`--inv-text`; acento solo en adornos y bordes; prueba que impide usar el acento como color de texto; 8 snapshots actualizados (solo ese cambio, verificado) |
| F3-8 | Buenas prácticas (auditoría) | 404 de `/favicon.ico` (error en consola) — detectado por Lighthouse | Icono SVG genérico provisional (`app/icon.svg`; sustituir con la marca, D-3) |
| F3-9 | UX (auditoría) | Con el catálogo publicado vacío, la galería ofrecía "Quitar filtros" (no resolvía nada) | Mensaje de catálogo no disponible, como en la propuesta |

## Auditoría de la Fase 3 (19/10/2026)

**Rendimiento y buenas prácticas — Lighthouse 13.5.0** sobre la build de producción (Edge, simulación por defecto):

| Página | Perfil | Rendimiento | Accesibilidad | Buenas prácticas | FCP | LCP | TBT | CLS | TTI | Transferencia | Terceros |
|---|---|---|---|---|---|---|---|---|---|---|---|
| `/crear` | móvil | 97 | 100 | 100 | 0,96 s | 2,27 s | 147 ms | 0 | 2,31 s | 169 kB (JS 154 kB) | 0 |
| `/crear` | escritorio | 100 | 100 | 100 | 0,26 s | 0,49 s | 0 ms | 0 | 0,50 s | 169 kB | 0 |
| `/` | móvil | 99 | 100 | 100 | 0,76 s | 1,94 s | 80 ms | 0 | 1,94 s | 136 kB | 0 |

**Galería** (Lighthouse solo mide la carga inicial; `perf:gallery` recorre el flujo real): 8 tarjetas renderizadas y fuentes listas en 255 ms (escritorio) y 406 ms (móvil, CPU ×4); 9 archivos de fuente locales, 207 kB; 0 peticiones a terceros.

**Presupuesto propuesto** (cumplido hoy): rendimiento móvil ≥ 90 · accesibilidad 100 · LCP móvil < 2,5 s · TTI < 3 s (RNF-02) · JS inicial de `/crear` ≤ 180 kB · fuentes de la galería ≤ 250 kB · 0 peticiones a terceros · 0 infracciones axe WCAG 2.1 AA.

**Oportunidades no aplicadas** (del framework, no de la Fase 3; ahorro estimado 12–21 kB): JS sin usar, *polyfills* heredados, CSS que bloquea el renderizado. Se revisarán en la Fase 12.

**Revisión de código** (sin defectos adicionales): el renderizador escapa todo texto de usuario y solo inserta la salida del markdown seguro; las variables CSS solo reciben hex validados y fuentes de la lista cerrada; los medios solo aceptan https o `/uploads/`; los enlaces externos llevan `rel="noopener noreferrer"`; el catálogo público no expone campos internos y la caché pública no afecta a la seguridad porque el servidor revalida la plantilla al guardar; el borrador v2 se valida tras migrar y rechaza un v1 manipulado; la vista completa usa `<dialog>` nativo (foco atrapado, Escape, devolución del foco, probado en e2e).

## Correcciones de UX tras la auditoría competitiva (sin commit)

Informe: [docs/AUDITORIA_COMPETITIVA_FASE3.md](docs/AUDITORIA_COMPETITIVA_FASE3.md). Autorizadas P1-1…P1-4; las decisiones de reordenar fases y de alcance siguen abiertas.

| # | Corrección | Evidencia |
|---|---|---|
| P1-1 | Acción principal de la propuesta visible sin desplazar (marco `compact`) | e2e `ux-audit.spec.ts`; falla con `3693491` |
| P1-2 | "Elegir este diseño" visible en el diálogo sin desplazar | ídem |
| P1-3 | Tarjetas a ancho de columna; 4 columnas desde `lg` | ídem |
| P1-4 | Filtros en fila desplazable en móvil; ≥ 50 % de la primera fila visible (0 % → 66 % en 375×667) | ídem |

Resultados: lint/tipos 4/4 · 200 unitarias · 37 integración · **62 e2e** · axe 0 · Lighthouse `/crear` 97/100 (rend.), 100 (accesibilidad y buenas prácticas).
Contrapartida: el marco compacto recorta la portada en la propuesta (se ve desplazando dentro del marco).

## Fase 4 · Editor — ✅ (confirmada en el commit de cierre de la Fase 4)

Diseño aprobado: `docs/DISENO_TECNICO_FASE4.md` (C-3, C-4, E-1, E-2, E-4, E-5 y E-3 modificada con autoguardado).

| Módulo | Estado | Pruebas |
|---|---|---|
| 4.0 Prueba aislada de `sharp` | ✅ | Script fuera del repo: WebP 1600 px en ~0,6 s para 12 MP, sin EXIF/GPS, rotación EXIF, rechazo > 40 MP y de no imágenes |
| 4.1 Acceso: cookie de edición (§9.1), `resolveEditAccess`, `Origin`, límite de cuerpo 256 kB, límites de lectura/escritura, `saveKind` y puntos de control | ✅ | 12 unitarias cookie · 3 origen · 8 integración acceso · 3 integración puntos de control |
| 4.2 `history.ts`, reducer, registro de campos; nombres y conector con `data-field` propio; formato escalado sobre el tamaño base | ✅ | 13 historial (100 % ramas, 10 000 operaciones contra modelo) · 15 reducer · 15 registro ↔ renderizador (8 diseños) · 3 renderizador |
| 4.3 Ruta `/editar/[slug]`, arranque, diseño móvil/escritorio, vista en vivo, tocar para editar, hojas, "atrás" del sistema | ✅ | e2e acceso, foco, móvil 375×667, teclado |
| 4.4 Hojas Portada, Saludo, Ceremonia, Celebración, Programa + barra de formato | ✅ | AT-06 (adaptada a C-3), AT-07, validación, programa |
| 4.5 Diseño, Colores (AA), Tipografía + validación de estilo en servidor (§11) | ✅ | AT-05, AT-09 (parte global), tipografía · 4 unitarias de servidor |
| 4.6 Autoguardado, indicador, Guardar, copia local, conflictos, detección temprana, accesos desde wizard y panel | ✅ | 15 unitarias autoguardado · 4 copia local · e2e sin conexión, 429, 409 (ambas opciones), detección temprana, recuperación, wizard → editor, panel → editor, inglés |
| 4.7 Foto de portada: subida, procesado, propiedad, cuota, limpieza, `/uploads` local | ✅ | 5 unitarias imagen · 3 almacenamiento · 5 integración · e2e AT-10 (parte foto) y API |
| 4.8 Regresión completa, axe, RF-04, Lighthouse, documentación | ✅ | Tabla de verificaciones |

### Criterios de aceptación (DISENO_TECNICO_FASE4 §14)

| # | Criterio | Estado |
|---|---|---|
| 1 | AT-05, AT-06 (adaptada), AT-07, AT-09 (global), AT-10 (foto) en escritorio y móvil | ✅ |
| 2 | RF-04: mediana < 300 ms, p95 < 500 ms | ✅ 25 / 40 ms |
| 3 | Cancelar no deja rastro; Aplicar = un paso | ✅ |
| 4 | Cambiar de diseño conserva el contenido (todo el catálogo) | ✅ |
| 5 | Nada que el servidor rechace se aplica desde la UI | ✅ mismo esquema + validación de estilo y fotos en servidor |
| 6 | Ninguna clave/cookie legible por JS en almacenamiento, URL ni HTML | ✅ e2e comprueba `document.cookie`, `localStorage` y URL |
| 7 | `Origin` ajeno → 403; pareja ajena → 403 | ✅ |
| 8 | Autoguardado sin acción; "Guardado" solo con confirmación del servidor | ✅ |
| 9 | Conflictos: nunca se sobrescribe sin decisión; ninguna opción pierde datos sin rastro | ✅ (ver nota de "Usar la versión del otro") |
| 10 | Filas de versión acotadas | ✅ 100 autoguardados ⇒ 0 filas nuevas |
| 11 | Cookie conforme a §9.1 | ✅ |
| 12 | Historial conforme a §4.5 | ✅ |
| 13 | Fotos sin EXIF/GPS, tipos falsos rechazados, sin URL externas | ✅ |
| 14 | axe 0; teclado; foco gestionado | ✅ |
| 15 | Todo en verde, sin clics forzados ni pausas fijas | ✅ |
| 16 | Este documento actualizado | ✅ |

Pendiente por diseño (otras fases): AT-08 (secciones), música y estilo por sección de AT-09, vídeo de AT-10 (post-MVP), AT-12/AT-13 (vista previa, Fase 6).

### Decisiones técnicas de la Fase 4 (diferencias con el diseño, documentadas)

- **Origen (CSRF):** `Origin` es obligatorio con credenciales ambientales (cookie, sesión del panel); con `Authorization: EditKey` no, porque una cabecera propia no se puede enviar desde otro sitio sin CORS. Si llega `Origin` ajeno, siempre 403.
- **"Usar la versión del otro dispositivo"** se adopta como un paso de historial: **Deshacer** recupera la versión de este dispositivo (en lugar de una copia local aparte). Si se recarga la página antes, esa versión ya no se puede recuperar desde la interfaz (sí queda en el servidor la que se usó).
- **La vista previa nunca muestra colores por debajo de AA:** mientras la hoja tiene una combinación ilegible, la vista mantiene los colores aplicados y la hoja explica el motivo (hallado por axe).
- **Formato de los nombres:** se aplica a los dos nombres juntos (`couple.names`); tocar un nombre abre su propio campo.
- **Almacenamiento local** en `apps/web/.dev-storage/uploads/` (ya ignorado por git), no en `.dev-uploads/` como decía el diseño.
- **Enlaces de edición** ahora apuntan a `/editar/<slug>#k=`; los antiguos `/crear?i=…#k=` redirigen al editor. El wizard ya no carga borradores del servidor desde enlaces.
- **Dependencias nuevas:** `sharp` 0.34.5 (producción) y `@vitest/coverage-v8` 3.2.7 (desarrollo).
- **Límites:** lecturas 240/10 min por IP; escrituras 120/10 min por IP y por invitación; sesiones de edición 20/10 min por IP; subidas 30/10 min por IP y por invitación; 30 archivos por invitación.

### Errores encontrados y corregidos durante la Fase 4

| # | Defecto | Detectado por | Corrección |
|---|---|---|---|
| F4-1 | Tras cerrar una hoja con "atrás", la siguiente hoja se cerraba sola (contador de cierre compartido) | Revisión al depurar e2e | La hoja solo atiende peticiones posteriores a su apertura |
| F4-2 | El foco no volvía al botón de origen al cerrar la hoja (escritorio: el panel sustituye a la lista) | e2e | Foco tras el repintado al botón equivalente (mismo `data-testid`) |
| F4-3 | Botones A−/A+ con `aria-label` distinto del texto visible (WCAG 2.5.3) | axe | Texto oculto para lectores en lugar de `aria-label` |
| F4-4 | La vista mostraba colores ilegibles mientras se probaban | axe | Ver decisión "la vista previa nunca muestra colores por debajo de AA" |
| F4-5 | `heading-order` (h1 → h3) en el editor | Lighthouse | `h2` (oculto visualmente) para la vista previa |
| F4-6 | La prueba "panel → Editar" agotaba el límite de enlaces mágicos de la pareja de desarrollo compartida | e2e completa | La prueba crea y verifica su propia pareja |
| F4-7 | `npm init -y` se ejecutó por error en la raíz del proyecto durante el paso 4.0 (la ruta temporal superaba 260 caracteres) | Revisión de `git status` | `package.json` restaurado con `git checkout`; la prueba se hizo en `%TEMP%\inv-sharp-spike` |

## Fase 5 · Etapa A — 🟡 implementada, pendiente de UAT (20/10/2026, sin commit)

Diseño: `docs/DISENO_TECNICO_FASE5.md` §2.2. Decisiones F5-1…F5-7 aprobadas el 20/10/2026.

| Módulo | Qué incluye | Pruebas |
|---|---|---|
| A1 · Motor | Música con proveedores extensibles (`music.ts`, hoy YouTube; sin reproducción hasta la Fase 8); `alt` en fotos; esquema ampliado de preguntas del RSVP (sin constructor todavía); `directionsUrl` («Cómo llegar»); `upgradeStoredDoc` (borradores antiguos → forma actual al leerlos); derechos por plan (`entitlements.ts`) | unitarias del motor y plantillas |
| A2 · Panel de secciones | `sections-panel.tsx`: mostrar/ocultar (no borra el contenido; aviso con Deshacer), ▲▼ en todo dispositivo, arrastre en ordenador, Alt+↑/↓, portada fija, «Añadir secciones» con etiqueta «Nueva», resaltado en la vista; cada acción es un paso del historial | `state.test.ts`, e2e A2 |
| A3 · Fecha y hora | Hoja «Fecha y hora» (fecha, «Todavía no tenemos fecha» ⇒ `null`, hora opcional, zona horaria); botón «Cómo llegar» en ceremonia y celebración | e2e A3 |
| A4 · Hojas | Cuenta atrás, Vestimenta (paleta ≤ 6), Regalos (cuentas con aviso de IBAN no bloqueante, lista ≤ 24), Agenda, Confirmación (canal, email, WhatsApp, datos que se piden; alergias como dato protegido), Música, Pie; editor de listas reutilizable (`list-editor.tsx`) | `fields.test.ts`, `special-inputs.test.ts`, e2e A4 |
| A5 · Galería | `gallery-field.tsx`: subida múltiple, orden, encuadre, texto alternativo, quitar; límite beta 12 fotos por invitación (portada incluida) comprobado también al guardar (`photo_limit`); capacidad técnica 40; cuota de archivos guardados 60; las fotos en uso no se limpian | integración + e2e A5 |

### Errores encontrados y corregidos en la Etapa A

| # | Error | Detectado por | Corrección |
|---|---|---|---|
| F5-A1 | Un borrador guardado con la música de la Fase 4 (`youtubeUrl`, `autoplay`) llegaba al editor sin convertir: `readDraft` devolvía el documento de la BD tal cual | e2e de compatibilidad | `upgradeStoredDoc` al leer (y al recuperar la copia local). Lo guardado no se toca hasta que la pareja guarda; si un documento no encaja en el esquema se devuelve tal cual. Prueba de integración con el JSON exacto de la Fase 4 |
| F5-A2 | Al reordenar con el teclado, el navegador quitaba el foco de la fila movida | e2e de teclado | El panel devuelve el foco al mismo control tras mover |
| F5-A3 | Error 500 con emojis en desarrollo | Comprobación manual en `pnpm dev` | Ver INC-24 (entorno, no código de la Etapa A) |
| F5-A4 | En escritorio, al desplazar una hoja larga (Regalos, Confirmación) la cabecera de la hoja quedaba bajo la barra fija del editor: «Aplicar» no se veía y un clic en esa zona pulsaba «Guardar», dejando los cambios de la hoja sin aplicar | Comprobación manual en `pnpm dev` (las e2e no lo veían porque Playwright desplaza antes de pulsar) | En modo panel, la cabecera de la hoja se fija justo debajo de la barra (`sheet.tsx`). Prueba e2e nueva que falla sin la corrección (comprobado) |

### Decisiones técnicas de la Etapa A

- **Dependencia nueva (autorizada el 20/10/2026):** `@axe-core/playwright` (desarrollo) para comprobar la accesibilidad dentro de las e2e. Solo añade ese paquete al lockfile.
- El arrastre usa el arrastrar y soltar nativo del navegador (sin dependencias) y solo se activa con puntero fino en escritorio; las flechas son siempre la vía principal y accesible.
- Las flechas mueven entre secciones **visibles**: las ocultas conservan su posición en el documento.
- La etiqueta «Nueva» se muestra mientras el borrador no se haya guardado con la lista completa de secciones.

## Incidencias conocidas

| # | Incidencia | Impacto | Estado |
|---|---|---|---|
| INC-1 | Una política de Control de Aplicaciones de Windows bloquea el binario SWC nativo de Next | Build ~5 min con WASM | Documentada; no se toca la política |
| INC-2 | `prisma migrate dev` espera entrada en terminal no interactiva | Migraciones con `migrate diff --script` + `migrate deploy` | Procedimiento documentado |
| INC-3 | El limitador de frecuencia es en memoria (un proceso) | Con varias instancias no compartiría contadores | Sustituir por Redis al desplegar (D-10) |
| INC-4 | En producción (`APP_ENV=production`) no hay proveedor de correo: falla de forma explícita | Bloquea despliegue real | Pendiente D-10 (Resend) |
| INC-5 | No existe todavía la política de privacidad (F-165) | La app no arranca en producción sin `PRIVACY_POLICY_URL`; en desarrollo hay aviso explícito | Requiere marca/operador (D-3) y revisión legal |
| INC-8 | La IP de los limitadores sale de `X-Forwarded-For`/`X-Real-IP`, fiables solo detrás de un proxy que las sobrescriba (p. ej. Vercel) | En despliegue propio sin proxy, el límite por IP se puede eludir (los límites por email siguen activos) | Configurar al elegir plataforma (D-10) |
| INC-9 | ~~Borradores insertables en el panel ajeno~~ | — | ✅ Resuelta: verificación de titularidad del email |
| INC-11 | No hay reenvío del correo de verificación: si caduca (24 h) o el envío falla, el borrador sigue editable con `editKey` pero no puede vincularse al panel | Baja: el usuario debe volver a guardar desde el wizard | Añadir "reenviar verificación" (fuera del alcance de este cierre) |
| INC-12 | El destinatario de un email ajeno recibe un correo no solicitado (5/h por destinatario) y podría confirmarlo por error | Baja: el correo indica que puede ignorarse; confirmar requiere un paso explícito | Revisar textos con legal (F-165) |
| INC-10 | La migración `…120000` asigna `'default'` (paleta no válida) a plantillas desconocidas | Hoy ninguna fila afectada (solo plantillas `dev-*`) | Revisar si se importan datos externos |
| INC-6 | Las pruebas e2e dejan en la BD de desarrollo parejas `e2e-*@example.test` | Solo datos de desarrollo identificables | Pendiente limpieza automática al montar CI con BD efímera |
| INC-7 | ~~Fuentes de plantillas sin cargar~~ | — | ✅ Resuelta en Fase 3: auto-alojadas (`@fontsource`, OFL-1.1) |
| INC-13 | Las fuentes solo incluyen peso 400 (y cursiva 400): las negritas (`<strong>`, nombre del lugar) son sintéticas | Calidad tipográfica menor | Añadir pesos 600/700 al aprobar el catálogo definitivo (D-6) |
| INC-14 | ~~Rendimiento sin medir~~ | — | ✅ Resuelta: Lighthouse y presupuesto en "Auditoría de la Fase 3" |
| INC-16 | El presupuesto de rendimiento y axe se ejecutan a mano (scripts), no en CI | Una regresión podría pasar inadvertida hasta la siguiente medición | Integrar en CI cuando exista remoto (D-11) |
| INC-15 | `/crear` se renderiza en cada petición (consulta del catálogo publicado a la BD) | Una consulta ligera por visita | Cachear el catálogo publicado si el tráfico lo requiere |
| INC-17 | Solo hay almacenamiento local de fotos (`getStorage` falla en producción) | Sin fotos en producción hasta 12a | Proveedor S3-compatible en la puerta de producción (D-10) |
| INC-18 | Antes de publicar, la foto es accesible con su URL no adivinable (sin control de acceso) | Bajo (128 bits, `noindex`) | Mencionarlo en la política de privacidad (12a) |
| INC-19 | El editor no entra en la caché de ida y vuelta del navegador (bf-cache: `no-store` y manejadores de salida) | Volver atrás recarga el editor | Aceptable; revisar si molesta en pruebas con usuarios |
| INC-20 | LCP móvil del editor 2,7 s (simulado): el contenido se carga en el cliente tras canjear la sesión | Solo el editor (RNF-01 aplica a la invitación pública) | Valorar precarga en servidor con la sesión del panel |
| INC-21 | Sin pruebas en WebKit/Safari ni en navegadores integrados (WhatsApp/Instagram); HEIC no admitido | Posibles diferencias con cookies, `<dialog>` e historial | Prueba manual en dispositivos antes de la beta |
| INC-22 | Las e2e dejan borradores `e2e-*` y fotos en `.dev-storage/` | Solo datos de desarrollo | Igual que INC-6: limpieza al montar CI con BD efímera |
| INC-24 | ~~La BD de desarrollo estaba en **WIN1252**~~ ✅ Resuelta el 20/10/2026 con autorización: convertida con `start:utf8`; la anterior se conserva como `invitaciones_win1252_2026-10-20T12:21:25` (sin borrar), la nueva está en UTF-8 con migraciones y datos ficticios. Detalle original: la BD de desarrollo existente estaba en **WIN1252** (initdb tomó la configuración regional de Windows): emojis (🎁 en la lista de regalos) y letras fuera de Europa occidental (p. ej. «Ł») dan error 500 al guardar. Tildes y ñ funcionan | Solo desarrollo local (producción usará UTF-8). Afecta a la UAT si se usan emojis | `dev-db.ts` ya crea clústeres y bases nuevas en UTF-8 y avisa al arrancar. Para otro equipo con una base antigua: `pnpm --filter @inv/db start:utf8` (renombra la base como copia y crea una nueva vacía en UTF-8; después migrar y sembrar) |
| INC-25 | Las letras que no tienen equivalente ASCII simple (p. ej. «Ł») desaparecen de la dirección de la invitación (`Łucja` → `ucja-y-zoe`) | Cosmético; el nombre se muestra bien en la invitación | Transliterar en `asciiWord` (fuera de la Etapa A) |

## Fases

| Fase | Estado | Notas |
|---|---|---|
| 1 · Configuración, arquitectura, auth, BD | ✅ | Ver arriba |
| 2 · Creación inicial | ✅ | Ver arriba |
| 3 · Catálogo y sistema de diseño | ✅ | Auditada (sin commit). Catálogo provisional 4×2: el definitivo depende de D-6 |
| 4 · Editor visual | ✅ | Confirmada (commit de cierre). Incluye autoguardado (E-3) y foto de portada (C-4); ver "Fase 4" |
| 5 · Secciones dinámicas | 🟡 | **Etapa A implementada y probada (sin commit), pendiente de UAT**. Etapas B (composición por plantilla, F5-7; historia, menú, alojamiento, transporte) y C (constructor de preguntas) sin empezar |
| 6 · Guardado, historial, vista previa | ⬜ | |
| 7 · Publicación y pagos | ⬜ | |
| 8 · Invitación pública | ⬜ | .ics ya disponible en el motor |
| 9 · RSVP y regalos | ⬜ | |
| 10 · Panel y avanzadas | 🟡 | Login, resumen y aislamiento hechos en Fase 1 |
| 11 · Internacionalización | 🟡 | es/en con paridad de claves probada |
| 12 · Pruebas, optimización, despliegue | ⬜ | |

**Orden aprobado el 19/10/2026** (base de planificación, `docs/ARQUITECTURA_Y_PLAN.md` §6 bis): 4 → 5 → 6 (núcleo) → 8 + 7a → 9a → 9b → 10a → 12a → beta → 7b → 9c → 10b → 11 → 12b. La numeración no cambia; las divisiones llevan sufijo. Diseño técnico de la Fase 4 en `docs/DISENO_TECNICO_FASE4.md` (aprobado, implementado y confirmado).

## Decisiones técnicas tomadas

- Prisma 6.19 (no 7/8): el esquema del análisis está en formato Prisma 6.
- Auth.js `5.0.0-beta.32` fijado (v5 sigue en beta en npm); sesiones en BD, no JWT.
- `APP_ENV` separa el entorno lógico del modo de compilación: permite e2e sobre build de producción con adaptadores locales.
- Fechas del evento como fecha civil + hora + zona IANA; .ics en UTC.
- Hashtag por defecto sin marca: `#LuciaYTomas` [P].
- RSVP: deduplicación por email; sin email, por nombre normalizado [P].
- Pareja ajena → 403 (AT-23), aunque revela que el slug existe; los slugs serán públicos al publicar.
- **next-intl sin su plugin (20/10/2026):** `next.config.ts` declara a mano el alias `next-intl/config` → `./src/i18n/request.ts` (webpack, ruta absoluta; Turbopack, relativa), que era lo único que hacía `next-intl/plugin` aquí. Motivo: el plugin de next-intl ≥ 4.5 importa `@swc/core` al cargarse (para su extractor experimental) y Smart App Control bloquea ese binario en este PC desde el 20/10/2026, lo que impedía `next dev` y `next start`. Sin cambios de dependencias ni de la seguridad de Windows. Verificado: `pnpm dev` arranca en Git Bash (Ready en 3,2 s) y la app responde en `localhost:3000`; build 1 min (ya no hace falta el respaldo WASM de INC-1); 292 unitarias y 104 e2e en verde. Si en el futuro se usan funciones experimentales de next-intl (extracción, catálogos), habrá que volver al plugin.
- **ESLint resuelve sus plugins desde `eslint-config-next` (20/10/2026):** `apps/web/eslint.config.mjs` usa `resolvePluginsRelativeTo` con la carpeta de `eslint-config-next`, que es quien declara los plugins (react-hooks, jsx-a11y, @typescript-eslint…). Con pnpm 10 no se exponen en la raíz de `node_modules`, así que el lint solo funcionaba con una instalación antigua y fallaba en una limpia (CI, Codespaces). Sin cambios de dependencias. Verificado: `pnpm lint --force` 4/4 y las reglas siguen activas (prueba con una variable sin usar ⇒ aviso).
- **Lint de `@inv/db` carga `.env` (20/10/2026):** el script `lint` antepone `dotenv -e ../../.env --` a `prisma validate`, como el resto de scripts del paquete; antes solo pasaba en local por la caché de turbo. Compatible con CI (sin `.env`, `DATABASE_URL` del entorno; dotenv no sobrescribe variables existentes). Verificado: `pnpm lint --force` 4/4 sin exportar variables y simulación de CI correcta.
- **Autoguardado en modo desarrollo (20/10/2026, corrección):** en `pnpm dev` el autoguardado y el botón Guardar no enviaban nada (en producción sí: las e2e usan la build). Causa: el modo estricto de React (solo en desarrollo) monta, desmonta y vuelve a montar los efectos; la limpieza llamaba a `controller.dispose()` y el editor reutilizaba el mismo controlador ya desechado, cuyo `send()` salía sin enviar. Corrección: `AutosaveController.resume()` al montar (`editor.tsx`) y, si un guardado confirma mientras el editor está desmontado, la versión se registra igualmente (evita un 409 posterior). 3 pruebas unitarias nuevas (doble montaje, cambio pendiente al desmontar, guardado confirmado durante el desmontaje). Verificado en `pnpm dev` (17 comprobaciones: nombres, textos, colores, ceremonia, tipografía, Guardar independiente y sin duplicados, recarga, reapertura, estados del indicador, 0 errores de API/consola) y en producción (104 e2e).
