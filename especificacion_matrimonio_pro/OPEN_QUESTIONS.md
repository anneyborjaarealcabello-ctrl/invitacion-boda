# OPEN_QUESTIONS.md — Riesgos, dudas abiertas y bloqueos

## 1. Bloqueos de la auditoría (secciones no analizadas)

| # | Área | Motivo | Cómo desbloquear | Impacto en la spec |
|---|---|---|---|---|
| B-1 | Panel privado (`/panel/`) | Requiere email + clave que solo se envían tras pagar | Comprar una publicación (76 €) con datos de prueba y pedir reembolso dentro de la garantía, o pedir una demo al proveedor | Panel descrito solo por marketing/FAQ ([O]); campos exactos, filtros y Excel por confirmar |
| B-2 | Pago real y emails transaccionales | No se ejecutan compras sin autorización | Ídem B-1 | Contenido de emails, textos de factura y pantalla post-pago real |
| B-3 | Invitación publicada real (`/<slug>`) | Ninguna pública conocida | Pedir un link a un cliente o usar B-1 | Personalización por invitado, página de mesas, galería real |
| B-4 | Envío del email de publicación / RSVP / avisos / chat IA | No se enviaron formularios que crean registros o mensajes reales | Autorización explícita para usar un email de prueba | Validaciones server-side, mensajes de error, deduplicación |
| B-5 | Organizador de mesas, "¿En qué mesa estoy?", cartel QR | Dentro del panel / add-on | B-1 + compra add-on | Modelo de mesas inferido |
| B-6 | Diseño a medida (chat "Lule") y asistente WhatsApp "Claudia" | Requieren iniciar conversación y/o pago de seña | Contacto directo | Flujo a medida inferido |
| B-7 | Programa de partners (registro y panel de partner) | Registro con datos reales | Registrarse con autorización | Detalle de panel partner |
| B-8 | Mapeo exacto plantilla→categorías/colores | El script de filtrado falló de forma intermitente en la extensión | Repetir manualmente chip por chip | Solo afecta a datos semilla |

## 2. Contradicciones e incoherencias detectadas en el original

| # | Observación | Fuente | Decisión propuesta |
|---|---|---|---|
| C-1 | Marketing: "modificaciones ilimitadas"; pantalla post-pago: "Con él pueden hacer **3 modificaciones más**"; API devuelve `ediciones_restantes` e `ilimitadas` | Landing / DOM paso-listo / código `guardar.php` | Ediciones ilimitadas; mantener flag configurable |
| C-2 | FAQ (HTML servido) dice "US$ 67"; navegador en España muestra "76 €" | WebFetch vs navegador | Mercado por geolocalización; textos de FAQ con variables de precio |
| C-3 | Contador "+270"/"+300" en HTML estático vs "+1310" dinámico | HTML vs `contador.php` | Renderizar el contador en servidor (sin parpadeo) |
| C-4 | Fecha con año 0027 aceptada; agenda muestra "0027-06-26 18:00" | Editor (V) | Validar rango de fecha (AT-03) |
| C-5 | Términos: "precio especial por tiempo limitado" con tachado fijo | Landing/precios | Revisar Directiva Ómnibus antes de usar precios tachados |
| C-6 | Terminos hablan de "enlace privado de edición" como única identidad; login de panel usa email + clave | Términos / `/panel/` | Unificar: magic link por email + `editKey` |
| C-7 | Carga inicial del constructor ~10–15 s | Observado | Objetivo < 3 s (RNF-02) |

## 3. Preguntas de producto para decidir (nosotros)

1. **Nombre, marca e identidad visual** propios (no podemos usar "Matrimonio.pro" ni sus diseños).
2. **Mercados de lanzamiento**: ¿solo España/UE (EUR, Stripe) o también LatAm desde el día 1 (MercadoPago)?
3. **Precio**: ¿replicar 76 €/US$ 67 o posicionarse distinto? ¿Freemium con marca de agua publicada?
4. **Catálogo inicial**: ¿cuántas plantillas en MVP (propuesta: 8) y quién las diseña (ilustraciones/bordados/acuarelas propias o con licencia comercial)?
5. **Biblioteca musical**: ¿licencias (YouTube Audio Library no permite redistribuir fuera de YouTube; usar pistas con licencia comercial o solo enlaces de YouTube)?
6. **WhatsApp**: ¿API oficial (coste por conversación y aprobación) o solo enlaces `wa.me` en MVP?
7. **Identidad**: ¿magic link sin contraseña (propuesto) o email + contraseña como el original?
8. **Retención de borradores**: el original dice "breve periodo"; ¿30 días?
9. **Límites de la galería de invitados** (tamaño, número, vídeo) y coste de almacenamiento.
10. **Organizador de mesas**: ¿qué diferencia "estándar" de "XL"? (propuesta: 15 vs 40 mesas / 150 vs 400 invitados).
11. **Diseño a medida**: ¿lo ofrecemos? Requiere equipo de diseño.
12. **Facturación** multi-país (IVA OSS UE, Argentina, Brasil) y entidad legal.
13. **Indexación**: ¿invitaciones `noindex` por defecto?
14. **Otros eventos** (bautizos, cumpleaños): el original solo hace bodas; ¿generalizamos el modelo (`eventType`)?
15. **IA**: ¿asistente de ayuda y "sugerir guía de montos" en MVP o después?

