# 06 RESUMEN EJECUTIVO

> Documento reorganizado a partir del informe recuperado, NO el archivo original. Auditoría de código referida a 99232bf; validar nuevamente 3693491.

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

