# 03 AUDITORIA NUESTRO SAAS

> Documento reorganizado a partir del informe recuperado, NO el archivo original. Auditoría de código referida a 99232bf; validar nuevamente 3693491.

### Lo que ya tenemos bien encaminado

De acuerdo con el estado proporcionado para el commit `99232bf`, las Fases 1 y 2 han establecido varias capacidades que **sí son estratégicamente valiosas** y no recomiendo reescribir:

**El modelo de datos independiente del diseño.** Utilizar un `InvitationDoc` compartido y hacer que el cambio de plantilla conserve la información es exactamente la dirección adecuada. Evita el anti-patrón de ligar contenido a una plantilla y será especialmente útil cuando el catálogo crezca.

**Seguridad antes que growth hacks.** La combinación reportada de magic links, verificación real del email antes de vincular el borrador, `editKey` aleatoria y hasheada, ownership entre parejas y bloqueo optimista mediante `docVersion`/409 es una base superior a la de un MVP construido solo desde la interfaz.

**Wizard y recuperación de borradores.** Es coherente con la promesa de “en minutos” utilizada por varios competidores. Zola anuncia explícitamente construir la wedding website en minutos y YesLovey estructura la propuesta comercial en tres pasos —plantilla, personalización, publicación—, por lo que nuestro wizard corto está bien alineado con las expectativas del mercado. **Web móvil, no app obligatoria.** La investigación no justifica crear una aplicación nativa en el MVP. Joy incluso aclara que los invitados no necesitan descargar la app, y Greenvelope funciona desde el navegador. Para nuestra audiencia, hacer una PWA/web excelente probablemente aporte más valor que mantener iOS y Android. **i18n desde el núcleo.** Español e inglés ya aportan una buena base y abren la puerta a una diferenciación más adelante mediante idioma por invitado. Say I do confirma que esta necesidad existe en bodas internacionales al documentar un RSVP multilingüe. ![Estado competitivo del SaaS por clústeres de capacidad](sandbox:/mnt/data/docs/research/gap_nuestro_saas.png)

La gráfica clasifica 27 clústeres funcionales a partir del estado **reportado** del commit: 9 implementados/comprobados, 8 implementados pero mejorables y 10 todavía planificados o ausentes. No representa líneas de código ni porcentaje de proyecto terminado.


### Lo implementado que todavía necesita endurecimiento

**Privacidad es el principal P0 de producción.** La corrección A-1 fue acertada: no inventar un consentimiento de marketing ni enlazar una política inexistente. Pero antes de producción hace falta la política real y una tabla de retención. El EDPB recuerda que los datos deben limitarse a la finalidad, ser mínimos y mantenerse solo mientras sean necesarios, con una política interna y procedimiento de eliminación. Esto es especialmente relevante para emails, acompañantes, RSVP, alergias/dieta, auditorías y logs. **El rate limiting actual debe adaptarse al entorno de despliegue.** El problema reportado INC-8 no debería resolverse introduciendo Redis “porque sí”; debe resolverse después de elegir D-10, documentando cuál proxy es de confianza, qué header proporciona la IP real y qué almacenamiento distribuido funciona con varias instancias/serverless.

**Accesibilidad debe pasar de correcciones puntuales a gate.** Las mejoras A-3, A-6 y A-7 son muy buenas señales, pero WCAG 2.2 también contempla alternativas a gestos de arrastre, tamaño mínimo de targets, ayuda ante errores y autenticación accesible. Para una plataforma que podría prestar servicios de comercio electrónico en la UE, además conviene revisar con asesoría especializada la aplicabilidad concreta de la Ley Europea de Accesibilidad, vigente desde junio de 2025 para categorías de servicios que incluyen e-commerce; no doy por hecho que todas las obligaciones apliquen a esta futura empresa sin conocer entidad, tamaño y modelo contractual. **El catálogo provisional no puede convertirse en catálogo comercial por inercia.** Zola anuncia más de 600 templates; Minted cientos; Say I do más de 100; YesLovey más de 30; Canva mostraba 1.232 resultados en su categoría de invitaciones virtuales. No hace falta competir en volumen, pero sí en percepción. Cuatro composiciones × dos paletas pueden servir de infraestructura de desarrollo; para vender, esas cuatro tendrían que ser extraordinariamente diferenciadas o ampliarse gradualmente. ### Lo que falta para alcanzar un MVP competitivo

El gap más importante no es una función exótica. Es el núcleo que los principales competidores resuelven de forma repetida:

**Editor/preview → publicación → enlace móvil → RSVP → guest list → recordatorios.**

