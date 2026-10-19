# Investigación profunda de mercado y auditoría competitiva del SaaS de invitaciones de boda

## Resumen ejecutivo

La investigación se ha realizado con fecha **19 de octubre de 2026**, siguiendo el alcance del briefing aportado: análisis internacional de competidores, precios, plantillas, editor, RSVP, gestión de invitados, publicación, móvil, internacionalización, privacidad, modelo de negocio, reseñas y contraste contra el estado reportado de nuestro SaaS en el commit `99232bf`. fileciteturn0file0

La conclusión principal es clara: **la base técnica de nuestro producto es prometedora y, según las verificaciones reportadas de las Fases 1 y 2, está más madura que su propuesta funcional visible al usuario**. El principal gap ya no parece ser de arquitectura. Es de producto: todavía hay que convertir esa infraestructura en una experiencia completa de **crear → personalizar → previsualizar → publicar → compartir → confirmar asistencia → gestionar invitados**.

El mercado no exige copiar a The Knot, Zola o Joy. De hecho, hacerlo sería probablemente un error. Esos productos utilizan wedding websites y RSVP como parte de ecosistemas mucho mayores que incluyen registry, proveedores, e-commerce, alojamiento, papelería o planificación. The Knot Worldwide incluso anunció el 14 de octubre de 2026 un acuerdo para incorporar Zola a su cartera, operación todavía sujeta a cierre y autorizaciones; el grupo afirma que, tras el cierre, abarcaría 14 marcas en 11 países. Esto refuerza la concentración del segmento “todo en uno” y hace menos atractiva una estrategia de imitación directa. **La oportunidad más defendible para nuestro SaaS es otra:**

> **Una invitación digital de boda visualmente excelente, privada y extremadamente fácil de crear y de usar por cualquier invitado, optimizada desde el principio para España y Latinoamérica.**

Los referentes aportan distintas lecciones. Greenvelope demuestra el valor de perfeccionar el flujo invitación → entrega → apertura → RSVP → recordatorio; Zola y Joy muestran la importancia de que guest list y RSVP compartan una única fuente de datos; Minted y Riley & Grey elevan la expectativa estética; WedSites demuestra que un pricing por boda claro puede coexistir con un producto bastante completo; Say I do destaca por RSVP multilingüe y contenido privado por invitados; y WataBoda muestra que, en España, alergias, menús, transporte, seating y comunicación son problemas reales de la pareja, no simples adornos. Mi recomendación estratégica es **no detener el proyecto para construir ahora un “mega-producto”**. Antes de la Fase 3 conviene cerrar una puerta de calidad P0 corta —privacidad real, rate limiting apto para producción, accesibilidad como quality gate y auditoría independiente del commit— y después continuar con la Fase 3 **si su alcance es el editor/renderizado/publicación**. Si la Fase 3 documentada no lleva rápidamente a una invitación pública utilizable, conviene reordenar esas capacidades y adelantarlas.

Los seis entregables solicitados están generados y disponibles para incorporar a `docs/research/`:

[Descargar paquete completo de investigación](sandbox:/mnt/data/investigacion_competitiva_bodas_2026.zip)

[Investigación de competidores](sandbox:/mnt/data/docs/research/01_INVESTIGACION_COMPETIDORES.md) · [Matriz competitiva](sandbox:/mnt/data/docs/research/02_MATRIZ_COMPETITIVA.md) · [Auditoría de nuestro SaaS](sandbox:/mnt/data/docs/research/03_AUDITORIA_NUESTRO_SAAS.md) · [Oportunidades y mejoras](sandbox:/mnt/data/docs/research/04_OPORTUNIDADES_Y_MEJORAS.md) · [Roadmap propuesto](sandbox:/mnt/data/docs/research/05_ROADMAP_PROPUESTO.md) · [Resumen ejecutivo](sandbox:/mnt/data/docs/research/06_RESUMEN_EJECUTIVO.md)

