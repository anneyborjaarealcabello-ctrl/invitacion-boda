# UI_UX_SPEC.md — Especificación de experiencia e interfaz

> Objetivo: reproducir la **experiencia funcional y de usabilidad**, no la identidad gráfica. No copiar logotipo, nombre, ilustraciones, fondos bordados/acuarela, sobres, textos de marketing ni fotografías. Los valores de color/tipografía de abajo describen el *estilo* observado; nuestra implementación debe definir su propia identidad con tokens equivalentes.

---

## 1. Principios de diseño observados

1. **Mobile-first y "vista de teléfono"**: incluso en escritorio, la invitación se muestra dentro de un marco de móvil (borde negro redondeado ~40 px). La invitación es siempre una página vertical estrecha (~390–430 px).
2. **Personalización desde el segundo 1**: nunca se muestra "Lorem ipsum" con nombres genéricos; siempre los de la pareja.
3. **Reversibilidad visible**: "Elegir ahora no es definitivo", Deshacer/Rehacer, "Cancelar" en cada hoja, "Volver al diseño original".
4. **Reducción de ansiedad de compra**: mensajes "Aquí todavía no pagan nada", "Sin compromiso", garantía, precio tachado, reseñas cerca del botón de pago.
5. **Tono cálido, plural ("ustedes")**, emojis puntuales (🤍 💍 📅 🎨 ✨ 🎉), registro rioplatense/neutro en ES.
6. **Estética "papelería de lujo"**: fondos crema, acentos dorado/bronce, tipografías script para nombres, serif para textos.

## 2. Sistema visual (tokens propuestos para nuestra app)

