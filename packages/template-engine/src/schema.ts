/**
 * Esquema único del documento de invitación (BL-1).
 *
 * Todas las plantillas consumen este documento; la plantilla solo aporta presentación,
 * por eso cambiar de plantilla no pierde contenido (RF-03).
 * Regla general BL-1.1: cadena vacía = usar el texto por defecto de la plantilla/idioma.
 *
 * Los nombres de campo son propios (no los del producto de referencia).
 */
import { z } from "zod";
import { DATE_RE, TIME_RE, isValidTimeZone, validateEventDate } from "./date";
import { MUSIC_SOURCES, musicRef, upgradeMusic } from "./music";
import { PHOTO_CAPACITY } from "./entitlements";
import { SECTION_IDS } from "./sections";

export const LANGS = ["es", "en"] as const;
export type Lang = (typeof LANGS)[number];

export const NAME_MAX = 40;
export const MAX_CUSTOM_QUESTIONS = 6; // BL-7
export const CALENDAR_DURATIONS = [2, 3, 4, 5, 6, 7, 8, 10, 12] as const; // BL-1.8

const HEX = /^#[0-9a-fA-F]{6}$/;

/** Texto libre con límite; vacío permitido (= valor por defecto). */
const text = (max: number) => z.string().max(max).default("");
const hex = z.string().regex(HEX, "color_hex");
const id = z.string().min(1).max(32);

/** Solo https; vacío permitido. */
export const httpsUrl = z
  .string()
  .max(500)
  .refine((v) => {
    if (v === "") return true;
    try {
      const u = new URL(v);
      return u.protocol === "https:" && u.hostname.includes(".");
    } catch {
      return false;
    }
  }, "https_url")
  .default("");

export const personNameSchema = z
  .string()
  .transform((v) => v.trim())
  .pipe(z.string().min(1, "required").max(NAME_MAX, "too_long"));

const photoSchema = z.object({
  id,
  url: z.string().max(500),
  focusX: z.number().min(0).max(100).default(50),
  focusY: z.number().min(0).max(100).default(50),
  /** Texto alternativo (accesibilidad); vacío = decorativa */
  alt: text(140),
});

const venueSchema = z.object({
  title: text(80),
  time: z.union([z.literal(""), z.string().regex(TIME_RE, "time")]).default(""),
  venue: text(120),
  address: text(200),
  mapsQuery: text(200),
  mapButton: text(40),
  note: text(400),
  hideMap: z.boolean().default(false),
});

const textStyleSchema = z.object({
  bold: z.boolean().optional(),
  italic: z.boolean().optional(),
  scale: z.number().int().min(50).max(200).optional(), // %
  align: z.enum(["left", "center", "right"]).optional(),
});

// ── Preguntas del RSVP (U-7) ────────────────────────────────────────────────

export const QUESTION_TYPES = ["text", "choice", "yesno"] as const;
export const OPTION_AUDIENCES = ["all", "adult", "child"] as const;
export const QUESTION_PRESETS = ["menu", "transport", "stay"] as const;
export const MIN_CHOICE_OPTIONS = 2;
export const MAX_CHOICE_OPTIONS = 8;

const questionOptionSchema = z.object({
  id,
  label: z.string().trim().min(1, "required").max(80, "too_long"),
  /** Para quién se muestra la opción cuando la pregunta es por persona (opciones infantiles) */
  audience: z.enum(OPTION_AUDIENCES).default("all"),
});

/**
 * Pregunta personalizada o aviso. Los campos nuevos tienen valor por defecto: las preguntas
 * guardadas antes (solo `kind` y `label`) se leen como texto libre opcional.
 * Los ids de pregunta y de opción son estables: los totales y el export (9b/10a) se calculan
 * por id, no por texto.
 */
const questionSchema = z.object({
  id,
  kind: z.enum(["question", "notice"]),
  label: z.string().min(1).max(200),
  type: z.enum(QUESTION_TYPES).default("text"),
  required: z.boolean().default(false),
  /** Cada asistente (titular, acompañantes y niños) responde por separado */
  perPerson: z.boolean().default(false),
  options: z.array(questionOptionSchema).max(MAX_CHOICE_OPTIONS).default([]),
  preset: z.enum(QUESTION_PRESETS).nullable().default(null),
});

export type RsvpQuestion = z.infer<typeof questionSchema>;

