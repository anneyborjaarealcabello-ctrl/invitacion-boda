# BUSINESS_LOGIC.md — Lógica de negocio

Cada regla lleva evidencia: **[V]** verificada · **[O]** observada (DOM/código cliente/legales/marketing) · **[I]** hipótesis + forma de validarla.

---

## BL-1 Documento de invitación (modelo central)

Toda invitación es **un documento JSON `D`** + **una plantilla `tpl`**. Todas las plantillas comparten el mismo esquema, por eso cambiar de plantilla conserva el contenido [V]. Estructura observada en el borrador local (`mp_draft`) [O]:

```jsonc
{
  "d": {
    "plantilla": "bruma", "idioma": "es", "slug": "...", "conector": "y",
    "novios": ["Nombre1", "Nombre2"], "monograma": "B & A",
    "fecha_iso": "...", "fecha_texto": "...", "fecha_corta": "...", "hora": "...",
    "lugar": "...", "maps_query": "...", "meta_desc": "...",
    "foto_hero": "url", "video_hero": "url", "musica_url": "url",
    "secciones": ["hero","saludo","countdown","ceremonia","fiesta","cronograma","galeria","cancion",
                  "ubicacion","dresscode","hoteles","hashtag","regalo","menu","transporte","agenda","rsvp"],
    "nav": { "saludo": "...", "countdown": "...", ... },
    "hero": { "etiqueta": "...", "scroll": "..." },
    "saludo": { "titulo": "...", "texto": "..." },
    "countdown": { "titulo": "...", "labels": ["días","horas","min","seg"] },
    "ceremonia": { "titulo","hora","lugar","direccion","maps_query","nota" },
    "fiesta":    { "titulo","hora","lugar","direccion","maps_query","nota" },
    "cronograma": { "titulo", "items": [{ "hora", "evento" }] },
    "galeria": { "titulo", "fotos": ["url"] },
    "cancion": { "titulo", "intro", "modo" },
    "ubicacion": { "titulo", "btn_mapa" },
    "dresscode": { "titulo","intro","caballeros","damas","paleta": ["#hex"] },
    "hoteles": { "titulo","intro","items": [{ "nombre","info","url" }] },
    "hashtag": { "titulo","texto" },
    "regalo": { "titulo","texto","contacto_nombre","contacto_telefono","iban","alias","titular",
                "mesa": [{ "e": "emoji", "t": "título", "m": "monto/meta" }] },
    "rsvp": { "eyebrow","titulo","subtitulo","btn","nota","gracias_titulo","gracias_texto",
              "labels": { "nombre","viene","si","no","alergias","enviar" } },
    "footer": { "texto", "credito" },
    "sec_estilo": { "<seccion>": { "img": "url", "op": 100, "fit": "ancho" } },
    "menu": { "kicker","titulo","intro","nota","sin_iconos","grupos": [...] },
    "transporte": { ... }, "agenda": { ... }
  },
  "tpl": "bruma", "slug": "...", "clave": "...", "estado": "borrador", "t": 1792400000000
}
```

Reglas:

- **BL-1.1** Campo vacío ⇒ se usa el valor por defecto de la plantilla (`/motor/defaults.php`) [O: textos "vacío = el del diseño"].
- **BL-1.2** El orden de `secciones[]` define el orden de render; secciones ausentes = apagadas. `hero` siempre primera y no apagable [V].
- **BL-1.3** Secciones nuevas añadidas al producto aparecen apagadas con badge "nuevo" en borradores existentes [V].
- **BL-1.4** Markdown ligero en textos largos: `_x_` → cursiva, `**x**` → negrita [V]. Sanitizar HTML (el original tiene `mp-texto-seguro`).
- **BL-1.5** Monograma: si vacío se deriva de iniciales de `novios` + conector ("B & A") [V]. El lacre del sobre usa siempre letras, aunque haya logo [V].
- **BL-1.6** Hashtag vacío ⇒ `#Matrimonio` + Nombre1 + Nombre2 sin espacios/acentos [V: "#MatrimonioAlmaRicardo"].
- **BL-1.7** Lugar (sección `ubicacion`) vacío ⇒ toma nombre y dirección de la ceremonia [V].
- **BL-1.8** Agenda: fecha/hora = `countdown`/`fecha_iso`; lugar = ceremonia; duración seleccionable {2,3,4,5,6,7,8,10,12} h; recordatorio 1 día antes [V].
- **BL-1.9** Datos bancarios: si IBAN y alias vacíos ⇒ la caja bancaria no se muestra [V]. Etiquetas por defecto según idioma: ES "CBU / IBAN" + "Alias"; PT "Pix / Dados bancários"; IT/EN "IBAN" [O].
- **BL-1.10** Con playlist externa elegida en "Nuestra canción", el RSVP deja de pedir "canción dedicada" [V].
- **BL-1.11** "Saber quién les transfirió" viene apagado si hay mesa de regalos (evita doble formulario) [V].
- **BL-1.12** Video de portada: YouTube (autoplay, mudo, loop) o MP4 ≤ 20 MB, 20–40 s, 720p/1080p [V]. Validar tamaño en cliente y servidor.

## BL-2 Estados de la invitación

| Estado | Descripción | Transición |
|---|---|---|
| `local` | Solo en localStorage, sin slug | → `borrador` al dar email (guardar.php) |
| `borrador` | En servidor con `slug` + `clave` (secreto de edición) | → `publicada` tras pago confirmado; → `eliminada` tras inactividad ("breve periodo" [I]: proponer 30 días, configurable) |
| `publicada` | Link público activo, RSVP y extras activos | → `expirada` a los 12 meses de la fecha del evento [O] |
| `expirada` | Offline (o página "esta invitación ya no está disponible") [I] | → eliminada según retención |
| `suspendida` | Por incumplimiento de términos [O] | manual |

Atributos de edición: `ediciones_restantes` (int) e `ilimitadas` (bool) devueltos por `guardar.php` [O] → existe (o existió) un límite de ediciones post-publicación; marketing dice "ilimitadas". **Decisión para nuestro producto**: `ilimitadas=true` por defecto, contador opcional por configuración.

## BL-3 Identidad y acceso

- No hay cuenta tradicional antes del pago. Acceso al borrador = **link privado de edición** (`slug` + `clave`) [O términos].
- Al publicar se envía por email una **clave de acceso al panel** (email + clave) [V pantalla login].
- Recuperación: "¿Olvidaron su clave?" → formulario email (CSRF) [V].
- Hipótesis [I]: una pareja = un email = N invitaciones. Validar creando dos borradores con el mismo email.

## BL-4 Precios y mercados

- Endpoint `precios.php` devuelve `monedas` (usd, eur, ars, brl con valores y textos formateados) y `mercados` {argentina, europa, brasil, latam} con `moneda` (mostrada) y `cobra_en` (cobrada) [V].
- `por_idioma`: es→latam, it→europa, pt→brasil, en→latam [V]. Sin embargo, desde España con idioma ES se mostró 76 € ⇒ **el mercado se decide por geolocalización IP con fallback al idioma** [I; validar con VPN].
- Argentina: muestra USD y cobra el equivalente en ARS vía MercadoPago al tipo del momento [O].
- Precio tachado (`tachado`) siempre visible como ancla ("precio especial por tiempo limitado") [V]. ⚠ Revisar cumplimiento de la Directiva Ómnibus (precio anterior real de 30 días) antes de replicar.
- Impuestos indirectos según país, mostrados antes de pagar [O].
- Códigos promocionales: 1 uso por invitación, no acumulables, con fecha de validez; caducados ⇒ precio general [O].
- Segunda invitación (otro evento, otros invitados): 50 % (manual) [O].

### Cálculo del total

```
base        = precios[mercado].invitacion
descuento   = codigo válido ? (tipo=% ? base*pct : importe) : 0
total       = max(0, base - descuento) (+ impuestos si aplica)
moneda_cobro= mercados[mercado].cobra_en ; si cobra_en≠moneda ⇒ convertir con tipo del día (ARS)
```