Zola, Joy, The Knot, Bodas.net, Say I do, Greenvelope y WataBoda convergen en alguna variante de esta secuencia. Por orden de importancia, faltaría demostrar como experiencia completa:

- invitación pública responsive con preview fiel;
- editor estructurado de secciones, textos y estilo;
- RSVP sin cuenta para el invitado;
- party/hogar, acompañantes, dieta y preguntas;
- guest list import/export;
- mensajes/recordatorios a no respondidos;
- publicación y sharing por enlace/WhatsApp/QR;
- métricas básicas de aperturas/RSVP;
- email de producción;
- checkout/pago cuando corresponda.

Después vendrían multi-evento, contenido privado por grupo, galería de invitados, dominio personalizado, seating, transporte, hoteles y similares. Esa separación evita convertir el MVP en una reproducción de las suites gigantes.


## Validación de código y entregables

La única limitación importante de esta investigación es que **no puedo abrir directamente**:

`C:\Users\cajac\Desktop\Invitaciones de Boda (aplicación)`

Por ello, no voy a convertir el informe del agente anterior en una “auditoría mía” del código. Las afirmaciones sobre `99232bf` deben ser confirmadas por Claude u otro agente que realmente tenga el repositorio abierto.

### Prompt para Arquitecto de Prompts / auditor de código

```text
# AUDITORÍA DE VALIDACIÓN — INVESTIGACIÓN COMPETITIVA VS COMMIT 99232bf

Actúa como arquitecto de software senior, especialista en seguridad web,
Next.js, Auth.js, Prisma/PostgreSQL, accesibilidad y QA.

Repositorio:
C:\Users\cajac\Desktop\Invitaciones de Boda (aplicación)

Commit de referencia:
99232bf

OBJETIVO

Validar en el código real todas las afirmaciones técnicas utilizadas en la
investigación competitiva de docs/research/, sin implementar todavía la Fase 3.

No des por buena ninguna afirmación basándote en DEVELOPMENT_PROGRESS.md:
contrástala con código, esquema, migraciones y pruebas.

REVISA PRIMERO

- docs/research/01_INVESTIGACION_COMPETIDORES.md
- docs/research/02_MATRIZ_COMPETITIVA.md
- docs/research/03_AUDITORIA_NUESTRO_SAAS.md
- docs/research/04_OPORTUNIDADES_Y_MEJORAS.md
- docs/research/05_ROADMAP_PROPUESTO.md
- docs/research/06_RESUMEN_EJECUTIVO.md
- docs/ARQUITECTURA_Y_PLAN.md
- DEVELOPMENT_PROGRESS.md

AUTH Y MAGIC LINKS

Inspecciona:
- apps/web/src/server/auth/auth.ts
- apps/web/src/server/auth/magic-link.ts
- apps/web/src/server/auth/session.ts
- apps/web/src/server/auth/limits.ts
- apps/web/src/server/http/context.ts
- apps/web/src/server/security/rate-limit.ts

Verifica:
- CSPRNG y entropía de tokens.
- Caducidad real de 15 minutos.
- Consumo atómico y de un solo uso.
- AUTH_URL/origen cerrado a APP_URL.
- No confianza en Host/X-Forwarded-Host controlable.
- Allowlist de redirects/callbacks.
- Anti-enumeración de emails.
- Cookies Secure, HttpOnly y SameSite correctas en producción.
- Rate limit por IP/email/destinatario.
- Qué ocurre detrás de proxy/serverless.
- Si el store en memoria imposibilita un despliegue multiinstancia.

EDITKEY Y AUTORIZACIÓN

Inspecciona:
- apps/web/src/server/auth/edit-key.ts
- endpoints GET/PUT de invitaciones
- endpoints/páginas del panel

Confirma:
- mínimo 128 bits mediante CSPRNG;
- solo hash SHA-256 almacenado;
- comparación timing-safe;
- ningún editKey en logs, errores, analytics o almacenamiento inseguro;
- riesgo de Referrer leakage;
- 401/403/404 sin enumeración;
- una pareja jamás puede leer/modificar recursos de otra.

SERVICIO DE INVITACIONES

Inspecciona:
- apps/web/src/server/invitations/invitations.ts
- apps/web/app/api/v1/invitations/route.ts
- demás endpoints de invitaciones

Comprueba:
- validación Zod en frontera;
- lógica de negocio fuera de route handlers;
- clientRef/idempotencia;
- transacciones de Invitation/Consent/Audit/verificación;
- comportamiento si falla el mail;
- templateId/paletteId validados contra catálogo y DB;
- optimistic locking atómico por docVersion y 409;
- Couple no se vincula hasta confirmar email;
- tokens caducados/usados son inservibles;
- no existe mass assignment de InvitationDoc.

WIZARD

Inspecciona:
- apps/web/src/features/wizard/wizard.ts
- apps/web/src/features/wizard/draft.ts
- apps/web/src/features/wizard/create-wizard.tsx
- apps/web/src/features/wizard/steps.tsx

Comprueba:
- versionado y validación de localStorage;
- no hay editKey/tokens/secretos en localStorage;
- recuperación de datos antiguos/inválidos;
- mensajes accesibles;
- foco correcto;
- botones realmente disabled;
- selector operable con teclado;
- no pérdida de datos al retroceder/recargar.

TEMPLATE ENGINE

Inspecciona:
- packages/template-engine/src/schema.ts
- date.ts
- sections.ts
- rules.ts
- markdown-lite.ts
- ics.ts
- defaults.ts

Comprueba:
- XSS/HTML escape;
- URLs HTTPS y restricciones YouTube;
- invariantes de hero/secciones;
- límites de RSVP/gifts;
- timezone IANA y DST;
- ICS RFC 5545: escaping, line folding, UID, DTSTAMP y UTC;
- defaults es/en consistentes.

BASE DE DATOS

Inspecciona:
- packages/db/prisma/schema.prisma
- todas las migraciones desde 20261019000000_init

Especial atención a:
- paletteId;
- clientRef;
- email verification.

Comprueba:
- backfill antes de NOT NULL;
- índices y unique constraints;
- comportamiento de NULL;
- FKs/cascade;
- dietaryEnc realmente cifrado;
- estrategia futura de claves;
- cleanup/retención de tokens, drafts, logs y PII;
- datos dev-* nunca pasan a producción.

TESTS

Revisa:
- *.test.ts
- *.int.test.ts
- apps/web/tests/e2e/*
- apps/web/playwright.config.ts
- CI y .gitignore

Comprueba:
- PostgreSQL real en integración;
- tests independientes del orden;
- ausencia de force:true para ocultar fallos;
- IP/identidad aislada entre tests;
- retries/timeouts no ocultan flakes;
- casos de host injection, token caducado/usado, ownership y 409;
- cobertura de A-5 y A-7;
- .env, .dev-mail, DB, Playwright y coverage ignorados.

ACCESIBILIDAD

Contrasta la UI existente contra WCAG 2.2 AA:
- teclado;
- focus visible;
- labels/errors;
- name/role/value;
- status messages;
- target size;
- zoom/reflow;
- reduced motion;
- accessible authentication.

RESULTADO

Genera un informe de:
- Confirmado en código.
- Parcialmente confirmado.
- No confirmado.
- Defecto encontrado.
- Riesgo para producción.

Para cada defecto indica:
criticidad, archivo, líneas aproximadas, impacto y corrección recomendada.

Ejecuta las verificaciones disponibles, pero NO modifiques código,
NO hagas commit y NO inicies Fase 3.

Termina respondiendo:

1. ¿Son correctas las afirmaciones de
   docs/research/03_AUDITORIA_NUESTRO_SAAS.md?
2. ¿Qué P0 son realmente necesarios antes de Fase 3?
3. ¿Puede iniciarse Fase 3 sin degradar seguridad/calidad?
```