## 4. Hipótesis pendientes de validación (del análisis)

| # | Hipótesis | Validación |
|---|---|---|
| H-1 | El mercado se decide por IP con fallback a idioma | VPN AR/BR/US y comparar precios |
| H-2 | RSVP deduplica por email o nombre normalizado | Enviar dos RSVPs iguales en una invitación publicada |
| H-3 | El link por invitado limita el nº de acompañantes | Crear link con 2 lugares y probar |
| H-4 | ↺ en tarjetas de la galería alterna variante/vista del sobre | Clic y observar |
| H-5 | Los borradores se eliminan a los ~30 días | Crear borrador y monitorizar |
| H-6 | "Sugerir una guía de montos" usa IA | Probar el botón |
| H-7 | El honeypot rechaza silenciosamente | Enviar con `website` relleno en entorno propio |
| H-8 | La fecha límite de RSVP no bloquea respuestas | Publicar con fecha pasada |
| H-9 | BD MySQL en Hostinger | Irrelevante para construir |

## 5. Riesgos

| # | Riesgo | Prob. | Impacto | Mitigación |
|---|---|---|---|---|
| R-1 | **Propiedad intelectual**: copiar plantillas, textos, ilustraciones, sobres o nombres de diseños del original | Media | Alto | Arte 100 % propio o licenciado; redactar textos propios; no usar sus assets/URLs; revisión legal |
| R-2 | Coste y tiempo de producir plantillas de calidad "premium" | Alta | Alto | Empezar con 8; sistema de tokens para variantes de color; pipeline de diseño |
| R-3 | Rendimiento en navegadores in-app (WhatsApp/Instagram) con vídeo/música | Media | Alto | Pruebas en dispositivos reales; fallbacks; autoplay solo tras gesto |
| R-4 | Datos de salud (alergias) y bancarios → RGPD | Media | Alto | Cifrado de columnas, DPA, minimización, retención |
| R-5 | Spam/abuso en RSVP, regalos y galería pública | Media | Medio | Rate-limit, honeypot, Turnstile, moderación, límites |
| R-6 | Contenido ilícito subido por invitados | Baja | Alto | Moderación por la pareja, reporte, retirada, términos |
| R-7 | Dependencia de pasarelas y conversión ARS | Media | Medio | Adaptadores, tipo de cambio diario, reconciliación |
| R-8 | Aprobación WhatsApp Business API | Media | Medio | MVP con `wa.me` |
| R-9 | Licencias musicales | Media | Medio | Solo enlaces YouTube o pistas con licencia comercial |
| R-10 | Prácticas de urgencia/precio tachado sancionables | Media | Medio | Mostrar precio anterior real o eliminar el tachado |
| R-11 | Picos de tráfico el día del envío | Media | Medio | ISR + CDN; pruebas k6 |
| R-12 | Pérdida del `editKey` por la pareja | Alta | Bajo | Recuperación por email (magic link) |

## 6. Estado de la auditoría

La auditoría **no está completa**: el panel privado, el pago real, los emails, la invitación publicada real, el organizador de mesas, la galería de invitados real y el diseño a medida no se pudieron analizar desde dentro (B-1…B-7). El resto de la aplicación pública (landing, legales, constructor completo, editor con sus 21 formularios, vista previa, modal de publicación, pantalla de pago y pantalla post-pago en DOM, demo del invitado, login del panel, asistente de ayuda) se exploró y documentó. Para cerrar los huecos, el paso con más valor es **B-1** (una compra de prueba con reembolso), que requiere tu autorización y tu intervención para pagar.