Ejemplo verificable: mercado europa, sin código ⇒ "Total, por única vez 76 €" [V].

## BL-5 Pago y publicación

1. Precondición: borrador en servidor + email + 2 consentimientos obligatorios (privacidad; inicio inmediato con pérdida del desistimiento UE) [V].
2. `pagar.php` / `checkout-*.php` crea sesión de pago con `{slug, clave}` [O].
3. Webhook/retorno → `confirmar-pago.php` ⇒ estado `publicada`, se genera link público, email con link + clave de panel, WhatsApp opcional con el link [O].
4. El contrato se perfecciona con la confirmación del pago [O].
5. Fallo de tarjeta ⇒ ofrecer PayPal y contacto humano [O].
6. En MercadoPago se oculta PayPal [O].
7. Factura opcional: se solicita antes de pagar y se envía por email en 48 h [O].

## BL-6 Diseño a medida

- Total 190; seña 30 % (57) al encargar; saldo 70 % (133) al publicar [V precios].
- Primera propuesta en 24–72 h; si no gusta ⇒ reembolso 100 % de la seña respondiendo al email; tras aceptar la 1.ª propuesta la seña no es reembolsable [O].
- Incluye dominio .com 1 año (según disponibilidad) [O].
- La plantilla resultante es privada (`priv: true`) y solo visible para la pareja (se lista en `orden.php → lule[]`) [V].

## BL-7 RSVP

Entradas [O, formulario de la demo]: `evento` (hidden: slug), `website` (honeypot), `your-name`*, `your-email`, `presenza`* (si/no), `menu-into` (alimentación), `cancion-dedicada`, + acompañantes/niños/preguntas propias si están activados.

Reglas:

- Nombre y sí/no siempre presentes; el resto configurable [V].
- Máximo **6 preguntas propias** (tipo "pregunta" con respuesta → panel) + avisos (solo texto) [O precio/V editor].
- Si honeypot no vacío ⇒ descartar sin error visible [I].
- Canal email: notificar a `rsvp.email` de la pareja; canal WhatsApp: registrar primero (`sendBeacon`) y luego abrir `wa.me/<tel>?text=` con líneas `Etiqueta: valor` [O].
- Si el invitado dejó email ⇒ email de confirmación con fecha, lugar y botón para agendar; texto editable desde el panel [O].
- Re-envío del mismo invitado ⇒ **actualiza** su respuesta, no duplica [O FAQ]. Clave de deduplicación hipotética: (invitación, email normalizado) o (invitación, nombre normalizado) [I; validar enviando dos veces].
- Las alergias son dato de salud (categoría especial RGPD) ⇒ consentimiento explícito y aviso "Al confirmar, tus datos se comparten con la pareja…" [V].
- Fecha límite "Por favor confirma antes del …" es texto informativo; [I] no bloquea envíos tardíos.

## BL-8 Regalos

- La plataforma **no procesa dinero** ni cobra comisión; transferencias directas [O].
- Aviso de regalo: `{a:"aviso", slug, item, nombre*, mensaje, website}` + checkbox obligatorio "Ya hicimos la transferencia" [O]. No es comprobante de pago.
- Lista pública de contadores `{a:"lista", slug}` ⇒ muestra nº de avisos por ítem y destaca "el más elegido" solo si hay ≥ 2 avisos y un único máximo [O].
- "✨ Sugerir una guía de montos" ⇒ genera montos sugeridos por ítem (posible IA) [I].
- Hasta 2 cuentas bancarias, 1 QR, 1 link externo; orden interno de bloques {texto, datos bancarios, mesa} configurable [V].

## BL-9 Playlist y canción

- Modo `dedicar`: el input de canción se suma al RSVP [V].
- Modo `playlist`: POST `{a:"tema", slug, nombre, cancion}`; ambos obligatorios; nombre recordado en `localStorage.mp_nombre` [O].
- Modo `externa`: botón abre link (Spotify u otro) [V].

## BL-10 Galería de invitados

