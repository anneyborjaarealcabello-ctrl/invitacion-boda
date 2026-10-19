# DEVELOPMENT_PROGRESS.md

> Estado **real** del trabajo. Una funcionalidad solo se marca ✅ cuando tiene pruebas automáticas en verde.
> Leyenda: ✅ terminada y probada · 🟡 en curso · ⏸ bloqueada · ⬜ pendiente.
> Plan de referencia: [docs/ARQUITECTURA_Y_PLAN.md](docs/ARQUITECTURA_Y_PLAN.md).

## Última actualización: 19/10/2026

### Entorno local

| Herramienta | Versión | Nota |
|---|---|---|
| Node.js | 24.20.0 (LTS de winget) | Se pidió la 22; winget instala la LTS vigente. `engines: >=22`; CI usa 22 |
| pnpm | 10.18.0 | Instalado globalmente con npm |
| Git | 2.55.0 | Repositorio inicializado (rama `main`), sin commits todavía |
| PostgreSQL | 16.14 (paquete npm `embedded-postgres`, fijado) | D-2 resuelta: sin instalación en el sistema. Docker falló (sin WSL 2) y la descarga de EnterpriseDB devuelve 403 |

### Cómo arrancar el entorno local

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

El `.env` de la raíz se generó con secretos aleatorios y Git lo ignora (`.env.example` documenta las variables). Datos de la BD en `packages/db/.dev-pgdata/` (ignorado).

### Verificaciones ejecutadas (19/10/2026)

| Comando | Resultado |
|---|---|
| `pnpm test` | ✅ 101 pruebas (74 template-engine + 27 web), 0 fallos |
| `pnpm db:test` (integración con PostgreSQL real) | ✅ 5 pruebas: doc JSON, slug único, RSVP sin duplicar, cascada, webhook idempotente |
| Cobertura template-engine | ✅ 99,3 % líneas · 95,0 % ramas (umbral RNF-10: 70 %) |
| `pnpm typecheck` | ✅ 3/3 paquetes |
| `pnpm lint` | ✅ 0 errores, 0 avisos |
| `prisma validate` / `prisma format --check` | ✅ |
| Migración `20261019000000_init` aplicada | ✅ `migrate diff` BD ↔ esquema: sin diferencias |
| Seed de desarrollo | ✅ 4 plantillas `dev-*` y 2 precios, todos `isDevData` |
| `pnpm build` (Next.js 15.5) | ✅ — ⚠ una política de Control de Aplicaciones de Windows bloquea el binario nativo SWC (`@next/swc-win32-x64-msvc`); Next usa el respaldo WASM y la compilación es más lenta. No se ha tocado la política del sistema |

Nota: `prisma migrate dev` se queda esperando entrada en esta terminal no interactiva; las migraciones se generan con `prisma migrate diff --script` y se aplican con `migrate deploy`.

## Fase 1 · Configuración, arquitectura, autenticación y BD — 🟡

| Tarea | Estado | Evidencia |
|---|---|---|
| Monorepo pnpm + Turborepo + config TS strict compartida | ✅ | `package.json`, `turbo.json`, `packages/config` |
| `packages/template-engine`: esquema `InvitationDoc` (Zod) | ✅ | `schema.test.ts` (13) |
| Validación estricta de fecha del evento (corrige C-4: año 0027) | ✅ | `date.test.ts` (14), `validateDocForSave` |
| Conversión de hora civil + zona IANA a UTC (horario de verano) | ✅ | `date.test.ts` |
| Reglas de secciones: portada fija, orden, on/off, secciones nuevas apagadas (BL-1.2/1.3) | ✅ | `sections.test.ts` (9) |
| Reglas derivadas: monograma, hashtag, caja bancaria, copiar IBAN, "el más elegido", checklist (BL-1.5…1.11, BL-8, BL-16) | ✅ | `rules.test.ts` (16) |
| Markdown ligero seguro contra XSS (BL-1.4) | ✅ | `markdown-lite.test.ts` (10) |
| Generador .ics RFC 5545 con alarma −1 día (BL-1.8, AT-20) | ✅ | `ics.test.ts` (8) |
| Textos por defecto propios es/en + creación de documento (BL-1.1) | ✅ | `defaults.test.ts` (4) |
| Contrato único de errores API + `withErrors` + `readJson` | ✅ | `errors.test.ts` (7) |
| `editKey` 128 bits, hash SHA-256, comparación en tiempo constante | ✅ | `edit-key.test.ts` (4) |
| Slugs únicos para invitaciones | ✅ | `slug.test.ts` (5) |
| `apps/web` Next.js 15 + Tailwind v4 + next-intl (es/en) + cabeceras de seguridad | ✅ | build + `messages.test.ts` (2) + `health/route.test.ts` (1) |
| Esquema Prisma MVP (ajustes §5 del plan) | ✅ | Migración aplicada + `db.test.ts` (5) |
| Seed de desarrollo (plantillas/precios marcados `isDevData`) | ✅ | Ejecutado |
| PostgreSQL de desarrollo embebido (`pnpm db:start`) | ✅ | Arranca, crea la BD y escucha solo en localhost |
| Validación de variables de entorno (`env.ts`) | ✅ | `env.test.ts` (6) |
| Mailer de desarrollo (escribe en `.dev-mail/`, nunca envía) | ✅ | `mailer.test.ts` (2) |
| Auth.js con magic link para el panel | ⬜ | Desbloqueado: siguiente tarea |
| Playwright (e2e) configurado | ⬜ | |
| CI GitHub Actions | 🟡 | `.github/workflows/ci.yml` escrito; no ejecutado (no hay remoto, D-11) |

Nota: la página de inicio es provisional y no tiene botones ni enlaces a funciones inexistentes.

### Bloqueos

Ninguno activo.

## Fases

| Fase | Estado | Notas |
|---|---|---|
| 1 · Configuración, arquitectura, auth, BD | 🟡 | Ver tabla arriba |
| 2 · Creación inicial | ⬜ | La validación de nombres y fecha ya existe en el motor |
| 3 · Catálogo y sistema de diseño | ⬜ | |
| 4 · Editor visual | ⬜ | |
| 5 · Secciones dinámicas | ⬜ | Reglas de secciones ya probadas en el motor |
| 6 · Guardado, historial, vista previa | ⬜ | |
| 7 · Publicación y pagos | ⬜ | |
| 8 · Invitación pública | ⬜ | .ics ya disponible en el motor |
| 9 · RSVP y regalos | ⬜ | |
| 10 · Panel y avanzadas | ⬜ | |
| 11 · Internacionalización | 🟡 | Rutas `[locale]` y mensajes es/en con paridad de claves probada |
| 12 · Pruebas, optimización, despliegue | ⬜ | |

## Decisiones técnicas tomadas

- Prisma 6.19 (no 7/8): el esquema del análisis está en formato Prisma 6; actualizar será una tarea aparte.
- Fechas del evento como fecha civil + hora + zona IANA; .ics en UTC (evita bloque VTIMEZONE).
- Hashtag por defecto sin marca: `#LuciaYTomas` (el original antepone su marca) [P].
- RSVP: deduplicación por email; sin email, por nombre normalizado [P].
