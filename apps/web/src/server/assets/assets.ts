/**
 * Fotos de la invitación (DISENO_TECNICO_FASE4 §10; decisión C-4: foto de portada en la Fase 4).
 *
 * - Subida: tipo real, tamaño, cuota por invitación, procesado (image.ts), clave aleatoria.
 * - Al guardar: toda foto del documento debe ser un `Asset` de ESA invitación (mismo id y url).
 *   Impide referenciar imágenes de terceros que registrarían la IP de los invitados.
 * - Limpieza: archivos no referenciados por el documento actual ni por las últimas versiones,
 *   con más de 24 h, se borran al crear un punto de control.
 */
import { randomBytes } from "node:crypto";
import type { Invitation, PrismaClient } from "@inv/db";
import { PHOTO_CAPACITY, type InvitationDoc } from "@inv/template-engine";
import { AppError } from "@/lib/errors";
import type { StorageProvider } from "../storage/storage";
import { ImageRejected, MAX_UPLOAD_BYTES, processImage } from "./image";

/**
 * Archivos guardados por invitación, incluidos los aún no limpiados (fotos sustituidas o quitadas
 * que se borran a las 24 h). Margen sobre la capacidad técnica de fotos en uso (F5-1).
 */
export const MAX_ASSETS_PER_INVITATION = PHOTO_CAPACITY + 20;
export const ORPHAN_GRACE_MS = 24 * 60 * 60 * 1000;
export const ORPHAN_KEEP_VERSIONS = 10;

type Db = Pick<PrismaClient, "asset" | "invitationVersion" | "$transaction">;

export interface UploadedImage {
  id: string;
  url: string;
  width: number;
  height: number;
}

export async function uploadImage(db: Db, invitation: Pick<Invitation, "id" | "status">, input: Buffer, storage: StorageProvider): Promise<UploadedImage> {
  if (invitation.status === "EXPIRED" || invitation.status === "SUSPENDED") throw new AppError("FORBIDDEN");
  if (input.length === 0) throw new AppError("UPLOAD_TYPE");
  if (input.length > MAX_UPLOAD_BYTES) throw new AppError("UPLOAD_TOO_LARGE");
  if ((await db.asset.count({ where: { invitationId: invitation.id } })) >= MAX_ASSETS_PER_INVITATION) {
    throw new AppError("UNPROCESSABLE", undefined, { file: "quota" });
  }

  let processed;
  try {
    processed = await processImage(input);
  } catch (err) {
    if (err instanceof ImageRejected) {
      throw err.reason === "type" ? new AppError("UPLOAD_TYPE") : new AppError("UNPROCESSABLE", undefined, { file: err.reason });
    }
    throw err;
  }

  const storageKey = `${randomBytes(16).toString("base64url")}.webp`;
  await storage.put(storageKey, processed.data, "image/webp");
  const asset = await db.asset.create({
    data: {
      invitationId: invitation.id,
      kind: "IMAGE",
      storageKey,
      url: storage.publicUrl(storageKey),
      mime: "image/webp",
      bytes: processed.data.length,
      width: processed.width,
      height: processed.height,
    },
  });
  return { id: asset.id, url: asset.url, width: processed.width, height: processed.height };
}

/** Fotos que referencia un documento. */
export function docPhotos(doc: Pick<InvitationDoc, "hero" | "gallery">): { id: string; url: string; path: string }[] {
  const out: { id: string; url: string; path: string }[] = [];
  if (doc.hero?.photo) out.push({ id: doc.hero.photo.id, url: doc.hero.photo.url, path: "doc.hero.photo" });
  (doc.gallery?.photos ?? []).forEach((p, i) => out.push({ id: p.id, url: p.url, path: `doc.gallery.photos.${i}` }));
  return out;
}

/** Toda foto debe ser un archivo de esta invitación; si no ⇒ VALIDATION en su campo. */
export async function assertPhotosOwned(db: Pick<PrismaClient, "asset">, invitationId: string | null, doc: InvitationDoc): Promise<void> {
  const photos = docPhotos(doc);
  if (photos.length === 0) return;
  const owned = invitationId
    ? await db.asset.findMany({ where: { invitationId, id: { in: photos.map((p) => p.id) } }, select: { id: true, url: true } })
    : [];
  const byId = new Map(owned.map((a) => [a.id, a.url]));
  const fields: Record<string, string> = {};
  for (const p of photos) if (byId.get(p.id) !== p.url) fields[p.path] = "photo_not_owned";
  if (Object.keys(fields).length > 0) throw new AppError("VALIDATION", undefined, fields);
}

/** Borra archivos huérfanos (no referenciados por el doc actual ni por las últimas versiones). */
export async function collectOrphanAssets(db: Db, invitationId: string, currentDoc: InvitationDoc, storage: StorageProvider, now: Date): Promise<number> {
  const versions = await db.invitationVersion.findMany({
    where: { invitationId },
    orderBy: { version: "desc" },
    take: ORPHAN_KEEP_VERSIONS,
    select: { doc: true },
  });
  const referenced = new Set(docPhotos(currentDoc).map((p) => p.id));
  for (const v of versions) for (const p of docPhotos(v.doc as InvitationDoc)) referenced.add(p.id);
  const candidates = await db.asset.findMany({
    where: { invitationId, createdAt: { lt: new Date(now.getTime() - ORPHAN_GRACE_MS) } },
    select: { id: true, storageKey: true },
  });
  const orphans = candidates.filter((a) => !referenced.has(a.id));
  for (const a of orphans) {
    await storage.delete(a.storageKey);
    await db.asset.delete({ where: { id: a.id } });
  }
  return orphans.length;
}
