/**
 * Derechos por plan (F5-1). Único lugar donde viven los límites comerciales; la capacidad
 * técnica (lo que el producto soporta) es otra cosa y no depende del plan.
 *
 * Mientras no existan planes de pago, todas las invitaciones están en la beta gratuita.
 */

/** Capacidad técnica: fotos por invitación (portada + galería + historia). */
export const PHOTO_CAPACITY = 40;

export const PLANS = ["beta"] as const;
export type Plan = (typeof PLANS)[number];

export interface Entitlements {
  /** Fotos en uso por invitación (portada incluida) */
  maxPhotos: number;
  /** Tamaño máximo de cada foto subida, en bytes */
  maxPhotoBytes: number;
}

const ENTITLEMENTS: Record<Plan, Entitlements> = {
  // PLAN_BETA_Y_MVP.md §2.3
  beta: { maxPhotos: 12, maxPhotoBytes: 10 * 1024 * 1024 },
};

export const DEFAULT_PLAN: Plan = "beta";

export function entitlementsFor(plan: Plan = DEFAULT_PLAN): Entitlements {
  const e = ENTITLEMENTS[plan];
  // Ningún plan puede prometer más de lo que el producto soporta
  return { ...e, maxPhotos: Math.min(e.maxPhotos, PHOTO_CAPACITY) };
}

/** Fotos en uso en un documento (cada una cuenta una vez aunque se repita). */
export function countDocPhotos(doc: { hero?: { photo: { id: string } | null }; gallery?: { photos: { id: string }[] } }): number {
  const ids = new Set<string>();
  if (doc.hero?.photo) ids.add(doc.hero.photo.id);
  for (const p of doc.gallery?.photos ?? []) ids.add(p.id);
  return ids.size;
}