Estos archivos se han creado en el entorno de esta investigación bajo la estructura relativa `docs/research/`; **no he escrito en tu repositorio Windows ni modificado el commit `99232bf`**.

## Mercado y comparación competitiva

### Qué está comprando realmente una pareja

Al observar los productos líderes aparecen tres “jobs to be done” mucho más importantes que acumular funciones.

El primero es **comunicar la boda de forma bonita y fiable**. Greenvelope ofrece envío por email, SMS o enlace, sobre animado, tracking de apertura y entrega, RSVP, dieta, preguntas y recordatorios desde un producto específicamente centrado en invitaciones. Minted, por su parte, vincula la web con papelería coordinada y cientos de diseños y ofrece incluso arte original con diseñador desde $270. El segundo es **quitar trabajo administrativo a la pareja**. Zola permite importar y exportar invitados y gestiona RSVP, plus-ones, comidas y seating; Joy permite asignar plus-ones y responder sin crear una cuenta; Bodas.net sincroniza el RSVP con la lista e importa desde Excel; WataBoda añade menú, alergias, transporte, seating y exportación. El tercero es **reducir al mínimo la fricción del invitado**. Joy dice explícitamente que el invitado no necesita cuenta para responder; Greenvelope permite responder sin cuenta y desde cualquier dispositivo; Say I do admite controles de eventos privados y reconocimiento del invitado; una reseña de WataBoda de 2026 ilustra el riesgo contrario: incluso una solución valorada puede generar dudas cuando determinados invitados perciben que necesitan instalar o aprender una app. ### Matriz de referencia

La puntuación siguiente es **analítica, no una prueba de laboratorio equivalente de los productos**. Se basa principalmente en documentación pública actual. Escala: **1 = muy básico o ausente; 2 = por debajo del baseline; 3 = competitivo; 4 = sólido; 5 = referente**. El total pondera diseño 20%, RSVP/invitados 25%, editor/usabilidad 15%, móvil+i18n 15%, publicación/integraciones 15% y privacidad/transparencia 10%.

| Plataforma | Mercado | Pricing público observado | Puntuación | Lectura principal |
|---|---|---:|---:|---|
| **WedSites** | Internacional | $39 / $99 / $199, pago único | **4,48** | Producto modular muy equilibrado; Pro multilingüe, seating y planning. |
| **Joy** | EE. UU./internacional | Núcleo web/planning/registry gratis | **4,45** | Muy fuerte en RSVP, guest list y app; amplia superficie funcional. |
| **Zola** | EE. UU. | Web gratis; dominio desde $17.99 | **4,42** | 600+ templates, guest management, registry y seating muy profundos. |
| **Say I do** | Internacional | Free + paid; importe exacto no visible en crawl | **4,35** | Muy fuerte en RSVP, privacidad por eventos e internacionalización. |
| **Riley & Grey** | Premium EE. UU. | $39/mes o $299/año | **4,32** | Diseño premium, dominio incluido y fuerte cohesión visual. |
| **WataBoda** | España | 129–169 € | **4,32** | Excelente profundidad operativa para bodas españolas. |
| **Greenvelope** | Internacional | Desde $19/20 invitados | **4,20** | Benchmark invitation-first: entrega, tracking, RSVP y reminders. |
| **Bodas.net** | España | Web de boda gratis | **4,15** | Ecosistema local muy completo y fuerte reconocimiento. |
| **Paperless Post** | Internacional | $0 / $0.50 / $1.05 / $1.44 por invitado | **4,15** | Invitación/event management potente; monetización más compleja. |
| **The Knot** | EE. UU. | Gratis; dominio $19.99/año | **4,12** | Ecosistema masivo gratuito; marketplace/registry como ventaja. |
| **Appy Couple** | Internacional | £80/año o £11/mes | **4,07** | Web + app + invitaciones + guest tools. |
| **Minted** | EE. UU. | Gratis; URL $15; custom art desde $270 | **3,95** | Diseño y papelería son su ventaja competitiva principal. |
| **YesLovey** | España | Free; Pro aparece a 59 €, pero la home también anuncia 79 € | **3,90** | Competidor directo local, sencillo y pago único; inconsistencia actual de pricing. |
| **Canva** | Global/indirecto | Freemium | **3,85** | Editor de referencia y enorme catálogo, pero menor profundidad wedding-RSVP. |
| **Nuestro SaaS actual** | España/UE + LatAm propuesto | Sin decidir | **2,65** | Muy buena base técnica, pero publicación/editor/RSVP comercial aún incompletos. |
| **Vowesta** | Emergente/internacional | App anunciada como gratuita | **NE** | 26 idiomas y suite amplia según App Store, pero evidencia aún insuficiente para puntuar con el mismo rigor. |