/** Reglas de coherencia de las preguntas (U-7); rutas relativas al bloque `rsvp`. */
export function questionIssues(
  questions: readonly RsvpQuestion[],
  childrenEnabled: boolean,
): { path: (string | number)[]; message: string }[] {
  const issues: { path: (string | number)[]; message: string }[] = [];
  const ids = new Set<string>();
  questions.forEach((q, i) => {
    if (ids.has(q.id)) issues.push({ path: ["questions", i, "id"], message: "duplicate" });
    ids.add(q.id);
    if (q.kind !== "question") return;
    if (q.type !== "choice") {
      if (q.options.length > 0) issues.push({ path: ["questions", i, "options"], message: "options_not_allowed" });
      return;
    }
    if (q.options.length < MIN_CHOICE_OPTIONS) issues.push({ path: ["questions", i, "options"], message: "min_options" });
    const optionIds = new Set<string>();
    for (const o of q.options) {
      if (optionIds.has(o.id)) issues.push({ path: ["questions", i, "options"], message: "duplicate" });
      optionIds.add(o.id);
    }
    // Con opciones por grupo, cada grupo que responde debe tener al menos una opción
    if (q.perPerson && q.options.some((o) => o.audience !== "all")) {
      const forAdults = q.options.filter((o) => o.audience !== "child").length;
      const forChildren = q.options.filter((o) => o.audience !== "adult").length;
      if (forAdults === 0) issues.push({ path: ["questions", i, "options"], message: "no_adult_options" });
      if (childrenEnabled && forChildren === 0) issues.push({ path: ["questions", i, "options"], message: "no_child_options" });
    }
  });
  return issues;
}

/** Opciones que verá una persona según su grupo (adulto/niño). Las infantiles, solo si se piden niños. */
export function optionsFor(q: RsvpQuestion, person: "adult" | "child", childrenEnabled: boolean) {
  return q.options.filter((o) => {
    if (o.audience === "all") return true;
    if (o.audience === "child") return person === "child" && childrenEnabled;
    return person === "adult";
  });
}

/** Etiquetas que delatan una pregunta sobre salud: deben ir al campo protegido de alergias (U-7). */
const HEALTH_WORDS = /alerg|intoleran|cel[ií]ac|gluten|lactosa|al[eé]rg|allerg|intoleran|coeliac|celiac|dietary/i;
export function looksLikeHealthQuestion(label: string): boolean {
  return HEALTH_WORDS.test(label);
}

export const eventSchema = z
  .object({
    date: z.union([z.null(), z.string().regex(DATE_RE, "date_format")]).default(null),
    time: z.union([z.null(), z.string().regex(TIME_RE, "time")]).default(null),
    timezone: z.string().refine(isValidTimeZone, "timezone").default("Europe/Madrid"),
  })
  .default({});

