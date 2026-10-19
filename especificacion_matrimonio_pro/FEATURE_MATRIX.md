# FEATURE_MATRIX.md — Inventario funcional

**Estado de verificación**: V = verificada mediante interacción · O = observada visualmente / en DOM o código cliente · I = inferida, pendiente de validación · NA = no accesible.
**Plan**: Gratis = disponible sin pagar (borrador) · Pago = requiere publicar (pago único) · Add-on = pago adicional · ? = no comprobado.
**Prioridad**: P0 = MVP imprescindible · P1 = MVP deseable · P2 = equivalencia completa · P3 = opcional.

## M1 · Marketing y adquisición

| ID | Funcionalidad | Descripción | Acción usuario | Entradas | Procesamiento | Resultado | Reglas de negocio | Dependencias | Prior. | Estado | Plan |
|---|---|---|---|---|---|---|---|---|---|---|---|
| F-001 | Landing multi-idioma | Home con propuesta de valor, pasos, features, precios, reseñas, FAQ, blog | Navegar | — | Render estático por idioma (`/`, `/it/`, `/pt/`, `/en/`) | Página | Precio mostrado según mercado del visitante | M12 | P1 | V | Gratis |
| F-002 | Demo de invitación embebida | Mockup de móvil con invitación demo interactiva ("Toca el sobre") | Tocar sobre | — | iframe a `/motor/demo.php` | Invitación demo completa | Datos ficticios fijos | M9 | P1 | V | Gratis |
| F-003 | Contador social | "+N parejas ya empezaron", "N parejas creando ahora" | — | — | GET `/motor/contador.php` → `{parejas}` | Número actualizado | Solo se pinta si n ≥ 1 | Analítica | P3 | O | Gratis |
| F-004 | Reseñas | Bloque de reseñas Trustpilot (nota, extractos, enlace) | Ver / "Ver más" | — | Datos estáticos o sincronizados [I] | Carrusel de reseñas | Publicación de reseñas solo con autorización | — | P3 | O | Gratis |
| F-005 | FAQ acordeón | 18 preguntas en `<details>` | Expandir | — | Client-side | Respuesta | — | — | P2 | V | Gratis |
| F-006 | Blog | Artículos SEO (privacidad indica que se redactan con IA) | Leer | — | CMS [I] | Artículos | — | IA [I] | P3 | O | Gratis |
| F-007 | Landings SEO | `/invitaciones-de-boda-digitales/`, `/web-de-boda/`, `/invitaciones-de-boda-whatsapp/` | Navegar | — | Estático | Página | — | — | P3 | O | Gratis |
| F-008 | Banner de cookies | Rechazar no esenciales / Aceptar todo | Clic | Elección | Guarda `mp_cookie_consent` (12 meses); carga gtag/Meta Pixel solo con consentimiento | Consentimiento | RGPD | M15 | P0 | V | Gratis |
| F-009 | Atribución de campañas | Captura `gclid`, `fbclid`, UTM, `ref` (partner) | Llegar con URL | Query params | Sanitiza y guarda en localStorage con timestamp; se envía a `guardar.php` si < 90 días | Atribución en el pedido | Ventana 90 días; ref `[a-z0-9-]{≤40}` | M13 | P1 | O | — |

## M2 · Onboarding (wizard)

