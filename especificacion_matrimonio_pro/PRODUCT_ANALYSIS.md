# PRODUCT_ANALYSIS.md — Auditoría de Matrimonio.pro

> Fecha de la auditoría: 19/10/2026 · Método: exploración con Claude in Chrome (sesión anónima, sin cuenta), lectura de páginas públicas, legales y código cliente servido al navegador, pruebas con datos ficticios ("Lucía & Tomás").
> Leyenda de evidencia usada en todos los documentos: **[V]** verificada por interacción · **[O]** observada visualmente / en DOM o código cliente · **[I]** inferida, pendiente de validar · **[NA]** no accesible.

---

## 1. Identificación

| Campo | Valor | Evidencia |
|---|---|---|
| URL proporcionada | `https://share.google/M7l3BO42ycbJRTqQ4` | — |
| Redirección final | `https://app.matrimonio.pro/crear/?gclid=…` (enlace de campaña Google Ads) | [V] |
| Nombre comercial | **Matrimonio.pro** | [V] |
| Dominios | `matrimonio.pro` (web de marketing, blog, legales) · `app.matrimonio.pro` (aplicación: `/crear/`, `/panel/`, `/motor/*.php`) | [V] |
| Categoría | SaaS B2C de **invitaciones de boda digitales / web de boda** con RSVP, mesa de regalos y galería de invitados | [V] |
| Idiomas | Español, Italiano, Português (BR), English | [V] |
| Mercados de precios | `europa` (EUR), `argentina` (USD mostrado, cobro en ARS), `brasil` (BRL), `latam` (USD) | [V] (endpoint público `/motor/precios.php`) |
| Operador | Trabajador autónomo con sede en Italia (régimen forfettario); ley aplicable italiana/UE | [O] (Términos) |
| Antigüedad declarada | "Años haciendo invitaciones personalizadas" | [O] |
| Tracción visible | Contador "+1310 parejas ya empezaron" (dinámico, `/motor/contador.php`), "4 parejas están creando la suya ahora", Trustpilot 4,4/5 con 12 opiniones | [O] |

## 2. Propuesta de valor

Frase principal: *"La página web de su boda, lista en minutos. Toda su boda en un link. La ven terminada antes de pagar."*

Pilares observados:

1. **Crear ahora, pagar después**: se arma la invitación completa sin registro ni tarjeta; se paga solo al publicar. [V]
2. **Personalización inmediata**: los 61 diseños se muestran ya con los nombres de la pareja. [V]
3. **Edición en vivo WYSIWYG** sobre una vista previa de móvil: tocar un texto y editarlo; secciones on/off y reordenables. [V]
4. **"Mucho más que una invitación"**: web de boda con RSVP, mapas, cronograma, menú, transporte, hoteles, dress code, regalos sin comisión, galería de invitados, playlist, agenda en calendario. [V/O]
5. **Efecto "wow"**: sobre lacrado / puertas con apertura animada, música, links personalizados por invitado. [V]
6. **Sin papel** (argumento ecológico y de coste). [O]
7. **Panel privado** post-pago con confirmaciones, export Excel, organizador de mesas, fotos de invitados. [O — NA para verificación]

## 3. Usuarios objetivo

| Segmento | Necesidad | Evidencia |
|---|---|---|
| Parejas que se casan (ES/IT/PT-BR/LatAm, móvil-first, comparten por WhatsApp) | Invitación bonita, rápida, barata y que centralice la información | [O] |
| Invitados (usuarios secundarios, sin cuenta) | Abrir el link, ver info, confirmar, regalar, subir fotos | [V] (demo) |
| Wedding planners / organizadores | Revender o recomendar invitaciones a cambio de comisión | [O] (`/partners/`) |
| Parejas que quieren algo exclusivo | Diseño 100% a medida por diseñadora humana ("Lule") | [O] |

## 4. Problemas que resuelve

- Coste y lentitud de invitaciones a medida (días de idas y vueltas).
- Perseguir confirmaciones por WhatsApp/planillas → RSVP estructurado + panel + Excel.
- Preguntas repetidas de invitados (dónde, cuándo, cómo llegar, dress code, hoteles).
- Momento incómodo de los regalos → datos bancarios con botón copiar + "mesa de regalos" simbólica con aviso.
- Fotos dispersas en móviles de invitados → galería de invitados con QR y descarga ZIP.
- Cambios de última hora → se edita el link, no se reimprime.

## 5. Modelo de negocio

**Pago único por evento**, sin suscripción. Precios obtenidos del endpoint público `/motor/precios.php` el 19/10/2026 [V]:

