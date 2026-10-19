/**
 * Registro único de campos editables de la Fase 4 (DISENO_TECNICO_FASE4 §5).
 *
 * Relaciona la ruta de cada campo del documento con su hoja, su etiqueta (clave i18n
 * `editor.fields.*`), su control y, si admite formato, la clave de `doc.textStyles`.
 * Se usa para:
 *   1. tocar para editar: `data-field` del renderizador → hoja + campo enfocado;
 *   2. llevar los errores del servidor (`doc.greeting.text`) a la hoja y al campo;
 *   3. leer y escribir valores del documento de forma inmutable.
 */
import { NAME_MAX, type FormattableField, type InvitationDoc } from "@inv/template-engine";

export const CONTENT_SHEETS = ["hero", "greeting", "ceremony", "party", "schedule"] as const;
export const STYLE_SHEETS = ["design", "colors", "typography"] as const;
export type ContentSheetId = (typeof CONTENT_SHEETS)[number];
export type SheetId = ContentSheetId | (typeof STYLE_SHEETS)[number];

export type FieldInput = "text" | "textarea" | "time" | "checkbox" | "photo" | "schedule";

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
}

const venue = (which: "ceremony" | "party"): FieldDef[] => [
  { path: `${which}.title`, sheet: which, label: "sectionTitle", input: "text", max: 80, format: `${which}.title`, rendered: true },
  { path: `${which}.time`, sheet: which, label: "time", input: "time", rendered: true },
  { path: `${which}.venue`, sheet: which, label: "venue", input: "text", max: 120, format: `${which}.venue`, rendered: true },
  { path: `${which}.address`, sheet: which, label: "address", input: "text", max: 200, rendered: true },
  { path: `${which}.mapsQuery`, sheet: which, label: "mapsQuery", input: "text", max: 200, rendered: false },
  { path: `${which}.mapButton`, sheet: which, label: "mapButton", input: "text", max: 40, rendered: false },
  { path: `${which}.hideMap`, sheet: which, label: "hideMap", input: "checkbox", rendered: false },
  { path: `${which}.note`, sheet: which, label: "note", input: "textarea", max: 400, format: `${which}.note`, rendered: true },
];

export const FIELDS: readonly FieldDef[] = [
  { path: "couple.names.0", sheet: "hero", label: "name1", input: "text", max: NAME_MAX, format: "couple.names", rendered: true },
  { path: "couple.names.1", sheet: "hero", label: "name2", input: "text", max: NAME_MAX, format: "couple.names", rendered: true },
  { path: "couple.connector", sheet: "hero", label: "connector", input: "text", max: 8, rendered: true },
  { path: "couple.monogram", sheet: "hero", label: "monogram", input: "text", max: 12, rendered: true },
  { path: "hero.tagline", sheet: "hero", label: "tagline", input: "text", max: 60, format: "hero.tagline", rendered: true },
  { path: "hero.dateText", sheet: "hero", label: "dateText", input: "text", max: 60, format: "hero.dateText", rendered: true },
  { path: "hero.place", sheet: "hero", label: "place", input: "text", max: 120, format: "hero.place", rendered: true },
  { path: "hero.photo", sheet: "hero", label: "photo", input: "photo", rendered: true },
  { path: "greeting.title", sheet: "greeting", label: "sectionTitle", input: "text", max: 80, format: "greeting.title", rendered: true },
  { path: "greeting.text", sheet: "greeting", label: "greetingText", input: "textarea", max: 1500, format: "greeting.text", markdownLite: true, rendered: true },
  ...venue("ceremony"),
  ...venue("party"),
  { path: "schedule.title", sheet: "schedule", label: "sectionTitle", input: "text", max: 80, format: "schedule.title", rendered: true },
  { path: "schedule.items", sheet: "schedule", label: "scheduleItems", input: "schedule", rendered: true },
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
