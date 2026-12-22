# Publicar la invitación de Borja y Anne · guía sencilla

> Estado: **todo preparado, nada contratado ni publicado.** La invitación sigue en **borrador**.
> Ningún paso de esta guía se hace sin vuestra autorización expresa.

## 1. Cómo quedará montada

| Pieza | Para qué | Servicio propuesto | Coste |
|---|---|---|---|
| La página | La invitación, el editor y el panel | **Vercel** (plan Hobby) | Gratis para uso personal |
| La base de datos | Textos, invitados, respuestas | **Neon** (plan Free) | Gratis |
| Fotos y música | Que no dependan de vuestro ordenador | **Backblaze B2** (o Cloudflare R2) | Gratis hasta 10 GB |
| Copias de seguridad | Copia diaria cifrada, 30 días | En el mismo almacenamiento de fotos | Gratis |
| Dirección propia (opcional) | p. ej. `borjayanne.com` | Cualquier registrador | ~10–15 € al año |

Sin dominio propio, la dirección sería del tipo `https://borja-y-anne.vercel.app`.

### Límites que conviene conocer (comprobadlos al crear cada cuenta: cambian de vez en cuando)

- **Vercel Hobby**: gratis para proyectos personales y no comerciales (una boda lo es). Las peticiones al
  servidor admiten ~4,5 MB; por eso las fotos y la canción **se suben directamente** al almacenamiento
  (ya está programado). Permite tareas programadas (la copia diaria).
- **Neon Free**: 0,5 GB de datos (de sobra: una boda ocupa unos pocos MB), horas de servidor limitadas
  al mes (de sobra para una invitación), y recuperación de cambios de las últimas horas. Si un mes se
  superase, **no cobra**: se pausa hasta el mes siguiente. Por eso hay además copia diaria propia.
- **Backblaze B2**: 10 GB gratis **sin tarjeta**; descargas gratis hasta 3 veces lo guardado. Las fotos
  de la invitación ocupan muy poco (cada foto se guarda en tres tamaños optimizados).
  Alternativa: **Cloudflare R2** (10 GB gratis, descargas gratis, pero **pide tarjeta** al crear la cuenta).

## 2. Lo que tendréis que hacer vosotros (cuando lo autoricéis)

Yo no puedo crear cuentas ni aceptar condiciones por vosotros. Son cuatro pasos de unos minutos:

1. **GitHub**: el código ya está en vuestro repositorio. Antes, con vuestra autorización, guardaré los
   cambios de la boda (un «commit» solo de la carpeta de la boda) y los subiré.
2. **Vercel** (vercel.com → «Sign up» con vuestra cuenta de GitHub):
   - «Add New → Project» → elegir el repositorio → **Root Directory: `apps/boda`**.
   - No pulséis «Deploy» todavía: primero hacen falta las variables (paso 4).
3. **Neon** (neon.tech → «Sign up») → crear un proyecto en una región de Europa → copiar la
   «connection string» **directa** (no la «pooled»).
4. **Backblaze B2** (backblaze.com → B2 Cloud Storage → «Sign up», sin tarjeta):
   - crear un **bucket** público (p. ej. `invitacion-borja-anne`);
   - crear una **Application Key** con acceso a ese bucket y copiar `keyID` y `applicationKey`;
   - anotar el **Endpoint** del bucket (p. ej. `s3.eu-central-003.backblazeb2.com`).

Después me pasáis esos datos **por un canal privado** (nunca por WhatsApp de grupo ni por correo
compartido) o los escribís vosotros en Vercel, y yo:

- escribo las variables en Vercel (lista completa en `apps/boda/.env.example`);
- preparo el almacenamiento con `npx tsx scripts/preparar-almacenamiento.ts https://vuestra-direccion`
  (permisos del navegador y prueba de guardar/leer/borrar);
- despliego **en borrador** y comprobamos juntos que todo funciona;
- creáis vuestra cuenta del editor con el código de alta.

## 3. Qué seguiréis pudiendo hacer después de publicar

**Todo desde el editor, sin programar**: textos, fotos, música, apartados (activar, ordenar, rellenar),
tarjeta y letras, invitados y familias, cerrar o abrir confirmaciones, y despublicar. Cada cambio se
guarda solo y los invitados lo ven al momento (la invitación se genera en cada visita).

## 4. Borrador, enlaces y respuestas

- **Mientras esté en borrador**, la dirección general y los enlaces de cada familia muestran solo
  «Estamos preparando nuestra invitación» y **no admiten respuestas**. Solo vosotros la veis completa
  desde «Vista previa» (con vuestra cuenta).
- **Cada familia** tiene su enlace secreto (`/i/<código>`) con sus nombres y su formulario; las
  respuestas llegan al panel «Respuestas» y al Excel. Esto lo comprueban las pruebas automáticas.
- **Publicar** es un botón del panel («Publicar»), y solo lo pulsaréis vosotros cuando lo decidáis.

## 5. Copias de seguridad

- **Automática**: cada madrugada, copia **cifrada** de invitación, invitados, respuestas e historial en
  el almacenamiento; se guardan las 30 últimas.
- **Manual**: botón «Copia de seguridad» en el panel de respuestas (archivo cifrado para guardar vosotros).
- **Recuperar**: `npx tsx scripts/restaurar-copia.ts <copia.bin>` (comprueba) y `--restaurar` (recupera).
- **Importante**: la clave `BODA_CLAVE_CIFRADO` es necesaria para leer copias y alergias. Guardadla
  también en un sitio seguro fuera del ordenador (por ejemplo, un gestor de contraseñas).

## 6. Antes de publicar (lista final)

- [ ] Textos, horas y lugares reales (sin textos de prueba).
- [ ] IBAN válido o vacío.
- [ ] Revisar la página de privacidad (`/privacidad`): es un borrador para revisar.
- [ ] Confirmación con **enlace único** (elegido el 22/12/2026: cada invitado escribe su nombre; no hace falta lista) probada con 2 o 3 familiares.
- [ ] Pasar a internet lo que ya está en este ordenador (textos, fotos, música): lo hago yo al montar Neon y Backblaze.
- [ ] Probar en iPhone y Android.
- [ ] Vuestra autorización para publicar.
