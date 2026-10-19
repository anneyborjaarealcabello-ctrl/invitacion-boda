/**
 * Servicio de parejas: relación Couple ↔ User (Auth.js).
 * La pareja nace al guardar el borrador con email (Fase 2); el User nace en su primer acceso
 * por enlace mágico, y entonces se vinculan por email normalizado (D-9, C-6).
 */
import type { PrismaClient } from "@inv/db";

type Db = Pick<PrismaClient, "couple">;

export function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

export async function isCoupleEmail(db: Db, email: string): Promise<boolean> {
  const couple = await db.couple.findUnique({ where: { email: normalizeEmail(email) }, select: { id: true } });
  return couple !== null;
}

/**
 * Vincula la pareja con el usuario autenticado. Idempotente.
 * Nunca reasigna una pareja ya vinculada a otro usuario.
 */
export async function linkCoupleToUser(db: Db, userId: string, email: string): Promise<boolean> {
  const { count } = await db.couple.updateMany({
    where: { email: normalizeEmail(email), userId: null },
    data: { userId },
  });
  return count > 0;
}

export async function findCoupleByUserId(db: Db, userId: string) {
  return db.couple.findUnique({ where: { userId }, select: { id: true, email: true, lang: true } });
}