| ID | Funcionalidad | Descripción | Acción usuario | Entradas | Procesamiento | Resultado | Reglas | Dependencias | Prior. | Estado | Plan |
|---|---|---|---|---|---|---|---|---|---|---|---|
| F-010 | Pantalla de carga | Logo + barra % "Preparando su invitación…" | Esperar | — | Precarga catálogo, entradas, precios | Muestra paso | Se observaron ~10–15 s | — | P2 | V | Gratis |
| F-011 | Paso 1: nombres | "¿Cómo se llaman?" Nombre 1 & Nombre 2 | Escribir | 2 nombres | Guarda `mpNombres` en localStorage | Nombres en todos los diseños | Ambos obligatorios para continuar [I] | — | P0 | V | Gratis |
| F-012 | Paso 2: fecha | "¿Cuándo es el gran día?" o "Todavía no tenemos fecha" | Elegir fecha | date | Guarda `mpFecha` | Cuenta regresiva propia | Opcional. **Bug**: acepta año 0027 | — | P0 | V | Gratis |
| F-013 | Paso 3: estilo | 8 estilos (Románticas, Elegantes, Playa, Boho & Campo, Clásicas & Florales, De noche, Divertidas, Originales) o "Todavía no lo sabemos" | Elegir | estilo | Guarda `mpPref {est, col}` | Orden/selección de propuestas | Opcional | F-014 | P1 | O | Gratis |
| F-014 | Reveal de propuestas | Muestra un diseño completo a la vez, ya personalizado: "Me gusta este diseño" / "Quiero ver otro" / "Ver los +50 diseños" | Elegir | — | Algoritmo de recomendación por estilo [I] | Entra al editor o a galería | — | Catálogo | P1 | O | Gratis |
| F-015 | Reanudar borrador | Modal "Encontramos la invitación de X & Y que estaban armando": Seguir / Empezar de nuevo | Clic | — | Lee `mp_draft` de localStorage | Editor restaurado o borrado del borrador local | "Empezar de nuevo" elimina `mp_draft` (mantiene nombres) | Persistencia | P0 | V | Gratis |
| F-016 | Indicador de pasos | 4 puntos en cabecera (diseño → editor → resultado → pago) | — | — | — | Orientación | — | — | P2 | V | Gratis |

## M3 · Catálogo de diseños

| ID | Funcionalidad | Descripción | Acción usuario | Entradas | Procesamiento | Resultado | Reglas | Dependencias | Prior. | Estado | Plan |
|---|---|---|---|---|---|---|---|---|---|---|---|
| F-020 | Catálogo personalizado | 61 plantillas (59 públicas + ocultas), cada tarjeta con iniciales/nombres de la pareja | Ver | nombres | Orden desde `/motor/orden.php` (`orden`, `ocultas`, diseños privados "lule") | Grid de tarjetas | Plantillas `ocultas` no se listan; privadas (a medida) solo para su dueño | F-011 | P0 | V | Gratis |
| F-021 | Filtro por categoría | Chips: Todos, ♥ Favoritos, 8 estilos | Clic | categoría | Filtra client-side | Subconjunto | Una plantilla puede tener varias categorías [I] | F-020 | P1 | V | Gratis |
| F-022 | Filtro por color | 11 muestras + "todos" (dorado, rojo, rosa, naranja, verde, celeste, azul noche, lila, crema, negro) | Clic | color | Filtra por color dominante | Subconjunto | — | F-020 | P2 | O | Gratis |
| F-023 | Modos de vista | Mosaico / Carrusel (tarjetas grandes + flechas, teclas ← →) / Compacto | Clic | modo | Guarda `galVista` | Cambio de layout | — | — | P2 | V | Gratis |
| F-024 | Favoritos | Corazón en cada tarjeta | Clic | — | Guarda `mp_favs` (localStorage) | Filtro Favoritos | Local al navegador | — | P2 | O | Gratis |
| F-025 | Variante ↺ | Botón ↺ por tarjeta | Clic | — | Alterna vista sobre/portada o variante [I] | — | — | — | P3 | I | Gratis |
| F-026 | Paginación | "Cargar más diseños (49 más)" | Clic | — | Muestra siguiente lote (12 iniciales) | Más tarjetas | — | — | P2 | V | Gratis |
| F-027 | Ver completa / elegir | Tocar tarjeta abre la plantilla en el editor con los datos actuales | Clic | plantilla | `previsualizar.php` renderiza; el contenido se conserva | Editor | Cambiar diseño no pierde datos | M4 | P0 | V | Gratis |
| F-028 | Cambiar nombres desde galería | Chip "X & Y ✎ cambiar" con nombres + fecha | Editar | nombres, fecha | Re-render de tarjetas | Tarjetas actualizadas | — | F-011 | P1 | V | Gratis |
| F-029 | CTA diseño a medida | Bloque "¿Ninguno es el suyo?" → modal estilos (multi) → "Quiero mi invitación a medida" | Clic | estilos[] | POST `/motor/amedida.php` [I] / WhatsApp | Lead | 190 €, seña 30 % | M7 | P2 | O | Add-on |

