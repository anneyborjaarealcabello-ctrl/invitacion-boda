/**
 * Contenido editable de la invitación de Borja y Anne. Todo lo que los novios cambian desde el
 * editor vive aquí, en un único documento que se guarda en la base de datos.
 *
 * Regla: no se inventa nada. Salvo los nombres y la fecha, todo empieza vacío; un apartado vacío
 * no se muestra a los invitados (ver `estadoApartado`).
 */
import { z } from "zod";

// ── piezas ──────────────────────────────────────────────────────────────

/** Una foto subida y cómo se encuadra donde se usa */
export const RefFotoZ = z.object({
  clave: z.string().regex(/^[A-Za-z0-9_-]{8,64}$/),
  ancho: z.number().int().positive(),
  alto: z.number().int().positive(),
  /** Punto de interés en % (0–100): lo que se mantiene a la vista al recortar */
  x: z.number().min(0).max(100).default(50),
  y: z.number().min(0).max(100).default(50),
  /** Acercamiento (1 = sin acercar) */
  zoom: z.number().min(1).max(3).default(1),
  /** Descripción para quien no ve la foto y pie opcional */
  alt: z.string().max(200).default(""),
  pie: z.string().max(200).default(""),
});
export type RefFoto = z.infer<typeof RefFotoZ>;

