# ACCEPTANCE_TESTS.md — Criterios de aceptación y plan de pruebas

Formato Gherkin. Datos ficticios estándar: pareja **"Lucía" & "Tomás"**, fecha **2027-09-18 18:00**, email `lucia.tomas+test@example.com`, invitado **"Marta Gómez"**. Mercado por defecto: Europa (EUR). Las referencias "(orig. V)" indican que el comportamiento fue verificado en el producto original.

---

## 1. Plan de pruebas

| Nivel | Herramienta | Alcance | Criterio |
|---|---|---|---|
| Unit | Vitest | `template-engine` (schema, defaults, monograma, hashtag, markdown, ICS), precios, dedupe RSVP, validaciones | ≥ 70 % cobertura |
| Contrato API | Vitest + supertest / OpenAPI | Endpoints #1–#35 (códigos y esquemas) | 100 % endpoints MVP |
| Componentes | Testing Library | BottomSheet, UndoRedo, SectionRow, PhoneInput, PriceBlock | Casos de estado |
| E2E | Playwright (Chromium desktop + WebKit iPhone 13) | AT-01…AT-29 | Verde en CI |
| Visual | Playwright screenshots | 8 plantillas × (portada, RSVP) | Diff < 0,1 % |
| Rendimiento | Lighthouse CI, k6 | RNF-01, 02, 04 | Umbrales RNF |
| Seguridad | ZAP baseline + tests manuales | XSS, IDOR, rate-limit, subidas | Sin altos |
| Accesibilidad | axe-core | App y 3 plantillas | Sin violaciones "serious" |
| Pagos | Stripe/PayPal/MP sandbox | Éxito, fallo, 3DS, webhook duplicado | Idempotencia |

---

## 2. Escenarios

### AT-01 Nombres en todos los diseños (US-01) (orig. V)
```gherkin
Dado que abro /crear sin borrador previo
Cuando escribo "Lucía" y "Tomás" y pulso "Continuar"
Y omito la fecha con "Todavía no tenemos fecha"
Y elijo el estilo "Románticas" y pulso "Ver sus diseños"
Entonces veo una propuesta de diseño que muestra "Lucía & Tomás"
Y al pulsar "Ver los diseños" todas las tarjetas muestran "L & T" o "Lucía & Tomás"
Y localStorage contiene los nombres
```

### AT-02 Validación de nombres
```gherkin
Cuando dejo vacío el segundo nombre
Entonces el botón "Continuar" está deshabilitado
Cuando escribo 41 caracteres en un nombre
Entonces el campo se limita a 40
```

### AT-03 Fecha (US-02) — corrige bug del original
```gherkin
Cuando introduzco la fecha 18/09/2027
Entonces la cuenta regresiva de la preview usa 2027-09-18
Cuando introduzco 26/06/0027
Entonces veo "Introduce una fecha válida" y no se guarda
# En el original se aceptaba y la agenda mostraba "0027-06-26 18:00" (orig. V) → NO replicar
```

### AT-04 Filtros y favoritos (US-03)
```gherkin
Dado que estoy en la galería
Cuando pulso el chip "Playa"
Entonces solo veo plantillas con categoría "playa"
Cuando pulso ♥ en "Amalfi-like" y luego el chip "♥ Favoritos"
Entonces veo solo esa plantilla
Y tras recargar la página sigue en favoritos
Cuando pulso "Cargar más"
Entonces se añaden hasta 12 tarjetas más
```

### AT-05 Cambiar plantilla conserva datos (US-04) (orig. V)
```gherkin
Dado un borrador con saludo "Los esperamos con alegría"
Cuando pulso "Cambiar plantilla" y elijo otra plantilla
Entonces la nueva preview muestra "Los esperamos con alegría"
Y doc no cambia salvo templateId
```

### AT-06 Edición in-place (US-05) (orig. V)
```gherkin
Dado el editor abierto
Cuando toco el nombre "Lucía" en la portada
Entonces aparece un contorno y la barra con Negrita, Cursiva, A−, %, A+, alinear izq/centro/der
Cuando escribo "X" al final y hago clic fuera
Entonces la portada muestra "LucíaX" y doc.novios[0] = "LucíaX"
Y el botón Deshacer está habilitado
```

### AT-07 Deshacer/Rehacer (US-06) (orig. V)
```gherkin
Dado AT-06 completado
Cuando pulso Deshacer
Entonces la portada muestra "Lucía" y Rehacer está habilitado
Cuando pulso Rehacer
Entonces vuelve "LucíaX"
```