## M4 · Editor

| ID | Funcionalidad | Descripción | Acción usuario | Entradas | Procesamiento | Resultado | Reglas | Dependencias | Prior. | Estado | Plan |
|---|---|---|---|---|---|---|---|---|---|---|---|
| F-040 | Vista previa móvil | Marco de teléfono con la invitación en iframe (`srcdoc`) | Ver/scroll | Documento D | POST `/motor/previsualizar.php?modo=editar` → HTML | Preview fiel | — | Motor de plantillas | P0 | V | Gratis |
| F-041 | Edición in-place | Tocar cualquier texto lo vuelve editable | Clic + escribir | texto | Actualiza campo de D mapeado al nodo | Texto cambiado | — | F-040 | P0 | V | Gratis |
| F-042 | Barra de formato | Negrita, Cursiva, A−/%/A+, alinear izq/centro/der | Clic | — | Estilo por nodo (tamaño %, alineación) | Formato | Markdown ligero `_cursiva_`, `**negrita**` en textareas | F-041 | P1 | V | Gratis |
| F-043 | Deshacer / Rehacer | Flechas en barra superior | Clic | — | Pila de historial de D | Estado anterior | Deshabilitado si pila vacía | — | P0 | V | Gratis |
| F-044 | Lista de secciones | Panel lateral: globales (Música, Tipografía, Colores, Animación de entrada), Portada (fija), 17 secciones con toggle on/off y ▲▼ | Toggle / ordenar | — | Actualiza `secciones[]` | Preview actualizado | Portada no se mueve ni apaga; secciones nuevas aparecen apagadas con etiqueta "nuevo" | — | P0 | V | Gratis |
| F-045 | Panel de edición de sección | Hoja inferior con formulario por sección, "Cancelar" / "Aplicar cambios ✓" | Editar | campos | Cambios temporales hasta aplicar | Sección actualizada | Cancelar descarta | M5 | P0 | V | Gratis |
| F-046 | Estilo por sección | "🎨 Colores y fondo de esta sección": colores (fondo, títulos, textos, detalles), imagen de fondo (propia, opacidad, encaje), adornos/separadores, tamaño, aire arriba/abajo, tipografías y tamaño de letra de la sección, "Volver al diseño original" | Editar | colores, img, % | Guarda en `sec_estilo[sec]` | Sección personalizada | Solo afecta a esa sección | Ornamentos | P1 | V | Gratis |
| F-047 | Checklist de completitud | Anillo "0/6 — Su invitación, paso a paso": foto portada, fecha, lugar ceremonia, bienvenida, fotos galería, email de confirmaciones | Clic ítem | — | Compara D con defaults de plantilla | Abre la sección pendiente | — | — | P1 | O | Gratis |
| F-048 | Tour guiado | 4 pasos (Su invitación, Las secciones, Sin miedo [deshacer], Cuando quieran [Ver resultado]) con Saltar/Siguiente/¡Listo! | Seguir | — | Guarda `mpTourVisto` | Onboarding | Se ofrece una vez | — | P2 | V | Gratis |
| F-049 | Cambiar plantilla | Vuelve a la galería manteniendo datos | Clic | — | — | Galería | — | M3 | P0 | V | Gratis |
| F-050 | Autosave local | Guarda borrador en localStorage `mp_draft` `{d, tpl, slug, clave, estado, t}` | Automático | D | `autosaveLocal()` | Persistencia local | — | — | P0 | O | Gratis |
| F-051 | Guardado servidor | `guardar.php` crea/actualiza borrador, devuelve `slug`, `clave`, `link`, `link_edicion`, `estado`, `ediciones_restantes`, `ilimitadas` | Al dar email | D + contacto | Persistencia en BD | Borrador recuperable | Requiere email | M7 | P0 | O | Gratis |
| F-052 | Toast "sección apagada" | Aviso al apagar sección con atajo a "Abrir Secciones" | — | — | — | Ayuda | — | — | P3 | O | Gratis |
| F-053 | Layout móvil del editor | Drawer "☰ Secciones" en pantallas pequeñas | Abrir | — | — | — | — | — | P1 | O | Gratis |

