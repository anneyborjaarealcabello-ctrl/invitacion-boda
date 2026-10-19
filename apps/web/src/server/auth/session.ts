/**
 * Identidad de la pareja en peticiones del panel. La autorización SIEMPRE se resuelve en servidor
 * a partir de la sesión de base de datos; nunca se confía en el cliente ni solo en el middleware.
 */
import { prisma } from "@inv/db";
import { AppError } from "@/lib/errors";
import { findCoupleByUserId } from "../couples/couples";
import { auth } from "./auth";

export interface CoupleIdentity {
  userId: string;
  coupleId: string;
  email: string;
}

/** Devuelve la pareja de la sesión o null (usuario sin sesión o sin pareja vinculada). */
export async function getCoupleIdentity(): Promise<CoupleIdentity | null> {
  const session = await auth();
  const userId = session?.user?.id;
  if (!userId) return null;
  const couple = await findCoupleByUserId(prisma, userId);
  if (!couple) return null;
  return { userId, coupleId: couple.id, email: couple.email };
}

/** Para API: 401 sin sesión válida de pareja. */
export async function requireCoupleIdentity(): Promise<CoupleIdentity> {
  const identity = await getCoupleIdentity();
  if (!identity) throw new AppError("UNAUTHORIZED");
  return identity;
}
