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

  music: z
    .object({
      source: z.enum(["none", "youtube"]).default("none"),
      youtubeUrl: httpsUrl,
      autoplay: z.boolean().default(false), // aun así, solo suena tras un gesto del invitado
    })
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
    .object({ title: text(80), photos: z.array(photoSchema).max(30).default([]) })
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
        .array(z.object({ id, kind: z.enum(["question", "notice"]), label: z.string().min(1).max(200) }))
        .max(20)
        .refine(
          (qs) => qs.filter((q) => q.kind === "question").length <= MAX_CUSTOM_QUESTIONS,
          "max_questions",
        )
        .default([]),
    })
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