## M5 · Contenido por sección (formularios del editor)

| ID | Sección / ajuste | Campos editables (resumen) | Estado | Prior. |
|---|---|---|---|---|
| F-060 | Música de fondo (global) | URL YouTube · subir MP3 (`subir-audio.php`) · biblioteca (~18 pistas libres + "la del diseño" + "sin música") · autoplay sin preguntar (si off: modal "¿Entrar con música?") | V | P1 |
| F-061 | Tipografía (global) | Fuente títulos (10 opciones script/serif) · fuente textos (10 serif/sans) · vista previa con nombres | V | P1 |
| F-062 | Colores (global) | Paleta nombrada de la plantilla (p. ej. 10 tokens: Blanco, Papel, Bruma…) editable; sugerencias; restaurar originales | V | P0 |
| F-063 | Animación de entrada (global) | "La del diseño" o banco de ~25 sobres (combinaciones papel + lacre) y "Puertas bordadas con moño"; iniciales del lacre derivadas de la portada | V | P1 |
| F-064 | Portada (hero) | Nombre 1/2 · iniciales (monograma) + tipografía · logo propio · posición del bloque · frase superior ("Nos casamos") · fecha corta · fecha para cuenta regresiva · frase "desliza" (mostrar, texto, tamaño, color, fuente) · lugar · video portada (YouTube o MP4 ≤ 20 MB, 20–40 s, ≤1080p) · foto portada + encuadre · canción · pie (frase despedida, nombres en mayúsculas, tamaño, color, fuente; crédito fijo) | V | P0 |
| F-065 | Saludo | Título · texto (markdown ligero) | V | P0 |
| F-066 | Cuenta regresiva | Título · fecha y hora · etiquetas días/horas/min/seg | V | P0 |
| F-067 | Ceremonia | Título · hora · lugar · dirección · nota · texto botón mapa · consulta Google Maps · ocultar mapa | V | P0 |
| F-068 | Fiesta | Igual que ceremonia | V | P0 |
| F-069 | Programa del día | Título · lista de momentos {hora, evento} con ＋/✕ | V | P1 |
| F-070 | Nuestra galería | Título · fotos (subir, quitar, ajustar encuadre) · frase "Desliza para ver más" configurable | V | P1 |
| F-071 | Nuestra canción | Título · texto · modo: (a) dedicar canción (va en el RSVP) (b) sumar temas a playlist (visibles en panel) (c) abrir playlist externa (Spotify) | V | P2 |
| F-072 | Lugar | Título · nombre (vacío = ceremonia) · dirección · búsqueda mapa · texto botón · nota | V | P2 |
| F-073 | Vestimenta | Título · intro · caballeros · damas · paleta de colores (hasta 5+) · link inspiración (Pinterest) + texto botón | V | P1 |
| F-074 | Hoteles | Título · intro · lista {nombre, info, url} | V | P2 |
| F-075 | Galería de invitados / hashtag | Título · texto · mostrar hashtag (auto `#Matrimonio+Nombres`) · subida de fotos se activa desde el panel tras publicar | V | P1 |
| F-076 | Regalo / Detalles | Título · texto · mesa de regalos (ítems {emoji/foto, título, monto?}, "Sugerir guía de montos") · link de lista externa + texto · QR propio (imagen, título, texto, link) · etiquetas por país (CBU/IBAN, Alias) · cuenta 1 y 2 (nombre, IBAN, alias, titular) · contacto · formulario "ya hicimos la transferencia" · frase libre · orden interno de bloques | V | P1 |
| F-077 | Menú | Kicker · título · intro · momentos con platos (ordenables) · sin iconos · nota alergias | V | P2 |
| F-078 | Transporte | Kicker · título · intro · opciones (tarjeta con icono, texto, link) · sin iconos · nota | V | P2 |
| F-079 | Agenda la fecha | Kicker · título · intro · texto botón · nota · nombre del evento · duración (2–12 h); fecha de la cuenta regresiva, lugar de la ceremonia; recordatorio día anterior | V | P1 |
| F-080 | Confirmación (RSVP) | Canal: Correo y/o WhatsApp · email destino · textos (eyebrow, título, subtítulo, nota, etiquetas de campos, botón) · agradecimiento · campos opcionales: comida/intolerancias, canción dedicada, email del invitado, acompañantes, niños · hasta 6 preguntas propias + avisos (solo texto) | V | P0 |
| F-081 | Navegación de la invitación | Menú ☰ con anclas a secciones; etiquetas configurables (`nav`) | O | P1 |

