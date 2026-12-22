# Invitación de Borja y Anne · guía

> 21/10/2026. Aplicación independiente (`apps/boda`). No toca el producto comercial ni el stash de Codespaces. Sin commits ni pushes.

## 1. Cómo abrirla en vuestro ordenador

En Git Bash, desde la carpeta del proyecto:

```bash
bash iniciar-boda.sh
```

Cuando aparezca «Ready», abrid en Chrome **http://localhost:3002/admin**.

- **La primera vez** os pedirá crear vuestra cuenta: un usuario y una contraseña de al menos 10 caracteres. Con ella entraréis siempre. La sesión dura 30 días en ese navegador.
- Todo se guarda en la base de datos de vuestro ordenador. Podéis dejarla a medias semanas; al volver, sigue igual.
- Para pararla: Ctrl+C en la ventana.

## 2. Qué hay

| Parte | Qué podéis hacer |
|---|---|
| **Editor** (`/admin`) | 9 hojas, todo con guardado automático («Todo guardado ✓»):<br>• **Tarjeta y letras:** las 4 tarjetas con su animación, las 12 letras, las 7 combinaciones, tamaño, espaciado, tinta y acabados.<br>• **Textos:** presentación, despedida y foto principal.<br>• **Nuestra historia:** hasta 8 capítulos con foto.<br>• **Fotos:** subir, galería en orden, pies.<br>• **Lugares y horarios:** fecha, ceremonia, banquete, programa.<br>• **Información práctica:** vestimenta, regalos con IBAN, alojamiento, transporte con paradas, playlist, álbum.<br>• **Música:** las tres formas.<br>• **Apartados:** activar, desactivar y ordenar los 16.<br>• **Confirmaciones:** fecha límite, qué preguntar, menús, preguntas propias y privacidad |
| **Fotos** | Desde el ordenador o el móvil. Se optimizan solas (WebP de 400, 800 y 1.600 px) y se les quitan los datos de ubicación. Se encuadran tocando el punto importante y se pueden acercar, cambiar y borrar |
| **Música** | **Vuestra canción**: suena desde el lacre y durante toda la invitación; antes de subirla hay que confirmar los derechos.<br>**«Air» de Bach**: dominio público.<br>**Enlace de YouTube**: reproductor oficial visible, que el invitado pone en marcha; si el vídeo no permite insertarse, se avisa.<br>**Sin música** |
| **Vista previa** | La invitación entera, como la verá un invitado, aunque esté en borrador. El formulario se ve, pero no guarda nada |
| **Invitados** | Familias o grupos: uno a uno o pegando una lista («Familia García: Luis, Marta, Pablo (niño)», «+1» para acompañantes). Se pueden modificar sin perder respuestas |
| **Publicar** | Borrador o publicada. Abrir y cerrar las confirmaciones sin cerrar la invitación. Enlace general y enlaces personales con **WhatsApp** (abre el mensaje ya escrito), **Copiar**, **Abrir** y **Enlace nuevo** (el anterior deja de funcionar) |
| **Respuestas** | Plazas previstas, confirmados, no asistirán, pendientes, adultos, niños, menús, infantiles, especiales, alergias por persona y autobús por parada. Buscador, filtros y comentarios. **Descargar Excel** con 8 hojas |
| **Invitados que confirman** | Desde su enlace, sin registrarse: quién viene, menú, alergias, intolerancias y necesidades de cada persona, acompañantes dentro de lo previsto, autobús de ida y vuelta, canción, comentarios y vuestras preguntas. Pueden **corregir** con el mismo enlace. Una sola respuesta por familia: **no hay duplicados** |

**Regla de oro:**
- Un apartado sin rellenar **no aparece** a los invitados. El editor indica qué le falta.
- Mientras está en **borrador**, quien abra un enlace solo ve «Estamos preparando nuestra invitación».

## 3. Seguridad y privacidad

- **Editor y panel:** protegidos con contraseña, cifrada con scrypt. Tras 8 intentos fallidos, hay que esperar 15 minutos.
- **Alergias, intolerancias, necesidades y comentarios:** **cifrados** en la base de datos (AES-256-GCM). Solo se guardan con el **consentimiento expreso** del invitado (casilla obligatoria).
- **Enlaces personales:** imposibles de adivinar (128 bits). Cada familia solo ve sus nombres.
- **Abusos:**
  - límite de envíos por conexión y por familia;
  - campo trampa contra programas automáticos.