Este prompt convierte la investigación de mercado en una validación técnica concreta en vez de pedir al agente una auditoría genérica.

Como referencia de calidad, WCAG 2.2 incluye requisitos específicos sobre foco, errores, target size, dragging y autenticación accesible; y el EDPB exige principios de finalidad, minimización, limitación del almacenamiento e integridad/confidencialidad. Estos dos marcos deberían incorporarse a criterios de aceptación del proyecto, no tratarse como una revisión final aislada. ### Calidad y límites de la evidencia

La confianza es **alta** para precios y funcionalidades que proceden directamente de páginas oficiales actuales; **media** para las puntuaciones, porque son una evaluación comparativa basada en esas evidencias y no un benchmark controlado de cuentas autenticadas; y **baja/no evaluada** allí donde una plataforma no publica datos suficientes sobre retención, infraestructura o accesibilidad.

No se han inventado capturas ni se ha afirmado completar procesos autenticados que no se completaron. Los markdown incluyen las **URLs oficiales y fecha de consulta** para reproducir la investigación. Las gráficas incluidas son visualizaciones propias derivadas de la matriz de evaluación, no material gráfico de los competidores.

La investigación también debe considerarse una fotografía de mercado: la anunciada integración de Zola en The Knot Worldwide muestra que incluso la estructura competitiva puede cambiar rápidamente. navlistMovimiento reciente relevante en el mercado wedding-techturn19news49turn19news48