## M6 · Vista previa y compartir antes de pagar

| ID | Funcionalidad | Descripción | Acción usuario | Entradas | Procesamiento | Resultado | Reglas | Dependencias | Prior. | Estado | Plan |
|---|---|---|---|---|---|---|---|---|---|---|---|
| F-090 | Ver resultado | Pantalla completa con la invitación real (sobre, música) y marca de agua diagonal "VISTA PREVIA · SE LIBERA AL PUBLICAR · matrimonio.pro" | Clic | — | Render modo "preview" | Preview | Marca de agua siempre antes del pago | F-040 | P0 | V | Gratis |
| F-091 | Muéstrale a tu pareja | Modal "¿Les guardamos el diseño?" con email → "Guardar y compartir" o "Ahora no, solo compartir" | Clic | email opcional | Si email: `guardar.php`; luego `navigator.share` con texto localizado + URL de preview | Link compartido | Sin compromiso | F-051 | P1 | V | Gratis |
| F-092 | Volver a editar | Botón ← | Clic | — | — | Editor | — | — | P0 | V | Gratis |

## M7 · Publicación y pago

| ID | Funcionalidad | Descripción | Acción usuario | Entradas | Procesamiento | Resultado | Reglas | Dependencias | Prior. | Estado | Plan |
|---|---|---|---|---|---|---|---|---|---|---|---|
| F-100 | Captura de contacto | Modal "ÚLTIMO PASO": email (req), WhatsApp (opc., prefijo país), 2 checkboxes obligatorios (privacidad; inicio inmediato y pérdida de desistimiento), opt-in marketing | Completar | email, tel, consentimientos | Valida email (type=email) y casillas; botón deshabilitado si no | Pasa a pago y guarda borrador | Botón "Continuar" deshabilitado con email inválido | F-051 | P0 | V | Gratis |
| F-101 | Pantalla de pago | Precio, beneficios, reseñas, resumen ("Invitación de X & Y"), código de descuento, factura opcional (nombre, dirección, CF, P.IVA/CUIT/NIF, SDI/PEC), "Pagar y recibir el link", PayPal, ayuda WhatsApp si falla tarjeta | Pagar | método, código, factura | `codigo.php`, `pagar.php`, `checkout-stripe.php` / `checkout-paypal.php` / `checkout-mp.php`, `confirmar-pago.php` | Invitación publicada | Precio por mercado; texto legal de aceptación | Pasarelas | P0 | O (DOM) | Pago |
| F-102 | Código de descuento | Campo "¿Tienen un código?" + Aplicar | Introducir | código | POST `codigo.php {slug, clave, codigo}` | Total recalculado | 1 uso por invitación, no acumulable, con caducidad | F-101 | P2 | O | Pago |
| F-103 | Pasarela por mercado | Stripe (tarjeta) por defecto; PayPal alternativo; MercadoPago en AR (ARS) y BR | — | mercado | `PASARELA` según mercado | Checkout | En MercadoPago se oculta PayPal | M12 | P0 | O | Pago |
| F-104 | Pantalla "¡Su invitación está en línea!" | Link + Copiar + "Compartir por WhatsApp" + "Recibe el link en tu WhatsApp" + link de edición privado + aviso de panel por email | — | — | — | Publicación | Link de edición: "3 modificaciones más" (ver dudas) | F-101 | P0 | O | Pago |
| F-105 | Upsell dominio propio | Sugerencias de dominio a partir de nombres (`dominio.php?n1&n2`) + "Reservar mi dominio" | Elegir | dominio | `dominio-pedido.php` + pago | Dominio redirige a la invitación en horas | 25 €/año, sin renovación automática | Registrador | P3 | O | Add-on |
| F-106 | Diseño a medida | Encargo con seña 30 % y saldo al publicar; propuesta en 24–72 h; reembolso 100 % si no gusta la 1.ª propuesta | Encargar | estilos, conversación | Lead + chat con diseñadora (IA "Lule" según privacidad) | Plantilla privada | — | — | P3 | O | Add-on |
| F-107 | Factura | Formulario opcional antes de pagar; envío por email en 48 h | Marcar | datos fiscales | Guarda con el pedido | Factura | — | F-101 | P2 | O | Pago |

