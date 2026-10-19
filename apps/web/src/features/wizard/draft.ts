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
import { COLOR_FILTERS, STYLE_CATEGORIES, isValidStyle } from "@inv/templates";
import { z } from "zod";
import { WIZARD_STEPS, type WizardState } from "./wizard";

export const DRAFT_STORAGE_KEY = "inv:draft";
/** v2 (Fase 3): pasos propuesta/galería y filtros. Los borradores v1 se migran (migrateDraft). */
export const DRAFT_VERSION = 2;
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
    revealIndex: z.number().int().min(0).max(1000),
    galleryCategory: z.enum(STYLE_CATEGORIES).nullable(),
    galleryColor: z.enum(Object.keys(COLOR_FILTERS) as [string, ...string[]]).nullable(),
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

/**
 * Migraciones de versiones anteriores del borrador local. Devuelve el sobre en la versión
 * actual (aún sin validar) o null si la versión no tiene migración.
 * - v1 → v2: el paso "estilo" ya no elige diseño (pasa a propuesta/galería): se añaden los
 *   campos nuevos con valores neutros y se conserva todo lo demás, incluida la selección.
 */
export function migrateDraft(json: unknown): unknown {
  const env = json as { v?: unknown; savedAt?: unknown; state?: Record<string, unknown> } | null;
  if (!env || typeof env !== "object") return null;
  if (env.v === DRAFT_VERSION) return env;
  if (env.v === 1 && env.state && typeof env.state === "object") {
    return {
      v: 2,
      savedAt: env.savedAt,
      state: { ...env.state, revealIndex: 0, galleryCategory: null, galleryColor: null },
    };
  }
  return null;
}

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
  const migrated = migrateDraft(json);
  if (migrated === null) {
    // Versión desconocida (sin migración registrada): se descarta de forma controlada
    clearDraft(storage);
    return { status: "discarded", reason: "version" };
  }
  const parsed = envelopeSchema.safeParse(migrated);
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
