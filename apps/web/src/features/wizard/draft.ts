/**
 * Borrador local del wizard (F-015, F-050, AT-11).
 *
 * - Versionado (`v`) y validado con Zod al recuperarlo: datos corruptos, manipulados, de otra
 *   versión o caducados se descartan sin romper la app.
 * - Nunca contiene secretos: ni editKey ni tokens (la clave de edición vive solo en memoria).
 * - Caducidad local alineada con la retención propuesta de borradores (D-8: 30 días).
 * - Cualquier fallo de almacenamiento (modo privado, cuota) se trata como "sin borrador".
 */
import { invitationDocSchema, isValidTimeZone } from "@inv/template-engine";
import { STYLE_CATEGORIES, isValidStyle } from "@inv/templates";
import { z } from "zod";
import { WIZARD_STEPS, type WizardState } from "./wizard";

export const DRAFT_STORAGE_KEY = "inv:draft";
export const DRAFT_VERSION = 1;
export const DRAFT_MAX_AGE_MS = 30 * 24 * 60 * 60 * 1000;

export interface KeyValueStorage {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

const storedStateSchema = z
  .object({
    step: z.enum(WIZARD_STEPS),
    names: z.tuple([z.string().max(40), z.string().max(40)]),
    date: z.union([z.literal(""), z.string().regex(/^\d{4}-\d{2}-\d{2}$/)]),
    noDate: z.boolean(),
    timezone: z.string().refine(isValidTimeZone),
    category: z.enum(STYLE_CATEGORIES).nullable(),
    templateId: z.string().max(64),
    paletteId: z.string().max(64),
    baseDoc: invitationDocSchema.nullable(),
    server: z.object({ slug: z.string().max(80), version: z.number().int().positive() }).nullable(),
    clientRef: z.string().uuid(),
  })
  .strict() // rechaza campos inesperados (p. ej. un editKey inyectado)
  .refine((s) => isValidStyle(s.templateId, s.paletteId), "style");

const envelopeSchema = z.object({
  v: z.literal(DRAFT_VERSION),
  savedAt: z.number().int().nonnegative(),
  state: storedStateSchema,
});

export type LoadResult =
  | { status: "none" }
  | { status: "found"; state: WizardState; savedAt: number }
  | { status: "discarded"; reason: "invalid" | "version" | "expired" };

export function loadDraft(storage: KeyValueStorage | null, now: number = Date.now()): LoadResult {
  let raw: string | null = null;
  try {
    raw = storage?.getItem(DRAFT_STORAGE_KEY) ?? null;
  } catch {
    return { status: "none" };
  }
  if (!raw) return { status: "none" };

  let json: unknown;
  try {
    json = JSON.parse(raw);
  } catch {
    clearDraft(storage);
    return { status: "discarded", reason: "invalid" };
  }
  const version = (json as { v?: unknown } | null)?.v;
  if (version !== DRAFT_VERSION) {
    // Sin migraciones registradas para otras versiones: se descarta de forma controlada
    clearDraft(storage);
    return { status: "discarded", reason: "version" };
  }
  const parsed = envelopeSchema.safeParse(json);
  if (!parsed.success) {
    clearDraft(storage);
    return { status: "discarded", reason: "invalid" };
  }
  if (now - parsed.data.savedAt > DRAFT_MAX_AGE_MS) {
    clearDraft(storage);
    return { status: "discarded", reason: "expired" };
  }
  return { status: "found", state: parsed.data.state as WizardState, savedAt: parsed.data.savedAt };
}

export function saveDraft(storage: KeyValueStorage | null, state: WizardState, now: number = Date.now()): boolean {
  if (!storage) return false;
  try {
    storage.setItem(DRAFT_STORAGE_KEY, JSON.stringify({ v: DRAFT_VERSION, savedAt: now, state }));
    return true;
  } catch {
    return false; // cuota llena o almacenamiento bloqueado: la app sigue funcionando
  }
}

export function clearDraft(storage: KeyValueStorage | null): void {
  try {
    storage?.removeItem(DRAFT_STORAGE_KEY);
  } catch {
    /* almacenamiento no disponible */
  }
}

/** Hay algo que merezca ofrecer "Reanudar": al menos un nombre escrito. */
export function hasMeaningfulContent(state: WizardState): boolean {
  return state.names.some((n) => n.trim() !== "");
}

/** Acceso seguro a localStorage (puede lanzar en modo privado o con cookies bloqueadas). */
export function browserStorage(): KeyValueStorage | null {
  try {
    return typeof window !== "undefined" ? window.localStorage : null;
  } catch {
    return null;
  }
}