| Token | Valor de referencia observado (aprox.) | Uso |
|---|---|---|
| `--bg` | crema muy claro (~#F8F5EF) | Fondo de la app |
| `--surface` | blanco / crema (#FFFFFF / #F5EFE4) | Tarjetas, hojas, inputs |
| `--primary` | dorado-bronce (~#8F6F38, degradado a ~#B08A4E) | CTA principales, toggles activos, chip activo |
| `--primary-muted` | beige (~#CDBE9F) | CTA deshabilitado |
| `--text` | marrón muy oscuro (~#2A241C) | Títulos y cuerpo |
| `--text-muted` | gris cálido (~#8C8274) | Subtítulos, ayudas |
| `--overlay` | negro 40–60 % | Fondo de modales |
| `--dark-surface` | marrón casi negro (~#2B241B) | Pantalla "Ver resultado", tooltips del tour, barra de formato |
| Radio | 12–16 px inputs, 999 px chips/píldoras, 24–28 px modales | |
| Sombra | suave y difusa en tarjetas y modales | |
| Tipografía UI | Sans geométrica redondeada [I] | Toda la interfaz |
| Tipografías invitación | Script (Pinyon Script, Great Vibes, Tangerine, Sacramento, Dancing Script), Serif display (Playfair Display, Cormorant Garamond, Cinzel, Marcellus, Italiana), Texto (Cormorant, Libre Baskerville, EB Garamond, Lora, Josefin Sans, Montserrat, Lato, Nunito Sans, Raleway, Mulish) — todas Google Fonts (licencia OFL, reutilizables) | Plantillas |
| Espaciado | escala 4/8/12/16/24/32/48 px | |

Espaciado observado: cabecera 64 px; barra de herramientas del editor 66 px; panel lateral de secciones 250 px; filas de sección ~60 px; botones CTA 44–56 px de alto.

## 3. Mapa de pantallas

| ID | Pantalla | Ruta | Componentes principales |
|---|---|---|---|
| S-01 | Landing | `/` (+ `/it/`, `/pt/`, `/en/`) | Navbar (Cómo funciona, Precios, Diseños, Qué incluye, Opiniones, Preguntas, Iniciar sesión, selector idioma, CTA "Crear invitación"); hero con mockup de móvil + badges flotantes ("Confirmación de Valentina", "Recibieron un regalo"); "3 pasos"; grid de features con etiqueta NUEVO; mockup del panel; galería de sobres; comparativa "La invitación de siempre vs Con nosotros"; reseñas; 2 tarjetas de precio; FAQ; blog; CTA final; footer; banner cookies |
| S-02 | Carga | `/crear/` | Logo, % numérico, barra de progreso, "Preparando su invitación…" |
| S-03 | Wizard | `/crear/` (paso-wizard) | 3 micro-pasos a pantalla completa: inputs grandes centrados con "&" entre nombres; date picker; grid de 8 estilos; link secundario "Todavía no…" |
| S-04 | Reveal | `/crear/` (paso-reveal) | Teléfono con diseño propuesto, "💌 Estamos creando otra propuesta…", "Diseñada para ustedes", botones "Me gusta este diseño 🤍" / "Quiero ver otro ♥" / "Ver los +50 diseños" |
| S-05 | Galería | `/crear/` (paso-galeria) | Título + subtítulos + contador social + link a panel; chip nombres "✎ cambiar" (expande inputs+fecha+CTA); chips de categoría; 12 swatches de color; segmented control Mosaico/Carrusel/Compacto; grid de tarjetas-teléfono (corazón, ↺, nombre, descripción corta, "Ver completa →"); "Cargar más (N más)"; bloque "¿Ninguno es el suyo?" |
| S-06 | Editor | `/crear/` (paso-editor) | Cabecera (logo, idioma, ayuda, pasos); toolbar (Cambiar plantilla, hint "Toca lo que quieras cambiar", progreso 0/6, ↶ ↷, CTA "Ver resultado"); sidebar Secciones; canvas "VISTA PREVIA · CELULAR" con teléfono |
| S-07 | Hoja de edición | overlay en S-06 | Bottom sheet a ancho completo con asa, título, ×, formulario en columnas únicas con labels en versalitas, bloques colapsables, footer fijo "Cancelar" (secundario) / "Aplicar cambios ✓" (primario, 2/3 del ancho) |
| S-08 | Resultado | overlay | Fondo oscuro, rótulo superior "VISTA PREVIA · SE LIBERA AL PUBLICAR", teléfono, bandas diagonales repetidas con marca de agua, barra inferior (← / "Muéstrale a tu pareja" / "Publicar invitación") |
| S-09 | Guardar y compartir | modal | Eyebrow "ANTES DE COMPARTIR", título, texto, input email, legal, CTA, link "Ahora no, solo compartir" |
| S-10 | Contacto para publicar | modal | Eyebrow "ÚLTIMO PASO", título, texto con negritas, input email, selector prefijo con bandera + input WhatsApp, ayuda 📲, 3 checkboxes, CTA deshabilitado/activo |
| S-11 | Pago | paso-pago | Titular emocional, bloque de valor, precio tachado + actual + "PAGO ÚNICO", lista de beneficios con ✓, reseñas con estrellas, resumen "Invitación de X & Y" + "Volver a ver", código descuento colapsable, factura colapsable, CTA "🔒 Pagar y recibir el link →", PayPal, prueba social, sellos de confianza, ayuda si falla tarjeta, sticky footer móvil "Total … · Continuar al pago ↓" |
| S-12 | Publicada | paso-listo | 🎉 título, link con Copiar, "Compartir por WhatsApp", "Recibe el link en tu WhatsApp", tarjeta upsell dominio (sugerencias + CTA), link de edición privado + Copiar, aviso panel |
| S-13 | Invitación (invitado) | `/<slug>` [I], demo `/motor/demo.php` | Pantalla monograma → sobre → modal música → navbar ☰ + secciones; botón flotante música |
| S-14 | Ayuda | panel flotante | Cabecera "¿Necesitas ayuda? Te responde nuestro asistente", acordeón de 7 FAQs con "+", input "Escribe tu duda…" + enviar, link "Hablar con una persona" |
| S-15 | Reanudar | toast/modal inferior | Texto con nombres, CTA "Seguir donde la dejamos", link "Empezar de nuevo" |
| S-16 | A medida | modal | Eyebrow "DISEÑO EXCLUSIVO", título, texto, chips multiselección de estilos, CTA, nota "respondemos < 24 h" |
| S-17 | Tour | tooltip | Tarjeta oscura "n de 4", título, texto, "Saltar", "Siguiente →"/"¡Listo!", spotlight sobre el área |
| S-20 | Login panel | `/panel/` | Split: foto B/N con testimonio a la izquierda; tarjeta a la derecha "Hola de nuevo 👋", email, clave con "Mostrar", ayuda, "Entrar →", "¿Olvidaron su clave?", link a crear, idiomas |
| S-21 | Panel | `/panel/` | [NA] Según mockup: cabecera "X & Y 🤍 · N días · M confirmados", estado, link + Copiar + WhatsApp, tarjetas: Invitados confirmados (personas/adultos/niños, lista con badges de dieta), Organizador de mesas, Regalos avisados, Fotos de invitados (Descargar todo) |

### Transiciones

```
S-01 ─CTA─▶ S-02 ─▶ (borrador? S-15) ─▶ S-03 ─▶ S-04 ⇄ S-05 ─▶ S-06 ⇄ S-07
S-06 ─Ver resultado─▶ S-08 ─Muéstrale─▶ S-09 ; S-08 ─Publicar─▶ S-10 ─▶ S-11 ─pago ok─▶ S-12
S-11 ─Volver a editar─▶ S-06 ; S-06 ─Cambiar plantilla─▶ S-05 ; S-05 ─A medida─▶ S-16
Cualquiera ─?─▶ S-14 ; S-05 ─Entrar a su panel─▶ S-20 ─▶ S-21 ─Editar─▶ S-06
```

## 4. Componentes reutilizables

| Componente | Variantes / estados | Comportamiento |
|---|---|---|
| `PhoneFrame` | tamaños S/M/L | Contiene iframe con scroll propio y scrollbar fina |
| `TemplateCard` | normal, hover, favorito activo, cargando | Muestra miniatura renderizada con nombres; ♥ toggle; ↺; clic abre plantilla |
| `ChipGroup` | single-select (categorías), multi-select (estilos a medida) | Chip activo relleno `--primary`, inactivo contorno |
| `ColorSwatch` | normal, seleccionado (anillo) | Primer swatch "todos" multicolor |
| `SegmentedControl` | 3 opciones con icono | Mosaico/Carrusel/Compacto |
| `SectionRow` | global (✎ "editar"), fija ("fija"), toggleable (▲▼ + switch + ✎), "nuevo" (badge) | Toggle dorado; ▲ deshabilitado en la primera |
| `BottomSheet` | abierta/cerrada | Asa superior, × cierra = cancelar, footer fijo |
| `CollapsibleBlock` | "🎨 Colores y fondo", "🖼 Fondo", "🧵 Adornos", "🔤 Tipografía" | Acordeón dentro de la hoja |
| `ColorTokenEditor` | por token con ↺ | Selector de color + sugerencias + restaurar |
| `RangeSlider` | % (tamaño, aire, letra) | Muestra valor "100%" |
| `RepeaterList` | momentos, hoteles, regalos, platos, transportes, paleta | ＋ agregar, ✕ quitar, ▲▼ ordenar |
| `MediaUploader` | foto, MP3, MP4, logo, QR | Estado "Subiendo…", límites (MP4 ≤ 20 MB) |
| `InlineTextToolbar` | — | Flotante sobre el texto: B, I, A−, %, A+, ⇤, ☰, ⇥ |
| `UndoRedo` | habilitado/deshabilitado | |
| `ProgressRing` | 0..N/N | Desplegable con checklist |
| `Modal` | centrado (S-09, S-10, S-16) | × arriba a la derecha, overlay oscuro |
| `Toast` | info | Abajo centro, auto-ocultar |
| `TourTooltip` | n/4 | |
| `WatermarkOverlay` | — | Bandas diagonales repetidas, no interactivo para el usuario, impide capturas limpias |
| `PhoneInput` | bandera + prefijo + número | |
| `PriceBlock` | tachado + actual | Moneda por mercado |

## 5. Formularios — reglas de UI

- Labels en versalitas pequeñas encima del campo; placeholder con ejemplo ("ej: NOS CASAMOS").
- Ayuda contextual bajo el campo ("Si lo dejan vacío…", "Tip: usa _texto_ para cursiva y **texto** para negrita").
- Campos vacíos = valor por defecto de la plantilla (regla general: "vacío = el del diseño").
- CTA primario deshabilitado (color apagado) hasta que el formulario es válido; sin mensajes de error inline visibles en S-10 [V] → **mejora propuesta**: añadir mensaje "Introduce un email válido".
- Checkboxes legales con enlaces subrayados a políticas y asterisco de obligatorio.

## 6. Estados vacíos, errores y confirmaciones

| Situación | Mensaje/UX observado | Evidencia |
|---|---|---|
| Sin borrador | Wizard desde cero | O |
| Borrador encontrado | "Encontramos la invitación de X & Y que estaban armando 🤍" | V |
| Sección apagada | Toast con explicación y atajo | O |
| Guardado fallido | Toast "No se pudo guardar. Prueba de nuevo." / "Error de conexión al guardar" | O |
| Plantilla sin cambios al guardar plantilla (admin) | Toast "No hay cambios…" | O |
| Tarjeta rechazada | "¿La tarjeta no pasa? … prueben con PayPal o escríbannos" | O |
| Pago en proceso | Botón "Procesando pago…" deshabilitado | O |
| RSVP enviado | Formulario se oculta, se muestra bloque de éxito (`formSuccess`) | O |
| Aviso de regalo | Botón "Enviando…"; error visible si falla | O |
| Playlist | Si falta nombre o canción → alert y foco en el campo vacío; éxito → texto del botón cambia temporalmente | O |
| Cuenta regresiva | Contador en vivo D/H/M/S | V |

## 7. Responsive

- Landing: navegación colapsa a hamburguesa en móvil [I]; tarjetas de precio apiladas.
- Galería: grid de 8 columnas en escritorio ancho → menos columnas en móvil; vista Carrusel con flechas.
- Editor: en escritorio sidebar + canvas; en móvil el canvas ocupa la pantalla y las secciones se abren en drawer "☰ Secciones" [O].
- Hojas de edición: bottom-sheet en todas las resoluciones.
- Pago: footer sticky "Total · Continuar al pago ↓" en móvil [O].
- Invitación: diseñada para 360–430 px; en escritorio se centra.

## 8. Accesibilidad (mínimos para nuestra versión)

- Botones de icono con `aria-label` (el original usa `title`, p. ej. "Editar música").
- Contraste AA en textos sobre fondos de plantilla (validar en editor de colores con aviso).
- Navegación por teclado en galería (← → ya existe en carrusel) y en hojas (Esc = cancelar).
- `prefers-reduced-motion`: saltar animación de sobre.
- Música nunca suena sin gesto del usuario.

## 9. Capturas de referencia (descritas, no incluidas por contener activos propietarios / fotos personales)

| Ref | Pantalla | Qué se ve |
|---|---|---|
| CAP-1 | S-01 hero | Titular grande en 3 líneas con palabra en cursiva dorada, subtítulo, 2 CTA, contador, rating, teléfono con sobre bordado y lazo |
| CAP-2 | S-05 | Cabecera centrada, chip "Borja & Anne ✎ cambiar", fila de 9 chips, 12 swatches, segmented, fila de 8 teléfonos |
| CAP-3 | S-06 | Sidebar 250 px con 21 filas; teléfono centrado con portada en arco; tooltip "Toca cualquier texto para editarlo ✨" |
| CAP-4 | S-07 Música | Bottom sheet: input URL YouTube, "🎧 Subir MP3", select biblioteca, checkbox destacado "Que empiece sola al abrir" con explicación, footer Cancelar/Aplicar |
| CAP-5 | S-08 | Fondo oscuro, teléfono con sobre azul y lacre plateado "B&A", bandas de marca de agua, barra inferior de 3 botones |
| CAP-6 | S-10 | Modal blanco redondeado, eyebrow dorado, inputs crema, 3 checkboxes, CTA beige deshabilitado |
| CAP-7 | S-06 edición in-place | Texto con contorno dorado y barra negra flotante de formato |
| CAP-8 | S-20 | Split foto B/N + tarjeta de login |
| CAP-9 | Demo invitado | Monograma "A&R" sobre azul → sobre floral con lacre dorado → modal música |