export const invitationDocSchema = z.object({
  schemaVersion: z.literal(1).default(1),
  lang: z.enum(LANGS).default("es"),

  couple: z.object({
    names: z.tuple([personNameSchema, personNameSchema]),
    connector: text(8), // vacío = "&"
    monogram: text(12), // vacío = derivado (BL-1.5)
  }),

  event: eventSchema,

  sections: z
    .array(z.object({ id: z.enum(SECTION_IDS), enabled: z.boolean() }))
    .max(SECTION_IDS.length),

  theme: z
    .object({
      colors: z.record(z.string().max(32), hex).default({}), // overrides de tokens de la plantilla
      titleFont: text(60),
      bodyFont: text(60),
      envelope: z
        .object({ paper: z.union([z.literal(""), hex]).default(""), seal: z.union([z.literal(""), hex]).default("") })
        .default({}),
    })
    .default({}),

  // Proveedores extensibles (music.ts, F5-2). Lee también la forma anterior (youtubeUrl/autoplay).
  music: z
    .preprocess(
      upgradeMusic,
      z
        .object({
          source: z.enum(MUSIC_SOURCES).default("none"),
          url: z.string().max(500).default(""),
          // "Intentar reproducir al abrir": solo tras el gesto del invitado y si el navegador lo permite
          playOnOpen: z.boolean().default(false),
        })
        .superRefine((m, ctx) => {
          if (m.source !== "none" && musicRef(m.source, m.url) === null) {
            ctx.addIssue({ code: "custom", path: ["url"], message: "music_url" });
          }
        }),
    )
    .default({}),

  /** Formato por nodo editable in-place, clave = ruta del campo (p. ej. "greeting.text"). */
  textStyles: z.record(z.string().max(80), textStyleSchema).default({}),

  hero: z
    .object({
      tagline: text(60),
      dateText: text(60),
      place: text(120),
      photo: z.union([z.null(), photoSchema]).default(null),
    })
    .default({}),

  greeting: z.object({ title: text(80), text: text(1500) }).default({}),

  countdown: z
    .object({
      title: text(80),
      labels: z
        .object({ days: text(16), hours: text(16), minutes: text(16), seconds: text(16) })
        .default({}),
    })
    .default({}),

  ceremony: venueSchema.default({}),
  party: venueSchema.default({}),

  schedule: z
    .object({
      title: text(80),
      items: z.array(z.object({ id, time: text(10), label: text(120) })).max(20).default([]),
    })
    .default({}),

  gallery: z
    .object({ title: text(80), photos: z.array(photoSchema).max(PHOTO_CAPACITY).default([]) })
    .default({}),

  dresscode: z
    .object({
      title: text(80),
      intro: text(600),
      men: text(300),
      women: text(300),
      palette: z.array(hex).max(6).default([]),
      inspirationUrl: httpsUrl,
      inspirationLabel: text(40),
    })
    .default({}),

  gifts: z
    .object({
      title: text(80),
      text: text(1000),
      accounts: z
        .array(z.object({ id, holder: text(80), iban: text(42), alias: text(60) }))
        .max(2)
        .default([]),
      registry: z
        .array(z.object({ id, emoji: text(8), title: text(80), amount: text(40) }))
        .max(24)
        .default([]),
      externalUrl: httpsUrl,
      externalLabel: text(40),
      allowTransferNotice: z.boolean().default(true),
    })
    .default({}),

  calendar: z
    .object({
      title: text(80),
      intro: text(400),
      buttonLabel: text(40),
      eventName: text(120),
      durationHours: z
        .number()
        .refine((n) => (CALENDAR_DURATIONS as readonly number[]).includes(n), "duration")
        .default(6),
    })
    .default({}),

  rsvp: z
    .object({
      channel: z.enum(["email", "whatsapp", "both"]).default("email"),
      notifyEmail: z.union([z.literal(""), z.string().email("email")]).default(""),
      whatsappNumber: z
        .union([z.literal(""), z.string().regex(/^\+[1-9]\d{6,14}$/, "e164")])
        .default(""),
      title: text(80),
      subtitle: text(300),
      deadlineText: text(120),
      buttonLabel: text(40),
      thanksTitle: text(80),
      thanksText: text(400),
      fields: z
        .object({
          dietary: z.boolean().default(true),
          song: z.boolean().default(false),
          guestEmail: z.boolean().default(true),
          companions: z.boolean().default(true),
          children: z.boolean().default(false),
        })
        .default({}),
      questions: z
        .array(questionSchema)
        .max(20)
        .refine(
          (qs) => qs.filter((q) => q.kind === "question").length <= MAX_CUSTOM_QUESTIONS,
          "max_questions",
        )
        .default([]),
    })
    .superRefine((r, ctx) => questionIssues(r.questions, r.fields.children).forEach((i) => ctx.addIssue({ code: "custom", ...i })))
    .default({}),

  footer: z.object({ text: text(200) }).default({}),
});

export type InvitationDoc = z.infer<typeof invitationDocSchema>;
export type InvitationDocInput = z.input<typeof invitationDocSchema>;

/**
 * Validación para guardar en servidor: además del esquema, aplica la regla de rango de fecha
 * (C-4), que depende de "hoy" y por eso no está en el esquema estático.
 */
export function validateDocForSave(input: unknown, now: Date = new Date()) {
  const parsed = invitationDocSchema.safeParse(input);
  if (!parsed.success) return parsed;
  const date = parsed.data.event.date;
  if (date !== null) {
    const r = validateEventDate(date, now);
    if (!r.ok) {
      return {
        success: false as const,
        error: new z.ZodError([
          { code: "custom", path: ["event", "date"], message: `date_${r.error}` },
        ]),
      };
    }
  }
  return parsed;
}

/**
 * Documento guardado → forma actual, para leerlo en el editor (compatibilidad, DISENO_TECNICO_FASE5
 * §3.5). Completa los campos nuevos con sus valores por defecto y convierte las formas anteriores
 * (p. ej. la música `youtubeUrl`/`autoplay`). No aplica reglas que dependan de "hoy" (rango de
 * fecha): un borrador antiguo siempre se puede abrir. Si el documento no encaja en el esquema, se
 * devuelve tal cual, solo con la música convertida, para no perder nada de lo guardado.
 */
export function upgradeStoredDoc(raw: unknown): InvitationDoc {
  const parsed = invitationDocSchema.safeParse(raw);
  if (parsed.success) return parsed.data;
  if (!raw || typeof raw !== "object") return raw as InvitationDoc;
  const r = raw as Record<string, unknown>;
  return { ...r, music: upgradeMusic(r.music ?? {}) } as InvitationDoc;
}
