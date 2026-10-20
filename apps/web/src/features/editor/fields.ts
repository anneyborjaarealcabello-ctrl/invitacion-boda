/**
 * Registro único de campos editables (Fase 4, ampliado en la Fase 5 · Etapa A).
 *
 * Relaciona la ruta de cada campo del documento con su hoja, su etiqueta (clave i18n
 * `editor.fields.*`), su control y, si admite formato, la clave de `doc.textStyles`.
 * Se usa para:
 *   1. tocar para editar: `data-field` del renderizador → hoja + campo enfocado;
 *   2. llevar los errores del servidor (`doc.greeting.text`) a la hoja y al campo;
 *   3. leer y escribir valores del documento de forma inmutable.
 */
import { CALENDAR_DURATIONS, NAME_MAX, SECTION_IDS, type FormattableField, type InvitationDoc, type SectionId } from "@inv/template-engine";

/** Cada sección de la invitación tiene su hoja, con el mismo id. */
export const SECTION_SHEETS: readonly SectionId[] = SECTION_IDS;
/** Hojas generales: no son secciones que se puedan ocultar u ordenar. */
export const GENERAL_SHEETS = ["event", "music", "footer"] as const;
export const CONTENT_SHEETS = [...SECTION_IDS, ...GENERAL_SHEETS] as const;
export const STYLE_SHEETS = ["design", "colors", "typography"] as const;
export type GeneralSheetId = (typeof GENERAL_SHEETS)[number];
export type ContentSheetId = SectionId | GeneralSheetId;
export type SheetId = ContentSheetId | (typeof STYLE_SHEETS)[number];

export type FieldInput =
  | "text"
  | "textarea"
  | "time"
  | "date"
  | "timezone"
  | "email"
  | "tel"
  | "url"
  | "select"
  | "checkbox"
  | "photo"
  | "gallery"
  | "schedule"
  | "colors"
  | "accounts"
  | "registry";

export interface FieldOption {
  value: string | number;
  /** Clave en messages: editor.options.<label>, o texto literal si `literal` */
  label: string;
  literal?: boolean;
}

export interface FieldDef {
  path: string;
  sheet: ContentSheetId;
  /** Clave en messages: editor.fields.<label> */
  label: string;
  input: FieldInput;
  max?: number;
  format?: FormattableField;
  /** Admite **negrita** y _cursiva_ (markdown ligero, BL-1.4) */
  markdownLite?: boolean;
  /** Aparece en la vista con su `data-field` (para tocar y editar) */
  rendered: boolean;
  /** Ayuda: clave en editor.fields.<hint> */
  hint?: string;
  options?: readonly FieldOption[];
}

const sectionTitle = (sheet: SectionId, format?: FormattableField): FieldDef => ({
  path: `${sheet}.title`,
  sheet,
  label: "sectionTitle",
  input: "text",
  max: 80,
  ...(format ? { format } : {}),
  rendered: true,
});

const venue = (which: "ceremony" | "party"): FieldDef[] => [
  { path: `${which}.title`, sheet: which, label: "sectionTitle", input: "text", max: 80, format: `${which}.title`, rendered: true },
  { path: `${which}.time`, sheet: which, label: "time", input: "time", rendered: true },
  { path: `${which}.venue`, sheet: which, label: "venue", input: "text", max: 120, format: `${which}.venue`, rendered: true },
  { path: `${which}.address`, sheet: which, label: "address", input: "text", max: 200, rendered: true },
  { path: `${which}.mapsQuery`, sheet: which, label: "mapsQuery", input: "text", max: 200, rendered: false, hint: "mapsQueryHint" },
  { path: `${which}.mapButton`, sheet: which, label: "mapButton", input: "text", max: 40, rendered: false, hint: "mapButtonHint" },
  { path: `${which}.hideMap`, sheet: which, label: "hideMap", input: "checkbox", rendered: false },
  { path: `${which}.note`, sheet: which, label: "note", input: "textarea", max: 400, format: `${which}.note`, rendered: true },
];