## M8 · Invitación pública (experiencia del invitado)

| ID | Funcionalidad | Descripción | Acción invitado | Entradas | Procesamiento | Resultado | Reglas | Dependencias | Prior. | Estado | Plan |
|---|---|---|---|---|---|---|---|---|---|---|---|
| F-120 | Apertura animada | Pantalla con monograma "Toca para abrir" → sobre lacrado / puertas → (video intro) | Tocar | — | Animación/vídeo | Invitación | — | F-063 | P0 | V | Pago |
| F-121 | Música | Modal "¿Cómo quieres vivirla?" Entrar con música / en silencio, o autoplay; botón flotante play/pausa | Elegir | — | YouTube IFrame API o `<audio>` | Música | Autoplay requiere gesto del usuario | F-060 | P1 | V | Pago |
| F-122 | Secciones de contenido | Hero, cuenta regresiva (variante "raspa para revelar la fecha"), saludo (carta animada al hacer scroll), ceremonia/fiesta con mapa y "Cómo llegar", programa, galería deslizable, canción/playlist, dress code, hoteles, hashtag, regalo, menú, transporte, agenda, RSVP | Leer / interactuar | — | Render plantilla | Web de boda | Solo secciones activas, en el orden definido | M5 | P0 | V | Pago |
| F-123 | Copiar datos bancarios | Botón "Copiar datos" | Clic | — | Clipboard (versión sin espacios) | Copiado | — | F-076 | P1 | V | Pago |
| F-124 | Aviso de regalo | "Regalar esto" → form {nombre*, mensaje, ☑ "ya hicimos la transferencia"*} | Enviar | nombre, msg | POST `regalos.php {a:"aviso"}` + honeypot | Aviso a la pareja (panel/email) | No es comprobante de pago; sin comisión | F-076 | P1 | O | Pago |
| F-125 | Contadores de regalos | Muestra cuántos eligieron cada regalo y "el más elegido" | — | — | POST `regalos.php {a:"lista"}` | Badge | Solo si hay ≥ 2 y un único máximo | F-124 | P3 | O | Pago |
| F-126 | Sugerir canción a playlist | Nombre + canción | Enviar | nombre, canción | POST `playlist.php {a:"tema"}`; recuerda nombre en localStorage | Tema en panel | Ambos campos obligatorios | F-071 | P2 | O | Pago |
| F-127 | RSVP | Form: nombre*, email (opc.), asistencia sí/no*, alimentación, canción dedicada, acompañantes, niños, preguntas propias; honeypot `website` | Enviar | campos | POST `/enviar.php` (FormData) → guarda en panel, notifica a la pareja por email o abre WhatsApp con mensaje preformateado (registra antes con `sendBeacon`, origen "whatsapp") ; email de confirmación al invitado con botón calendario | Mensaje de éxito | Corrige respuesta sin duplicar (por email/nombre [I]); "confirmar antes del …" | F-080 | P0 | O | Pago |
| F-128 | Agendar en calendario | Botón que genera evento (.ics / Google) con recordatorio el día anterior | Clic | — | Genera ICS [I] | Evento en calendario | Fecha/hora de la cuenta regresiva, duración elegida | F-079 | P1 | O | Pago |
| F-129 | Link personalizado por invitado | "Marcelo y familia" → saludo por nombre y nº de lugares reservados | Abrir link | params | Personaliza saludo y RSVP | Invitación personal | Generado desde el panel | M9 | P1 | O | Pago |
| F-130 | Galería de invitados | Subir fotos/vídeos sin registro desde QR o botón; página `recuerdos.php?slug=` | Subir | archivos | Almacenamiento + moderación | Galería compartida | Se activa en el panel; borrado 30 días tras evento | M9 | P1 | O | Pago |
| F-131 | "¿En qué mesa estoy?" | Página que muestra nombre y mesa | Buscar nombre | nombre | Consulta asignación | Mesa | Solo nombre y mesa visibles | F-144 | P2 | NA | Add-on [I] |
| F-132 | Pie con crédito | "Creado con Matrimonio.pro" | — | — | — | — | No editable | — | P1 | V | Pago |