![Comparación competitiva ponderada](sandbox:/mnt/data/docs/research/comparacion_competitiva.png)

El **2,65 de nuestro SaaS no es una mala nota de ingeniería**. Mide competitividad del producto disponible hoy frente a servicios maduros. Penaliza principalmente tres capacidades que aún no han llegado a la experiencia final: publicación, RSVP completo y ecosistema operativo para invitados.

### Pricing: una oportunidad real

Hay una dispersión muy grande. Los grandes ecosistemas pueden ofrecer gratis la wedding website porque monetizan otros servicios: The Knot confirma que sus funciones web núcleo son gratuitas; Zola ofrece web gratuita y monetiza registry, stationery y otras áreas; Joy mantiene gratis website, planning y registry. En SaaS directos, WedSites utiliza pagos únicos de $39, $99 y $199; Riley & Grey cobra $39/mes o $299/año; Appy Couple £80/año o £11/mes; Greenvelope cobra por mailing/volumen; WataBoda aparece entre 129 y 169 €. YesLovey es especialmente relevante porque compite directamente en España con el mensaje “pago único”. Sin embargo, el 19/10/2026 su propia página contiene una discrepancia: una zona comunica **79 € pago único**, mientras la tabla Pro muestra **59 €**, importe que coincide con un artículo del 23/09/2026. Esto es una pequeña pero útil lección competitiva: incluso un pricing sencillo pierde confianza cuando no existe una única fuente de verdad. Para nosotros recomendaría mantener D-5 abierta, pero conservar el principio: **pocas opciones, coste total obvio y cero créditos/monedas sorpresa**.

### Reseñas: qué problemas aparecen cuando el producto ya está maduro

Las reseñas externas deben interpretarse con cuidado: no constituyen una muestra representativa ni sustituyen una prueba de UX. Aun así, permiten descubrir clases de problemas.

Greenvelope mostraba **4,9/5 con 10.392 reseñas y 91% de cinco estrellas**; las reseñas recientes destacan repetidamente facilidad, diseños, seguimiento y rapidez, aunque también aparecen comentarios sobre precio. Joy mostraba **3,7/5 con 822 reseñas**. Trustpilot resume comentarios positivos sobre personalización y facilidad para gestionar web/invitados, pero en reseñas recientes aparecen problemas de registry, alojamiento, soporte y ciertas fricciones con listas grandes. Esto sugiere algo importante: añadir integraciones periféricas puede deteriorar la experiencia y reputación del núcleo si no se operan muy bien. Paperless Post mostraba **1,6/5 con solo 47 reseñas** —muestra pequeña— y varias críticas recientes se concentran en UX, entrega y sensación de pricing/Coins confuso. Al mismo tiempo, su producto oficial ofrece un conjunto potente de RSVP, mensajería, rich blocks y analytics. El contraste es útil: **feature richness no compensa una percepción de fricción o sorpresa comercial**. WataBoda tiene señales positivas pero muestras mucho menores: **4,9/5 en Bodas.net con 18 opiniones** y **5,0/5 con ocho valoraciones en App Store España** al consultar. Resultan interesantes sobre todo las narrativas: las parejas valoran centralizar confirmaciones, comunicación y álbum; una reseña también plantea problemas potenciales para determinados invitados mayores, precisamente el segmento donde nuestra estrategia web sin instalación puede diferenciarse. ## Auditoría competitiva de nuestro SaaS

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