export const FIELDS: readonly FieldDef[] = [
  { path: "couple.names.0", sheet: "hero", label: "name1", input: "text", max: NAME_MAX, format: "couple.names", rendered: true },
  { path: "couple.names.1", sheet: "hero", label: "name2", input: "text", max: NAME_MAX, format: "couple.names", rendered: true },
  { path: "couple.connector", sheet: "hero", label: "connector", input: "text", max: 8, rendered: true, hint: "connectorHint" },
  { path: "couple.monogram", sheet: "hero", label: "monogram", input: "text", max: 12, rendered: true, hint: "monogramHint" },
  { path: "hero.tagline", sheet: "hero", label: "tagline", input: "text", max: 60, format: "hero.tagline", rendered: true },
  { path: "hero.dateText", sheet: "hero", label: "dateText", input: "text", max: 60, format: "hero.dateText", rendered: true, hint: "dateTextHint" },
  { path: "hero.place", sheet: "hero", label: "place", input: "text", max: 120, format: "hero.place", rendered: true },
  { path: "hero.photo", sheet: "hero", label: "photo", input: "photo", rendered: true },
  // Fecha y hora del evento (A3, requisito 21)
  { path: "event.date", sheet: "event", label: "eventDate", input: "date", rendered: false, hint: "eventDateHint" },
  { path: "event.time", sheet: "event", label: "eventTime", input: "time", rendered: false },
  { path: "event.timezone", sheet: "event", label: "eventTimezone", input: "timezone", rendered: false },
  // Saludo
  sectionTitle("greeting", "greeting.title"),
  { path: "greeting.text", sheet: "greeting", label: "greetingText", input: "textarea", max: 1500, format: "greeting.text", markdownLite: true, rendered: true },
  // Cuenta atrás
  sectionTitle("countdown"),
  { path: "countdown.labels.days", sheet: "countdown", label: "labelDays", input: "text", max: 16, rendered: false, hint: "labelsHint" },
  { path: "countdown.labels.hours", sheet: "countdown", label: "labelHours", input: "text", max: 16, rendered: false },
  { path: "countdown.labels.minutes", sheet: "countdown", label: "labelMinutes", input: "text", max: 16, rendered: false },
  { path: "countdown.labels.seconds", sheet: "countdown", label: "labelSeconds", input: "text", max: 16, rendered: false },
  ...venue("ceremony"),
  ...venue("party"),
  // Programa
  sectionTitle("schedule", "schedule.title"),
  { path: "schedule.items", sheet: "schedule", label: "scheduleItems", input: "schedule", rendered: true },
  // Galería (A5)
  sectionTitle("gallery"),
  { path: "gallery.photos", sheet: "gallery", label: "galleryPhotos", input: "gallery", rendered: true },
  // Vestimenta
  sectionTitle("dresscode"),
  { path: "dresscode.intro", sheet: "dresscode", label: "intro", input: "textarea", max: 600, rendered: false },
  { path: "dresscode.men", sheet: "dresscode", label: "dresscodeMen", input: "textarea", max: 300, rendered: false },
  { path: "dresscode.women", sheet: "dresscode", label: "dresscodeWomen", input: "textarea", max: 300, rendered: false },
  { path: "dresscode.palette", sheet: "dresscode", label: "dresscodePalette", input: "colors", rendered: false, hint: "dresscodePaletteHint" },
  { path: "dresscode.inspirationUrl", sheet: "dresscode", label: "inspirationUrl", input: "url", max: 500, rendered: false, hint: "httpsHint" },
  { path: "dresscode.inspirationLabel", sheet: "dresscode", label: "linkLabel", input: "text", max: 40, rendered: false },
  // Regalos
  sectionTitle("gifts"),
  { path: "gifts.text", sheet: "gifts", label: "giftsText", input: "textarea", max: 1000, markdownLite: true, rendered: false },
  { path: "gifts.accounts", sheet: "gifts", label: "giftsAccounts", input: "accounts", rendered: false, hint: "giftsAccountsHint" },
  { path: "gifts.registry", sheet: "gifts", label: "giftsRegistry", input: "registry", rendered: false },
  { path: "gifts.externalUrl", sheet: "gifts", label: "giftsExternalUrl", input: "url", max: 500, rendered: false, hint: "httpsHint" },
  { path: "gifts.externalLabel", sheet: "gifts", label: "linkLabel", input: "text", max: 40, rendered: false },
  { path: "gifts.allowTransferNotice", sheet: "gifts", label: "giftsAllowNotice", input: "checkbox", rendered: false },
  // Agenda (añadir al calendario)
  sectionTitle("calendar"),
  { path: "calendar.intro", sheet: "calendar", label: "intro", input: "textarea", max: 400, rendered: false },
  { path: "calendar.eventName", sheet: "calendar", label: "calendarEventName", input: "text", max: 120, rendered: false, hint: "calendarEventNameHint" },
  {
    path: "calendar.durationHours",
    sheet: "calendar",
    label: "calendarDuration",
    input: "select",
    rendered: false,
    options: CALENDAR_DURATIONS.map((h) => ({ value: h, label: `${h} h`, literal: true })),
  },
  { path: "calendar.buttonLabel", sheet: "calendar", label: "buttonLabel", input: "text", max: 40, rendered: false },
  // Confirmación de asistencia (el constructor de preguntas llega en la Etapa C)
  sectionTitle("rsvp"),
  { path: "rsvp.subtitle", sheet: "rsvp", label: "rsvpSubtitle", input: "textarea", max: 300, rendered: false },
  { path: "rsvp.deadlineText", sheet: "rsvp", label: "rsvpDeadline", input: "text", max: 120, rendered: false, hint: "rsvpDeadlineHint" },
  {
    path: "rsvp.channel",
    sheet: "rsvp",
    label: "rsvpChannel",
    input: "select",
    rendered: false,
    options: [
      { value: "email", label: "channelEmail" },
      { value: "whatsapp", label: "channelWhatsapp" },
      { value: "both", label: "channelBoth" },
    ],
  },
  { path: "rsvp.notifyEmail", sheet: "rsvp", label: "rsvpNotifyEmail", input: "email", max: 254, rendered: false, hint: "rsvpNotifyEmailHint" },
  { path: "rsvp.whatsappNumber", sheet: "rsvp", label: "rsvpWhatsapp", input: "tel", max: 16, rendered: false, hint: "rsvpWhatsappHint" },
  { path: "rsvp.fields.companions", sheet: "rsvp", label: "askCompanions", input: "checkbox", rendered: false },
  { path: "rsvp.fields.children", sheet: "rsvp", label: "askChildren", input: "checkbox", rendered: false },
  { path: "rsvp.fields.dietary", sheet: "rsvp", label: "askDietary", input: "checkbox", rendered: false, hint: "askDietaryHint" },
  { path: "rsvp.fields.song", sheet: "rsvp", label: "askSong", input: "checkbox", rendered: false },
  { path: "rsvp.fields.guestEmail", sheet: "rsvp", label: "askGuestEmail", input: "checkbox", rendered: false },
  { path: "rsvp.buttonLabel", sheet: "rsvp", label: "buttonLabel", input: "text", max: 40, rendered: false },
  { path: "rsvp.thanksTitle", sheet: "rsvp", label: "rsvpThanksTitle", input: "text", max: 80, rendered: false },
  { path: "rsvp.thanksText", sheet: "rsvp", label: "rsvpThanksText", input: "textarea", max: 400, rendered: false },
  // Música (F5-2: proveedores extensibles; la reproducción se hace en la Fase 8)
  {
    path: "music.source",
    sheet: "music",
    label: "musicSource",
    input: "select",
    rendered: false,
    options: [
      { value: "none", label: "musicNone" },
      { value: "youtube", label: "musicYoutube" },
    ],
  },
  { path: "music.url", sheet: "music", label: "musicUrl", input: "url", max: 500, rendered: false, hint: "musicUrlHint" },
  { path: "music.playOnOpen", sheet: "music", label: "musicPlayOnOpen", input: "checkbox", rendered: false, hint: "musicPlayOnOpenHint" },
  // Pie
  { path: "footer.text", sheet: "footer", label: "footerText", input: "text", max: 200, rendered: true },
];