### AT-08 Secciones (US-07)
```gherkin
Cuando apago el toggle "Fiesta"
Entonces la sección fiesta desaparece de la preview y del menú de navegación
Y aparece un toast "Sección apagada" con acción "Abrir Secciones"
Cuando pulso ▲ en "Cuenta regresiva"
Entonces queda antes de "Saludo" en doc.secciones y en la preview
Y la fila "Portada" no tiene toggle ni flechas
```

### AT-09 Estilos globales y por sección (US-08)
```gherkin
Cuando abro "Colores", cambio el token "Títulos" a #1F3A5F y pulso "Aplicar cambios"
Entonces todos los títulos usan #1F3A5F
Cuando abro "Colores" y pulso "Cancelar" tras cambiar un color
Entonces no se aplica ningún cambio
Cuando en "Saludo" abro "🎨 Colores y fondo de esta sección" y pongo tamaño de letra 120 %
Entonces solo el saludo cambia de tamaño
Cuando pulso "Volver al diseño original de esta sección"
Entonces el saludo recupera los estilos de la plantilla
Cuando en "Música" elijo "Sin música"
Entonces la invitación no muestra el modal de música ni el botón flotante
```

### AT-10 Subidas (US-09)
```gherkin
Cuando subo una foto JPG de 5 MB como foto de portada
Entonces se muestra en la portada convertida a WebP y el checklist marca "Su foto de portada"
Cuando subo un MP4 de 25 MB como vídeo de portada
Entonces veo "El vídeo debe pesar hasta 20 MB"
Cuando subo un MP4 de 60 s
Entonces veo "El vídeo debe durar entre 20 y 40 segundos"
Cuando subo un .exe renombrado a .jpg
Entonces la subida se rechaza (415)
```

### AT-11 Reanudar borrador (US-10) (orig. V)
```gherkin
Dado un borrador local de "Lucía & Tomás"
Cuando vuelvo a /crear
Entonces veo "Encontramos la invitación de Lucía & Tomás que estaban armando"
Cuando pulso "Seguir donde la dejamos"
Entonces el editor abre con el mismo contenido y plantilla
Cuando en otra prueba pulso "Empezar de nuevo"
Entonces el borrador local se elimina pero los nombres se mantienen en el wizard
Dado un borrador ya guardado en servidor
Cuando abro su link de edición en otro dispositivo
Entonces se carga el mismo contenido
```

### AT-12 Ver resultado con marca de agua (US-11) (orig. V)
```gherkin
Cuando pulso "Ver resultado"
Entonces veo la invitación a pantalla completa con el sobre "Toca para abrir"
Y bandas de marca de agua "VISTA PREVIA · SE LIBERA AL PUBLICAR"
Y la URL pública /i/lucia-y-tomas devuelve 404 o página "aún no publicada"
```

### AT-13 Compartir preview (US-12)
```gherkin
Cuando pulso "Muéstrale a tu pareja" y "Ahora no, solo compartir"
Entonces se invoca navigator.share con el texto "Mira cómo va quedando nuestra invitación de boda 🤍 {url}"
Y en navegadores sin navigator.share se copia el link y se ofrece WhatsApp
Cuando introduzco email y pulso "Guardar y compartir"
Entonces se crea el borrador en servidor y recibo un email con el link de edición
```

### AT-14 Contacto y validaciones de publicación (US-13) (orig. V)
```gherkin
Cuando pulso "Publicar invitación"
Entonces veo el modal "ÚLTIMO PASO"
Cuando escribo "prueba-invalida" en email y marco las 2 casillas obligatorias
Entonces "Continuar" sigue deshabilitado y veo "Introduce un email válido"
Cuando escribo "lucia.tomas+test@example.com" y desmarco la casilla de inicio inmediato
Entonces "Continuar" está deshabilitado
Cuando marco ambas casillas obligatorias
Entonces "Continuar" se habilita
Y al pulsarlo se guarda ConsentRecord(privacy) y ConsentRecord(immediate_execution) con versión de texto
```

### AT-15 Pago y publicación (US-13)
```gherkin
Dado el mercado Europa
Entonces la pantalla de pago muestra "89 €" tachado y "76 €" y "Total, por única vez 76 €"
Cuando pago con la tarjeta de prueba 4242 4242 4242 4242
Entonces el webhook marca la Order como PAID una sola vez aunque llegue duplicado
Y la invitación pasa a PUBLISHED con expiresAt = eventDate + 12 meses
Y veo "¡Su invitación está en línea!" con link, Copiar y "Compartir por WhatsApp"
Y recibo un email con link público, link de edición y acceso al panel
Cuando pago con la tarjeta 4000 0000 0000 0002 (rechazo)
Entonces veo el mensaje de ayuda con PayPal y WhatsApp y la invitación sigue en DRAFT
Dado el mercado Argentina
Entonces se muestra "US$ 67" y el cobro se realiza en ARS vía MercadoPago y no se muestra PayPal
```