- **Excel:** si un invitado escribe una fórmula, se neutraliza.
- **Privacidad:** borrador del texto en `/privacidad`. **Revisadlo antes de publicar**; no es asesoramiento jurídico. Rellenad el responsable y el correo de contacto en «Confirmaciones».

## 4. Comprobado

- **18 de 18 pruebas automáticas** (9 en escritorio y 9 en móvil Pixel 7). Usan una base de datos y una carpeta de archivos **solo de pruebas**: vuestros datos reales no se tocan. Cubren:
  - borrador oculto;
  - cuenta y guardado;
  - subir foto y canción;
  - vista previa con el sobre 3D;
  - lista de invitados;
  - publicar;
  - confirmar con alergias (consentimiento obligatorio);
  - corregir sin duplicados;
  - panel con cifras reales;
  - Excel con 8 hojas;
  - cerrar las confirmaciones;
  - accesibilidad sin fallos WCAG A/AA.
- Al probar se encontraron y corrigieron dos errores:
  - la primera apertura de la invitación podía fallar si llegaban dos peticiones a la vez;
  - el límite de intentos contaba también las entradas correctas.

## 5. Para ponerla online (fase 4, solo con vuestra autorización)

**Propuesta:**
- **Vercel** (plan Hobby) para la web, con HTTPS y una dirección del tipo `borja-y-anne.vercel.app`;
- **Neon** (plan gratuito, región de Frankfurt) para la base de datos;
- **Vercel Blob** para las fotos y la canción.

### Costes reales (consultados el 21/10/2026; se vuelven a comprobar antes de contratar)

| Servicio | Plan | Coste | Límites que importan |
|---|---|---|---|
| Vercel | Hobby (uso personal, no comercial: una boda propia lo es) | **0 €** | Unos 100 GB/mes de tráfico: sobra |
| Vercel Blob | Incluido en Hobby | **0 €** | Unos 1 GB de almacenamiento y 10 GB/mes de descarga: unas 60 fotos y una canción, con margen. Si se supera, se detiene hasta el mes siguiente; no se cobra |
| Neon | Free | **0 €** | 1 GB de base de datos (sobra), sin tarjeta. Se «duerme» tras 5 minutos sin uso y tarda un segundo en despertar. Historial de recuperación de 6 horas, por eso añadiremos copia diaria propia |
| Dominio propio (opcional) | — | **≈ 10–15 € al año** (.com) u **8–12 €** (.es) | Se puede añadir después sin perder respuestas; el enlace anterior sigue funcionando |

**Total previsto:**
- **0 € al mes** sin dominio propio;
- **≈ 10–15 € al año** con dominio.

**Si dejáis de pagar:** con los planes gratuitos no hay nada que pagar. Antes de cerrar nada, se descarga el Excel y una copia completa.

### Lo que falta hacer en la fase 4 (aprox. 1–2 días de trabajo)

1. **Almacenamiento en la nube:** conectar Vercel Blob en lugar de la carpeta local. Las subidas grandes irán directas al almacenamiento, porque Vercel limita el tamaño de cada envío.
2. **Copia de seguridad diaria automática** de la base de datos.
3. **Crear las cuentas** de Vercel y Neon. **Las tenéis que crear vosotros**: yo no puedo crear cuentas ni escribir contraseñas.
4. **Publicar una versión privada para revisar.** Después crearéis vuestra cuenta con el **código de alta**, que solo sabréis vosotros.
5. **Probar en vuestros iPhone y Android reales.**

Nada de esto se hace sin vuestro sí.

## 6. Archivos

- `apps/boda/`, aplicación independiente:
  - `app/`: páginas;
  - `src/editor/`: editor, invitados, publicar y respuestas;
  - `src/visual/`: copias del sobre 3D, las tarjetas y el interior aprobados;
  - `src/servidor/`: base de datos, cifrado, sesiones, archivos, informe y Excel;
  - `prisma/`: base de datos propia;
  - `tests/`: pruebas.
- `iniciar-boda.sh`: arranque.
- `apps/boda/.env`: claves de vuestro ordenador. No se versiona. **No lo borréis**: sin la clave de cifrado no se pueden leer las alergias guardadas.