## Mejoras prioritarias y criterios de aceptación

| Prioridad | Mejora | Esfuerzo | Dependencias | Motivo / test de aceptación |
|---|---|---:|---|---|
| **P0** | Auditoría independiente de `99232bf` | Bajo | Acceso real al repo | Auth, editKey, verificación, transacciones, migraciones y tests revisados por código, no por resumen |
| **P0** | Política de privacidad + matriz de retención | Medio | D-3/legal | Prod no arranca sin política; borradores, RSVP, logs y tokens tienen TTL/retención documentada; delete/export probado |
| **P0** | Rate limit distribuido/trusted proxy | Medio | D-10 | Dos instancias comparten límites; headers falsos no permiten evadir IP; email/destinatario siguen limitados |
| **P0** | WCAG 2.2 AA como quality gate | Medio | UI estable | axe + keyboard + focus + zoom + targets + screen-reader manual sin blockers |
| **P1** | Editor estructurado + live preview | Alto | template-engine | Todo cambio se refleja en preview; cambiar template conserva `InvitationDoc`; undo/conflictos definidos |
| **P1** | Publicación real | Alto | editor, storage | URL pública estable; preview = publicación; `editKey` nunca aparece en HTML, analytics ni referrer |
| **P1** | RSVP móvil sin cuenta | Alto | publicación, RSVP DB | party/acompañantes/dieta/preguntas; respuesta idempotente; no enumeration; <60 s en test UX |
| **P1** | Guest list import/export | Medio | RSVP | CSV/XLSX con preview, validación, dedupe, households y export reversible |
| **P1** | Recordatorios y comunicación | Medio | email prod | segmento “sin respuesta”; idempotencia; logs; unsubscribe/legitimación según mensaje |
| **P1** | Catálogo comercial | Alto de diseño | D-6 | 8–12 familias o 4 excepcionalmente fuertes; responsive, contraste AA y variantes útiles |
| **P1** | WhatsApp + QR | Bajo | publicación | URL compartida no contiene secretos; QR reproducible; funciona sin login/app |
| **P1** | Performance budgets | Bajo/medio | render público | LCP/INP/CLS definidos y medidos; imágenes responsive; no regresión en CI |
| **P2** | Multi-evento y visibilidad por grupo | Alto | guest groups | un invitado solo ve eventos que le corresponden; tests de aislamiento |
| **P2** | Idioma por invitado | Medio/alto | i18n | es/en primero; emails, web y RSVP mantienen idioma; fallback documentado |
| **P2** | Tracking de apertura/RSVP | Medio | mail/analytics | funnel sin recopilar PII innecesaria; consentimiento/base jurídica revisados |
| **P2** | Intro/sobre animado accesible | Medio | templates | skip disponible, `prefers-reduced-motion`, no degrada métricas |
| **P2** | Galería de invitados con QR | Alto | storage D-10 | upload móvil, límites MIME/tamaño, auth/ownership, retención y descarga |
| **P3** | Seating/transporte/hoteles avanzados | Alto | guest model | Solo después de uso real del RSVP |
| **P3** | App nativa | Muy alto | PMF | No desarrollar salvo evidencia cuantitativa de necesidad |
| **P3** | Registry/fondos | Muy alto | legal/pagos | No antes de PMF; aumenta mucho superficie financiera |
| **P3** | IA de planning/contenido | Medio/alto | métricas/guardrails | Opt-in, coste controlado y sin presentar invenciones como datos |

Hay tres conclusiones especialmente importantes detrás de esta priorización.