### AT-16 Código de descuento (US-14)
```gherkin
Dado el código "AMIGOS20" del 20 % vigente
Cuando lo aplico
Entonces el total pasa de 76 € a 60,80 €
Cuando intento aplicarlo de nuevo en la misma invitación tras pagar
Entonces veo "Este código ya fue usado"
Dado un código caducado
Entonces veo "El código expiró" y el total no cambia
```

### AT-17 Apertura de la invitación (US-15) (orig. V en demo)
```gherkin
Dada una invitación publicada con música de biblioteca y autoplay desactivado
Cuando la abro en un iPhone
Entonces veo el monograma "L & T" y "Toca para abrir"
Cuando toco
Entonces se anima el sobre y aparece "¿Cómo quieres vivirla? Entrar con música / Entrar en silencio"
Cuando elijo "Entrar en silencio"
Entonces veo la portada y un botón flotante de música en pausa
Y con prefers-reduced-motion la animación del sobre se omite
```

### AT-18 RSVP por email (US-16)
```gherkin
Dado canal RSVP = Correo y acompañantes + niños + alimentación activos
Cuando "Marta Gómez" confirma "Sí", 1 acompañante adulto, 1 niño, "sin gluten", email marta@example.com
Entonces veo el mensaje de agradecimiento configurado
Y la pareja recibe un email con todos los datos
Y Marta recibe un email con fecha, lugar y botón "Agendar"
Y el panel muestra 3 personas (2 adultos, 1 niño) y el badge "sin gluten"
Cuando Marta vuelve a enviar con "No puedo"
Entonces su registro se actualiza (no se duplica) y el total baja a 0 para ella
Cuando un bot rellena el campo honeypot
Entonces la respuesta es 200 genérica y no se guarda nada
```

### AT-19 RSVP por WhatsApp y preguntas propias
```gherkin
Dado canal = WhatsApp con número +34600000000 y la pregunta propia "¿Necesitan sillita para bebé?"
Cuando un invitado confirma
Entonces el RSVP se registra en el panel con origen WHATSAPP
Y se abre wa.me/34600000000 con un texto "Nombre: …\nAsistencia: Sí\n¿Necesitan sillita para bebé?: Sí"
Cuando intento crear una séptima pregunta en el editor
Entonces el botón "+ Agregar pregunta" está deshabilitado con aviso "Máximo 6 preguntas"
```

### AT-20 Agenda (US-17)
```gherkin
Dado fecha 2027-09-18 18:00, duración 6 h, ceremonia "Capilla Ejemplo, Calle 1"
Cuando pulso "Agendar"
Entonces descargo un .ics con DTSTART 20270918T180000, DTEND 20270919T000000 (zona del evento), LOCATION "Capilla Ejemplo, Calle 1" y VALARM TRIGGER:-P1D
```

### AT-21 Regalos (US-18) (orig. O)
```gherkin
Dado IBAN "ES00 0000 0000 0000 0000 0000" y alias "LUCIA.TOMAS"
Cuando pulso "Copiar datos"
Entonces el portapapeles contiene el IBAN sin espacios
Cuando pulso "Regalar esto" en "Una cena romántica", escribo nombre "Marta" y marco "Ya hicimos la transferencia"
Entonces se registra el aviso y la pareja lo ve en el panel y recibe notificación
Cuando no marco la casilla
Entonces no puedo enviar
Dado 3 avisos en "Cena" y 1 en "Vuelos"
Entonces "Cena" muestra el distintivo "el más elegido"
Dado 1 aviso en "Cena" y 1 en "Vuelos"
Entonces ningún ítem muestra el distintivo
Cuando dejo IBAN y alias vacíos en el editor
Entonces la caja de datos bancarios no aparece
```

### AT-22 Galería de invitados (US-19)
```gherkin
Dado que la pareja activa la galería en el panel
Entonces obtiene un link y un QR descargable
Cuando un invitado sube 3 fotos desde el link sin registrarse
Entonces aparecen en la galería y en el panel
Cuando la pareja elimina una
Entonces deja de verse públicamente
Cuando la pareja pulsa "Descargar todo"
Entonces recibe un .zip con las fotos visibles
Dado eventDate + 23 días
Entonces la pareja recibe el email de aviso de borrado
Dado eventDate + 31 días
Entonces las fotos se han eliminado del almacenamiento
```