const BY_PATH = new Map(FIELDS.map((f) => [f.path, f]));

export function fieldDef(path: string): FieldDef | undefined {
  return BY_PATH.get(path);
}

export function fieldsOf(sheet: ContentSheetId): FieldDef[] {
  return FIELDS.filter((f) => f.sheet === sheet);
}

/** Hoja de un `data-section` de la vista (tocar fuera de un campo concreto). */
export function sheetForSection(sectionId: string): ContentSheetId | null {
  return (CONTENT_SHEETS as readonly string[]).includes(sectionId) ? (sectionId as ContentSheetId) : null;
}

export function isSectionSheet(id: string): id is SectionId {
  return (SECTION_SHEETS as readonly string[]).includes(id);
}

/**
 * Error del servidor (`doc.ceremony.time`, `doc.couple.names.0`…) → campo del registro, buscando
 * el prefijo más largo (p. ej. `doc.schedule.items.2.time` → `schedule.items`).
 */
export function fieldForServerError(key: string): FieldDef | undefined {
  const parts = key.replace(/^doc\./, "").split(".");
  for (let n = parts.length; n > 0; n--) {
    const f = BY_PATH.get(parts.slice(0, n).join("."));
    if (f) return f;
  }
  return undefined;
}

// ── lectura y escritura inmutable por ruta ─────────────────────────────────

export function getAt(doc: InvitationDoc, path: string): unknown {
  let cur: unknown = doc;
  for (const key of path.split(".")) {
    if (cur === null || typeof cur !== "object") return undefined;
    cur = (cur as Record<string, unknown>)[key];
  }
  return cur;
}

/** Copia solo los nodos de la ruta (el resto se comparte): instantáneas baratas para el historial. */
export function setAt(doc: InvitationDoc, path: string, value: unknown): InvitationDoc {
  const keys = path.split(".");
  const write = (node: unknown, i: number): unknown => {
    const key = keys[i] as string;
    const base = (node ?? {}) as Record<string, unknown> | unknown[];
    const current = (base as Record<string, unknown>)[key];
    const next = i === keys.length - 1 ? value : write(current, i + 1);
    if (Object.is(current, next)) return node;
    if (Array.isArray(base)) {
      const copy = [...base];
      copy[Number(key)] = next;
      return copy;
    }
    return { ...base, [key]: next };
  };
  return write(doc, 0) as InvitationDoc;
}
