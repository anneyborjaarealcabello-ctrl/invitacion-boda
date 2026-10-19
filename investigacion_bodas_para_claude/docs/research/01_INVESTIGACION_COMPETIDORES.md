# 01 INVESTIGACION COMPETIDORES

> Documento reorganizado a partir del informe recuperado, NO el archivo original. Auditoría de código referida a 99232bf; validar nuevamente 3693491.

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