const texto = (max: number) => z.string().max(max).default("");
const hora = z.union([z.literal(""), z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/)]).default("");
const fecha = z.union([z.literal(""), z.string().regex(/^\d{4}-\d{2}-\d{2}$/)]).default("");
const url = z.union([z.literal(""), z.string().url().max(500).refine((u) => /^https:\/\//i.test(u), "Solo enlaces https")]).default("");

const LugarZ = z.object({
  nombre: texto(120),
  direccion: texto(200),
  hora,
  nota: texto(400),
  /** Enlace a mapas propio (opcional): si no, se genera con la dirección */
  mapa: url,
  /** Foto del lugar (opcional) */
  foto: RefFotoZ.nullable().default(null),
});

export const SECCIONES = [
  "presentacion",
  "historia",
  "fotos",
  "cuenta",
  "ceremonia",
  "banquete",
  "mapas",
  "programa",
  "rsvp",
  "vestimenta",
  "regalos",
  "alojamiento",
  "transporte",
  "playlist",
  "album",
  "calendario",
  "preguntas",
] as const;
export type SeccionId = (typeof SECCIONES)[number];

export const NOMBRE_SECCION: Record<SeccionId, string> = {
  presentacion: "Presentación",
  historia: "Nuestra historia",
  fotos: "Fotografías",
  cuenta: "Cuenta atrás",
  ceremonia: "Ceremonia",
  banquete: "Banquete",
  mapas: "Ubicaciones y mapas",
  programa: "Programa del día",
  rsvp: "Confirmación de asistencia",
  vestimenta: "Código de vestimenta",
  regalos: "Regalos",
  alojamiento: "Alojamiento",
  transporte: "Transporte",
  playlist: "Playlist",
  album: "Álbum de recuerdos",
  calendario: "Añadir al calendario",
  preguntas: "Preguntas frecuentes",
};

/** Las 12 letras (licencia OFL, ver fuentes.ts de las tarjetas) */
export const FUENTES_IDS = ["pinyon", "greatvibes", "alexbrush", "monsieur", "allura", "corinthia", "cormorant", "playfair", "bodoni", "cinzel", "italiana", "tenor"] as const;

const porcentaje = z.number().min(0).max(100);
const RectZ = z.object({ x: porcentaje, y: porcentaje, w: z.number().min(1).max(100), h: z.number().min(1).max(100) });
/** Marcas del retablo de ejemplo (en % de su imagen) */
export const MARCAS_RETABLO_EJEMPLO = { puertas: { x: 8.9, y: 29.3, w: 82.7, h: 64.8 }, junta: 50.8, manija: { x: 50.5, y: 60.5, r: 7.3 } };
/** Tarjeta E: la imagen del retablo cerrado y dónde están sus puertas, la junta y la manija */
export const RetabloZ = z.object({
  imagen: RefFotoZ.nullable().default(null),
  puertas: RectZ,
  junta: porcentaje,
  manija: z.object({ x: porcentaje, y: porcentaje, r: z.number().min(1).max(20) }),
});
export type Retablo = z.infer<typeof RetabloZ>;

const PersonalizacionZ = z.object({
  tarjeta: z.enum(["A", "B", "C", "D", "E"]).default("A"),
  conector: z.enum(["&", "y"]).default("&"),
  frase: texto(40),
  monograma: z.string().max(3).default(""),
  fuenteNombres: z.enum(FUENTES_IDS).default("pinyon"),
  fuenteTexto: z.enum(FUENTES_IDS).default("cormorant"),
  tamano: z.number().min(0.85).max(1.15).default(1),
  espaciado: z.number().min(-0.03).max(0.12).default(0),
  tinta: z.string().regex(/^#[0-9a-f]{6}$/i).default("#2b2623"),
  acabado: z.enum(["champan", "oroRosa", "plata", "oroViejo"]).default("champan"),
  papel: z.enum(["acuarela", "rubor", "salvia", "niebla", "marfil"]).default("acuarela"),
  faja: z.enum(["azul", "champan", "burdeos", "salvia", "noche"]).default("azul"),
  /** Portada tras la tarjeta: vuestra foto a pantalla completa o tipográfica con el monograma */
  portadaEstilo: z.enum(["foto", "monograma"]).default("foto"),
  /** Foto de la tarjeta A (y del interior del retablo, tarjeta E) */
  foto: RefFotoZ.nullable().default(null),
  retablo: RetabloZ.default({ imagen: null, ...MARCAS_RETABLO_EJEMPLO }),
});

export const ColorZ = z.object({ nombre: texto(40), hex: z.string().regex(/^#[0-9a-f]{6}$/i) });

export const PreguntaZ = z.object({
  id: z.string().regex(/^[a-z0-9-]{3,40}$/),
  texto: z.string().min(1).max(200),
  tipo: z.enum(["texto", "sino"]),
  porPersona: z.boolean().default(false),
});

export const ContenidoZ = z.object({
  novios: z.object({ nombreA: z.string().min(1).max(40), nombreB: z.string().min(1).max(40), lugar: texto(60) }),
  fecha: z.object({ dia: z.string().regex(/^\d{4}-\d{2}-\d{2}$/), zona: z.string().default("Europe/Madrid") }),
  diseno: PersonalizacionZ,
  /** Foto principal (portada del interior y vista previa al compartir) */
  portada: RefFotoZ.nullable().default(null),
  musica: z.object({
    modo: z.enum(["ninguna", "propia", "catalogo", "youtube"]).default("ninguna"),
    propia: z
      .object({ clave: z.string().regex(/^[A-Za-z0-9_-]{8,64}\.(mp3|m4a|aac|ogg|wav)$/), nombre: z.string().max(200), mime: z.string().max(40), titulo: texto(120), autor: texto(120), derechos: z.literal(true), /** segundo en que empieza a sonar (se salta el silencio inicial) */ inicio: z.number().min(0).max(600).default(0), /** el inicio ya se ha medido en el archivo */ analizada: z.boolean().default(false) })
      .nullable()
      .default(null),
    catalogo: z.enum(["air-bach"]).default("air-bach"),
    youtube: z.object({ id: z.string().regex(/^[A-Za-z0-9_-]{11}$/), url: z.string().max(300), titulo: texto(200) }).nullable().default(null),
    volumen: z.number().min(0.1).max(1).default(0.7),
  }),
  apartados: z.object({
    orden: z.array(z.enum(SECCIONES)).default([...SECCIONES]),
    activos: z.record(z.enum(SECCIONES), z.boolean()).default({}),
  }),
  presentacion: z.object({ titulo: texto(120), texto: texto(2000), firma: texto(120), /** foto de fondo (desenfocada); sin ella, la foto principal */ foto: RefFotoZ.nullable().default(null) }),
  historia: z.object({
    antes: texto(60),
    capitulos: z.array(z.object({ id: z.string(), anio: texto(20), titulo: texto(120), texto: texto(1500), foto: RefFotoZ.nullable().default(null) })).max(8).default([]),
  }),
  fotos: z.object({ texto: texto(400), lista: z.array(RefFotoZ).max(40).default([]) }),
  ceremonia: LugarZ,
  banquete: LugarZ,
  mapas: z.object({ texto: texto(400) }),
  programa: z.object({ momentos: z.array(z.object({ id: z.string(), hora, titulo: texto(120), detalle: texto(300) })).max(20).default([]) }),
  vestimenta: z.object({
    codigo: texto(80),
    texto: texto(1000),
    /** colores que proponéis (en el orden elegido) */
    colores: z.array(ColorZ).max(8).default([]),
    /** colores que preferís que se eviten (opcional) */
    coloresEvitar: z.array(ColorZ).max(8).default([]),
    /** mostrar o no las muestras de color en la invitación */
    mostrarColores: z.boolean().default(true),
    evitar: texto(300),
  }),
  regalos: z.object({ texto: texto(2000), listaNombre: texto(120), listaUrl: url, titular: texto(120), iban: texto(42), concepto: texto(120) }),
  alojamiento: z.object({
    texto: texto(800),
    lugares: z.array(z.object({ id: z.string(), nombre: texto(120), tipo: texto(60), distancia: texto(80), nota: texto(400), codigo: texto(60), url })).max(12).default([]),
  }),
  transporte: z.object({
    texto: texto(1000),
    paradas: z.array(z.object({ id: z.string(), nombre: texto(120), direccion: texto(200), horaIda: hora })).max(12).default([]),
    horaVuelta: texto(120),
    aparcamiento: texto(400),
    taxi: texto(200),
  }),
  playlist: z.object({ texto: texto(400), url }),
  album: z.object({ texto: texto(600), url }),
  preguntas: z.object({ lista: z.array(z.object({ id: z.string(), pregunta: texto(200), respuesta: texto(1200) })).max(20).default([]) }).default({}),
  rsvp: z.object({
    /** Enlace único: cada invitado escribe su nombre en la invitación general (sin lista previa) */
    abierto: z.boolean().default(false),
    /** Enlace único: cuántas personas están invitadas en total (para contar las que faltan por responder) */
    previstos: z.number().int().min(0).max(5000).default(0),
    fechaLimite: fecha,
    texto: texto(600),
    preguntar: z.object({
      menu: z.boolean().default(true),
      alergias: z.boolean().default(true),
      intolerancias: z.boolean().default(true),
      necesidades: z.boolean().default(true),
      autobus: z.boolean().default(true),
      vuelta: z.boolean().default(true),
      cancion: z.boolean().default(false),
      comentarios: z.boolean().default(true),
    }),
    /** Opciones de menú (la primera es la general) */
    menus: z.array(z.string().min(1).max(60)).min(1).max(8).default(["General", "Vegetariano", "Infantil"]),
    personalizadas: z.array(PreguntaZ).max(10).default([]),
  }),
  despedida: z.object({ texto: texto(300) }),
  privacidad: z.object({ responsable: texto(200), contacto: texto(200) }),
});

export type Contenido = z.infer<typeof ContenidoZ>;
export type Lugar = Contenido["ceremonia"];

/** Contenido inicial: solo los nombres y la fecha reales; lo demás, vacío */
export function contenidoInicial(): Contenido {
  return ContenidoZ.parse({
    novios: { nombreA: "Borja", nombreB: "Anne" },
    fecha: { dia: "2027-06-26" },
    diseno: {},
    musica: {},
    apartados: {},
    presentacion: {},
    historia: {},
    fotos: {},
    ceremonia: {},
    banquete: {},
    mapas: {},
    programa: {},
    vestimenta: {},
    regalos: {},
    alojamiento: {},
    transporte: {},
    playlist: {},
    album: {},
    preguntas: {},
    rsvp: { preguntar: {} },
    despedida: {},
    privacidad: {},
  });
}

/** Lee un contenido guardado, completando lo que falte con los valores por defecto */
export function leerContenido(guardado: unknown): Contenido {
  const base = contenidoInicial();
  const r = ContenidoZ.safeParse(fusionar(base, guardado));
  return r.success ? r.data : base;
}

function fusionar(base: unknown, extra: unknown): unknown {
  if (Array.isArray(extra)) return extra;
  if (extra && typeof extra === "object" && base && typeof base === "object" && !Array.isArray(base)) {
    const r: Record<string, unknown> = { ...(base as Record<string, unknown>) };
    for (const [k, v] of Object.entries(extra)) r[k] = fusionar((base as Record<string, unknown>)[k], v);
    return r;
  }
  return extra === undefined ? base : extra;
}

/**
 * IBAN válido: formato internacional (2 letras de país, 2 dígitos de control y 11–30 caracteres) y
 * dígitos de control correctos (módulo 97, ISO 13616). Acepta espacios.
 */
export function ibanValido(iban: string) {
  const t = iban.replace(/\s+/g, "").toUpperCase();
  if (!/^[A-Z]{2}\d{2}[A-Z0-9]{11,30}$/.test(t)) return false;
  if (t.startsWith("ES") && t.length !== 24) return false;
  const reordenado = t.slice(4) + t.slice(0, 4);
  let resto = 0;
  for (const ch of reordenado) {
    const v = /[A-Z]/.test(ch) ? String(ch.charCodeAt(0) - 55) : ch;
    for (const d of v) resto = (resto * 10 + Number(d)) % 97;
  }
  return resto === 1;
}

// ── qué apartados se ven ────────────────────────────────────────────────

const lleno = (t: string) => t.trim().length > 0;
const lugarLleno = (l: Lugar) => lleno(l.nombre) || lleno(l.direccion);

/** Si un apartado tiene lo mínimo para mostrarse, y si no, qué le falta (para el editor) */
export function estadoApartado(c: Contenido, id: SeccionId): { completo: boolean; falta?: string } {
  const ok = { completo: true };
  const no = (falta: string) => ({ completo: false, falta });
  switch (id) {
    case "presentacion":
      return lleno(c.presentacion.texto) ? ok : no("Escribid el texto de bienvenida");
    case "historia":
      if (c.historia.capitulos.some((x) => lleno(x.titulo) || lleno(x.texto))) return ok;
      return no(c.historia.capitulos.length ? "Escribid el título o el texto del capítulo" : "Añadid al menos un capítulo");
    case "fotos":
      return c.fotos.lista.length > 0 ? ok : no("Subid al menos una fotografía");
    case "cuenta":
    case "calendario":
    case "rsvp":
      return ok;
    case "ceremonia":
      return lugarLleno(c.ceremonia) ? ok : no("Falta el lugar o la dirección");
    case "banquete":
      return lugarLleno(c.banquete) ? ok : no("Falta el lugar o la dirección");
    case "mapas":
      return lleno(c.ceremonia.direccion) || lleno(c.banquete.direccion) || lleno(c.ceremonia.mapa) || lleno(c.banquete.mapa) ? ok : no("Falta alguna dirección");
    case "programa":
      return c.programa.momentos.some((m) => lleno(m.titulo)) ? ok : no("Añadid al menos un momento");
    case "vestimenta":
      return lleno(c.vestimenta.codigo) || lleno(c.vestimenta.texto) ? ok : no("Indicad el código o un texto");
    case "regalos":
      // un IBAN escrito pero no válido nunca se publica (no se muestran datos de prueba como reales)
      if (lleno(c.regalos.iban) && !ibanValido(c.regalos.iban)) return no("El IBAN no es válido: revisadlo (o borradlo) para que se pueda mostrar");
      return lleno(c.regalos.texto) || lleno(c.regalos.iban) || lleno(c.regalos.listaUrl) ? ok : no("Añadid un texto, una cuenta o una lista");
    case "alojamiento":
      return c.alojamiento.lugares.some((h) => lleno(h.nombre)) || lleno(c.alojamiento.texto) ? ok : no("Añadid algún alojamiento o un texto");
    case "transporte":
      return c.transporte.paradas.some((p) => lleno(p.nombre)) || lleno(c.transporte.texto) ? ok : no("Añadid paradas o un texto");
    case "playlist":
      return lleno(c.playlist.url) || lleno(c.playlist.texto) ? ok : no("Añadid el enlace de la lista o un texto");
    case "album":
      return lleno(c.album.url) ? ok : no("Falta el enlace del álbum compartido");
    case "preguntas":
      return c.preguntas.lista.some((q) => lleno(q.pregunta) && lleno(q.respuesta)) ? ok : no("Añadid al menos una pregunta con su respuesta");
  }
}

/** Activo por defecto: todos, salvo que los novios lo desactiven */
export const estaActivo = (c: Contenido, id: SeccionId) => c.apartados.activos[id] !== false;

/** Apartados que ven los invitados, en su orden */
export function apartadosVisibles(c: Contenido): SeccionId[] {
  const orden = [...c.apartados.orden, ...SECCIONES.filter((s) => !c.apartados.orden.includes(s))];
  return orden.filter((id) => estaActivo(c, id) && estadoApartado(c, id).completo);
}

/**
 * ¿Se pide una canción al confirmar? Sí, si los novios lo activan o si se ve la playlist (que invita
 * a proponer canciones: la propuesta se envía con la confirmación y llega a «Respuestas»).
 */
export const pideCancion = (c: Contenido) => c.rsvp.preguntar.cancion || apartadosVisibles(c).includes("playlist");

// ── fechas ──────────────────────────────────────────────────────────────

const MESES = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"];
const DIAS = ["domingo", "lunes", "martes", "miércoles", "jueves", "viernes", "sábado"];

/** «Sábado, 26 de junio de 2027» */
export function fechaLarga(iso: string) {
  const [a, m, d] = iso.split("-").map(Number);
  if (!a || !m || !d) return "";
  const dia = DIAS[new Date(Date.UTC(a, m - 1, d)).getUTCDay()] ?? "";
  return `${dia.charAt(0).toUpperCase()}${dia.slice(1)}, ${d} de ${MESES[m - 1]} de ${a}`;
}

/** «26 · 06 · 2027» */
export function fechaCorta(iso: string) {
  const [a, m, d] = iso.split("-");
  return a && m && d ? `${d} · ${m} · ${a}` : "";
}

/** «1 de mayo» */
export function diaMes(iso: string) {
  const [, m, d] = iso.split("-").map(Number);
  return m && d ? `${d} de ${MESES[m - 1]}` : "";
}

export const nuevoId = () => Math.random().toString(36).slice(2, 10);
