/**
 * Copia local de recuperación del editor (DISENO_TECNICO_FASE4 §8.5).
 *
 * - Una entrada por invitación: `inv:editor:<slug>` con el estado aplicado, la copia de la hoja
 *   abierta (si tenía cambios sin aplicar) y la versión del servidor en la que se basa.
 * - Nunca contiene la clave de edición ni la cookie (la sesión es HttpOnly).
 * - Validada con Zod al leerla (`strict`: un campo inesperado invalida la copia); caduca a los
 *   30 días (D-8). Cualquier fallo de almacenamiento se trata como "sin copia".
 */
import { invitationDocSchema } from "@inv/template-engine";
import { isValidStyle } from "@inv/templates";
import { z } from "zod";
import type { KeyValueStorage } from "../wizard/draft";
import type { Snapshot } from "./state";

export const BACKUP_VERSION = 1;
export const BACKUP_MAX_AGE_MS = 30 * 24 * 60 * 60 * 1000;

export const backupKey = (slug: string) => `inv:editor:${slug}`;

const snapshotSchema = z
  .object({ doc: invitationDocSchema, templateId: z.string().max(64), paletteId: z.string().max(64) })
  .strict()
  .refine((s) => isValidStyle(s.templateId, s.paletteId), "style");

const backupSchema = z
  .object({
    v: z.literal(BACKUP_VERSION),
    snapshot: snapshotSchema,
    sheetDraft: snapshotSchema.nullable(),
    baseVersion: z.number().int().positive(),
    updatedAt: z.number().int().nonnegative(),
  })
  .strict();

export interface EditorBackup {
  snapshot: Snapshot;
  sheetDraft: Snapshot | null;
  baseVersion: number;
  updatedAt: number;
}

export function saveBackup(storage: KeyValueStorage | null, slug: string, backup: EditorBackup): void {
  try {
    storage?.setItem(backupKey(slug), JSON.stringify({ v: BACKUP_VERSION, ...backup }));
  } catch {
    /* cuota o modo privado: la copia es una ayuda, no un requisito */
  }
}

export function loadBackup(storage: KeyValueStorage | null, slug: string, now: number): EditorBackup | null {
  let raw: string | null = null;
  try {
    raw = storage?.getItem(backupKey(slug)) ?? null;
  } catch {
    return null;
  }
  if (!raw) return null;
  let json: unknown;
  try {
    json = JSON.parse(raw);
  } catch {
    clearBackup(storage, slug);
    return null;
  }
  const parsed = backupSchema.safeParse(json);
  if (!parsed.success || now - parsed.data.updatedAt > BACKUP_MAX_AGE_MS || parsed.data.updatedAt > now + 60_000) {
    clearBackup(storage, slug);
    return null;
  }
  const { snapshot, sheetDraft, baseVersion, updatedAt } = parsed.data;
  return { snapshot, sheetDraft, baseVersion, updatedAt };
}

export function clearBackup(storage: KeyValueStorage | null, slug: string): void {
  try {
    storage?.removeItem(backupKey(slug));
  } catch {
    /* sin almacenamiento */
  }
}