- Se activa desde el panel tras publicar; genera link + QR imprimible [V texto editor].
- Subida sin registro ni app; fotos y vídeos [O].
- Moderación: la pareja puede eliminar; el operador puede retirar sin aviso [O].
- Retención: hasta **30 días tras la fecha del evento**, aviso por email previo, descarga ZIP [O].
- Límites de tamaño/número: desconocidos [I; proponer 50 MB/vídeo, 15 MB/foto, 2.000 archivos].

## BL-11 Links personalizados

- Una sola invitación para todos; opcionalmente link con nombre del invitado y nº de lugares reservados [O FAQ].
- La invitación saluda por el nombre y (hipótesis) limita acompañantes del RSVP al nº de lugares [I].
- Hipótesis de formato: `/<slug>?i=<token>`; recomendamos token opaco (no nombre en claro) para privacidad.

## BL-12 Organizador de mesas (add-on)

- Precios: estándar 14,99 / XL 24,99 / upgrade 10 [V endpoint]; diferencia probable = nº de mesas/invitados [I].
- Página pública "¿En qué mesa estoy?" muestra solo nombre y mesa [O términos]; "Cartel con QR" [O].

## BL-13 Dominio propio

- `dominio.php?n1=&n2=` sugiere dominios disponibles a partir de nombres ASCII-normalizados [O].
- Pago único primer año (25), a nombre de la pareja, redirige a la invitación en "pocas horas", sin renovación automática; si expira, la invitación sigue en el dominio principal [O].

## BL-14 Retención y privacidad

| Dato | Retención |
|---|---|
| Borrador no pagado | "breve periodo" (no especificado) [O] |
| Invitación publicada | hasta 12 meses tras el evento [O] |
| Galería de invitados | 30 días tras el evento [O] |
| Facturación | 5–10 años según país [O] |
| RSVP | mientras la pareja los necesite [O] |
| Soporte (email/WhatsApp) | 2 años desde la última interacción [O] |
| Marketing | hasta baja [O] |

Roles RGPD: la pareja es **responsable** de los datos de invitados; la plataforma es **encargada** [O] ⇒ necesitamos DPA en términos.

## BL-15 Atribución y partners

- Parámetros `ref`, `gclid`, `fbclid`, UTM se guardan en localStorage con timestamp; se envían en `guardar.php` solo si tienen < 90 días [O].
- `ref` sanitizado a `[a-z0-9-]`, máx. 40 [O]; `gclid` a `[A-Za-z0-9_.-]`, máx. 200 [O].
- Comisión partner: US$ 12 por boda pagada atribuida; liquidación mensual [O].

## BL-16 Checklist de completitud (6 ítems) [O código]

| Ítem | Condición de "hecho" | Abre |
|---|---|---|
| Su foto de portada | `D.foto_hero` no vacío | hero |
| La fecha de la boda | `D.fecha_iso` ≠ default | countdown |
| Dónde es la ceremonia | `D.ceremonia.lugar` ≠ default | ceremonia |
| Sus palabras de bienvenida | `D.saludo.texto` ≠ default | saludo |
| Sus fotos en la galería | `D.galeria.fotos` ≠ default | galeria |
| Adónde llegan las confirmaciones | `D.rsvp.email` no vacío | rsvp |

## BL-17 Validaciones (lista consolidada)

| Campo | Regla propuesta | Observado |
|---|---|---|
| Nombres | 1–40 caracteres, trim, obligatorio | Requeridos [I] |
| Fecha boda | Fecha válida entre hoy−1 año y hoy+5 años | ⚠ Acepta año 0027 [V] — no replicar |
| Email | RFC 5322 básico | `type=email` [V] |
| WhatsApp | E.164 con prefijo país | Prefijo con bandera [V] |
| URLs (YouTube, Pinterest, hoteles, listas) | https, dominio válido | — |
| Imágenes | jpg/png/webp/heic → convertir a webp, máx. 15 MB | Uploads se sirven como `.png/.webp` en `/motor/uploads/` [V] |
| MP3 | ≤ 15 MB [I] | — |
| MP4 | ≤ 20 MB, 20–40 s | [V texto] |
| Preguntas propias | ≤ 6 | [O] |
| Honeypot | vacío | [O] |