| Concepto | EUR | USD | ARS | BRL | Notas |
|---|---|---|---|---|---|
| Publicar invitación (plantilla) | 76 € | US$ 67 | AR$ 102.000 | R$ 259 | Precio "tachado" de anclaje: 89 €/US$ 89/AR$ 135.000/R$ 469 ("precio especial por tiempo limitado") |
| Diseño a medida (total) | 190 € | US$ 190 | AR$ 287.000 | R$ 1.190 | 2 pagos: seña 30 % (57) + saldo 70 % (133) al publicar |
| Dominio propio (1 año) | 25 € | US$ 25 | AR$ 38.000 | R$ 129 | Upsell post-pago; sin renovación automática |
| Organizador de mesas | 14,99 € | US$ 14,99 | AR$ 23.000 | R$ 79 | Add-on (inferido desde clave `mesas`) [I] |
| Organizador de mesas XL | 24,99 € | US$ 24,99 | AR$ 38.000 | R$ 129 | Add-on [I] |
| Upgrade mesas → XL | 10 € | US$ 10 | AR$ 15.000 | R$ 50 | [I] |
| Segunda copia (2 eventos con invitados distintos) | 50 % del precio | | | | Gestión manual por contacto [O] |

Otras fuentes de ingreso/adquisición:

- **Programa de partners**: comisión US$ 12 (~30 %) por boda pagada que llega con `?ref=` del partner; atribución 90 días en el navegador; liquidación mensual. [O]
- **Códigos de descuento** (un uso por invitación, no acumulables). [O]
- **Factura opcional** (empresa / Italia: codice fiscale, P.IVA, SDI/PEC). [O]
- Pasarelas: **Stripe** (tarjeta), **PayPal** (alternativa), **MercadoPago** (Argentina en ARS; Brasil). Pix mencionado para Brasil en FAQ. [O]
- Adquisición: Google Ads (gclid), Meta Ads (fbclid), UTM, SEO/blog, Trustpilot. [V/O]

### Limitaciones por plan

| Elemento | Antes de pagar (borrador) | Plan "Publicar" | Plan "A medida" |
|---|---|---|---|
| Elegir/cambiar diseño, editar todo | ✔ [V] | ✔ | Diseñado por el equipo |
| Ver resultado | ✔ con marca de agua "VISTA PREVIA · SE LIBERA AL PUBLICAR" [V] | Sin marca de agua | — |
| Link público compartible | Solo link de previsualización para la pareja [O] | ✔ link `matrimonio.pro/<slug>` + links por invitado | ✔ |
| RSVP / galería de invitados / links con nombre | No activos | ✔ ("se activan al publicar") [O] | ✔ |
| Panel privado | ✘ | ✔ [NA] | ✔ |
| Modificaciones | Ilimitadas | "Ilimitadas" (marketing) — pero la pantalla post-pago menciona "3 modificaciones más" con el link de edición → **contradicción** (ver OPEN_QUESTIONS) [O] | ✔ |
| Tiempo online | Borrador se elimina tras "breve periodo" | 12 meses tras la fecha del evento | ídem + dominio .com 1 año |
| Fotos de invitados | — | Se borran 30 días tras el evento (aviso previo por email) | ídem |
| Publicidad | — | Sin anuncios; línea "Creado con Matrimonio.pro" en el pie no editable [V] | — |

## 6. Mapa del producto (alto nivel)

```
matrimonio.pro (marketing)                 app.matrimonio.pro
 ├─ Landing (/, /it/, /pt/, /en/)            ├─ /crear/  (constructor SPA de una página, 6 "pasos")
 ├─ Landings SEO (/web-de-boda/, …)          │    wizard → reveal → galería → editor → pago → listo
 ├─ Blog (/blog/…)                           ├─ /panel/  (login email + clave; panel post-pago) [NA]
 ├─ Partners (/partners/)                    ├─ /motor/demo.php  (invitación demo pública)
 ├─ Legales (/legal/*, /arrepentimiento/)    ├─ /motor/recuerdos.php?slug=… (galería de invitados)
 └─ Demo embebida (iframe → /motor/demo.php) └─ /motor/*.php (API JSON) · matrimonio.pro/<slug> (invitación publicada) [I]
```

## 7. Conclusiones clave para nuestro producto

1. El **núcleo diferencial** es el embudo "sin fricción": nombres → diseños personalizados → editor → muro de pago al publicar. El MVP debe replicar este embudo completo.
2. El **motor de plantillas** (JSON de contenido + plantilla visual + estilos por sección) es la pieza técnica central; todas las plantillas comparten el mismo esquema de datos (cambiar de plantilla no pierde contenido).
3. La **experiencia del invitado** (apertura animada, música, RSVP) es lo que la pareja compra.
4. El **panel** no pudo auditarse (requiere pago); su especificación en este paquete se basa en lo publicado en marketing y FAQ, marcado como [O]/[I].

## 8. Límites de esta auditoría

- **No accesible**: panel privado, invitación publicada real, flujo de pago real, emails transaccionales, galería de invitados real, organizador de mesas, página "¿En qué mesa estoy?", chat de diseño a medida, asistente de WhatsApp "Claudia".
- No se enviaron formularios con datos (email de publicación, RSVP, avisos de regalo, chat de soporte) para no crear registros ni mensajes en el sistema real sin autorización expresa.
- El borrador real del usuario ("Borja & Anne") se consultó solo en lectura; las pruebas de edición se hicieron con un borrador ficticio y el borrador original se restauró y se verificó.