### AT-23 Panel y Excel (US-20)
```gherkin
Dado 10 RSVPs (7 sí, 3 no)
Cuando inicio sesión con magic link
Entonces veo "N días para su boda · 7 confirmados" y el estado "Publicada y activa"
Cuando exporto a Excel
Entonces el XLSX tiene una fila por persona con columnas: Nombre, Asiste, Acompañantes, Niños, Alimentación, Canción, Email, Preguntas…, Fecha
Cuando otra pareja intenta acceder a /panel/lucia-y-tomas
Entonces recibe 403
```

### AT-24 Links por invitado (US-21)
```gherkin
Cuando creo el link "Marcelo y familia" con 4 lugares
Entonces obtengo una URL con token opaco
Cuando se abre
Entonces la invitación saluda "Marcelo y familia" y el RSVP permite hasta 3 acompañantes
```

### AT-25 Mesas (US-22)
```gherkin
Dado que no compré el add-on
Entonces el organizador muestra el CTA de compra (14,99 €)
Dado que lo compré
Cuando creo "Mesa 1" (8) y asigno a Marta
Entonces "¿En qué mesa estoy?" con "Marta" devuelve "Mesa 1" y ningún otro dato
```

### AT-26 Dominio (US-23)
```gherkin
Tras publicar, veo sugerencias "luciaytomas.com" (disponible) y precio 25 €
Cuando lo compro
Entonces Domain.status = requested y recibo email cuando pasa a active
Y al visitar el dominio se redirige a la invitación
```

### AT-27 Partners (US-24)
```gherkin
Cuando visito /crear?ref=Planner-01 y pago 25 días después en el mismo navegador
Entonces la Order tiene partnerId del ref "planner-01"
Cuando pago 91 días después
Entonces no se atribuye
```

### AT-28 Ayuda (US-25)
```gherkin
Cuando abro "¿Necesitas ayuda?"
Entonces veo FAQs en acordeón, un campo libre y "Hablar con una persona"
Cuando pregunto "¿puedo cambiar el diseño después?"
Entonces el asistente responde a partir de la FAQ y no inventa precios distintos a /pricing
```

### AT-29 Retención (US-26)
```gherkin
Dado un DRAFT sin actividad 30 días
Entonces se ha enviado aviso a −7 días y pasa a DELETED con sus assets borrados
Dado una invitación PUBLISHED con eventDate hace 12 meses + 1 día
Entonces la URL pública muestra "Esta invitación ya no está disponible"
```

---

## 3. Matriz de trazabilidad

| Test | Historia | Funcionalidades | Regla |
|---|---|---|---|
| AT-01/02 | US-01 | F-011, F-020 | BL-17 |
| AT-03 | US-02 | F-012, F-066, F-079 | BL-1.8, BL-17 |
| AT-04 | US-03 | F-021…F-026 | — |
| AT-05 | US-04 | F-027, F-049 | BL-1 |
| AT-06/07 | US-05/06 | F-041…F-043 | — |
| AT-08 | US-07 | F-044, F-052 | BL-1.2 |
| AT-09 | US-08 | F-046, F-060…F-063 | BL-1.1 |
| AT-10 | US-09 | F-064, F-070 | BL-1.12 |
| AT-11 | US-10 | F-015, F-050, F-051 | BL-2 |
| AT-12/13 | US-11/12 | F-090, F-091 | BL-2 |
| AT-14/15 | US-13 | F-100…F-104 | BL-4, BL-5 |
| AT-16 | US-14 | F-102 | BL-4 |
| AT-17 | US-15 | F-120, F-121 | — |
| AT-18/19 | US-16 | F-080, F-127 | BL-7 |
| AT-20 | US-17 | F-128 | BL-1.8 |
| AT-21 | US-18 | F-123…F-125 | BL-8 |
| AT-22 | US-19 | F-130, F-146 | BL-10 |
| AT-23 | US-20 | F-140…F-142 | — |
| AT-24 | US-21 | F-129, F-147 | BL-11 |
| AT-25 | US-22 | F-131, F-144 | BL-12 |
| AT-26 | US-23 | F-105 | BL-13 |
| AT-27 | US-24 | F-009, F-164 | BL-15 |
| AT-28 | US-25 | F-160 | — |
| AT-29 | US-26 | — | BL-14 |