## M9 · Panel privado (post-pago) — NO ACCESIBLE, descrito por marketing/FAQ

| ID | Funcionalidad | Descripción | Estado | Prior. | Plan |
|---|---|---|---|---|---|
| F-140 | Login | Email + clave (enviada por email al publicar), "¿Olvidaron su clave?", CSRF | V (pantalla) / NA (interior) | P0 | Pago |
| F-141 | Resumen | Días para la boda, nº confirmados, estado "Publicada y activa", link + Copiar + WhatsApp | O | P0 | Pago |
| F-142 | Lista de confirmaciones | Personas, adultos, niños, acompañantes, alergias, respuestas a preguntas, canción; export Excel | O | P0 | Pago |
| F-143 | Notificaciones RSVP | A email o WhatsApp de la pareja | O | P0 | Pago |
| F-144 | Organizador de mesas | Mesas, asignación, "N mesas · M sentados", cartel con QR | O | P2 | Add-on [I] |
| F-145 | Regalos avisados | Lista de avisos con nombre, regalo y mensaje | O | P1 | Pago |
| F-146 | Fotos de invitados | Activar/desactivar subida, link + QR imprimible, moderar/eliminar, descargar todo (.zip) | O | P1 | Pago |
| F-147 | Links por invitado | Crear link con nombre y nº de lugares | O | P1 | Pago |
| F-148 | Email al invitado | Texto del correo de confirmación editable | O | P2 | Pago |
| F-149 | Visitas | Estadística de visitas de la invitación | O | P2 | Pago |
| F-150 | Playlist de invitados | Ver temas sugeridos | O | P2 | Pago |
| F-151 | Editar invitación | Acceso al mismo editor | O | P0 | Pago |

## M10 · Soporte, i18n, partners, legal

| ID | Funcionalidad | Descripción | Estado | Prior. | Plan |
|---|---|---|---|---|---|
| F-160 | Asistente de ayuda | Panel "¿Necesitas ayuda? Te responde nuestro asistente": 7 FAQs en acordeón + campo libre (POST `soporte.php`, IA) + "Hablar con una persona" (WhatsApp) | V (FAQs) / O (IA) | P2 | Gratis |
| F-161 | Botón flotante WhatsApp | Contacto humano | O | P1 | Gratis |
| F-162 | Selector de idioma | ES/IT/PT/EN; `?lang=` y `mp_lang`; rutas localizadas del constructor | V | P1 | Gratis |
| F-163 | Precios por mercado | Moneda y pasarela según mercado (geo/idioma) | V (endpoint) | P0 | — |
| F-164 | Programa de partners | Registro (nombre, email, WhatsApp), link `?ref=`, comisión US$ 12, resumen mensual | O | P3 | Gratis |
| F-165 | Páginas legales | Aviso legal, términos, privacidad, cookies, reembolsos | V | P0 | Gratis |
| F-166 | Botón de arrepentimiento | Formulario de desistimiento (requisito Argentina) | O | P2 | Gratis |
| F-167 | PWA | Service worker cachea páginas (según política de cookies) | O | P3 | Gratis |
| F-168 | Analítica propia | POST `/motor/evento.php` + `/assets/analytics.js` | V | P1 | — |
| F-169 | Asistente WhatsApp "Claudia" | Bot de WhatsApp Business con IA (según privacidad) | NA | P3 | — |

## Resumen por estado

| Estado | Nº aprox. |
|---|---|
| Verificadas (V) | ~45 |
| Observadas (O) | ~40 |
| Inferidas (I) | ~5 |
| No accesibles (NA) | ~4 (+ interior del panel) |