Primero, **WhatsApp/QR vale más para nuestro segmento que una app nativa** en el corto plazo. YesLovey pone explícitamente el enlace de WhatsApp en su propuesta y WataBoda ha tenido que cuidar la fricción de acceso móvil. Segundo, **el RSVP necesita ser una capacidad operativa, no solo un formulario**. Greenvelope combina respuesta con reminders y tracking; Zola la combina con guest list, meals y export; Bodas.net con la lista central; WataBoda con alergias, transporte y Excel. Tercero, **el multilingüe puede ser un diferenciador real para Europa**, pero no necesita convertirse ahora en 13 idiomas. Say I do demuestra la demanda; nuestra estrategia razonable sería primero perfeccionar es/en y diseñar el modelo “idioma de invitación/idioma por invitado” para poder escalar sin reescribir. ## Roadmap recomendado y decisión sobre la Fase 3

```mermaid
timeline
    title Roadmap competitivo recomendado
    Ahora : Gate P0 corto
          : Auditoría real de 99232bf
          : Privacidad y retención
          : Rate limit de producción
          : WCAG 2.2 AA baseline
    Fase 3 : Editor estructurado
           : Preview en tiempo real
           : Catálogo comercial
           : Render público responsive
    Núcleo MVP : Publicar
               : WhatsApp y QR
               : RSVP móvil sin cuenta
               : Guest list import/export
               : Recordatorios
    Antes de cobrar : D-4 y D-5
                    : Stripe
                    : Email de producción
                    : Legal y observabilidad
                    : Performance budgets
    Diferenciación : Multi-evento
                   : Visibilidad por grupo
                   : Idioma por invitado
                   : Analytics RSVP
                   : Animación accesible
    Post-MVP : Galería QR
             : Custom domains
             : Seating/transporte/hoteles
             : Planner B2B o IA solo con demanda
```

**Decisión recomendada: comenzar la Fase 3, pero no exactamente “a ciegas”.**

No veo evidencia que justifique introducir una nueva fase enorme entre las Fases 2 y 3. Sí veo cuatro gates P0 que deben quedar resueltos o explícitamente planificados: auditoría de código, política/retención, rate limiting de producción y accesibilidad sistemática.

Después:

**Si `docs/ARQUITECTURA_Y_PLAN.md` define la Fase 3 como editor, render de plantilla, preview o una capacidad directamente relacionada con producir la invitación final, debería seguir adelante.** La investigación valida esa dirección.

**Si la Fase 3 prioriza una función periférica antes de que una pareja pueda terminar, publicar y compartir su invitación, recomiendo ajustar el orden**, no aumentar el alcance.

No adelantaría seating, app nativa, marketplace, registry, IA, hoteles o CRM de wedding planners. WataBoda y los grandes ecosistemas demuestran que esas funciones pueden crear valor, pero también evidencian que pertenecen a una fase de expansión, no al corazón mínimo que tenemos que ganar. También mantendría **D-4 a D-9 como provisionales**, tal como se ha acordado. La investigación no justifica cerrar unilateralmente esos puntos. Sí aporta señales:

**D-4:** UE/EUR + LatAm/USD es técnicamente razonable, pero implica fiscalidad, términos y proveedor de pago.

**D-5:** priorizar precio total transparente. La competencia directa va desde ~59 € de YesLovey —con la inconsistencia indicada— hasta 129–169 € de WataBoda, mientras WedSites utiliza $39/$99/$199. No recomiendo elegir un precio simplemente tomando la media. **D-6:** 4 composiciones × 2 paletas sirve como base técnica, no necesariamente como catálogo comercial.

**D-7:** YouTube-only reduce almacenamiento y complejidad, pero cualquier reproducción debe respetar restricciones del navegador y `prefers-reduced-motion`/control del usuario.

**D-8:** 30 días puede ser razonable para borradores, pero el RGPD aconseja diseñar retención por finalidad; un borrador anónimo no tiene por qué tener el mismo TTL que una invitación publicada, un RSVP o un audit log. **D-9:** mantener magic links; la auditoría debe confirmar consumo atómico, TTL, cookies y redirects.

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