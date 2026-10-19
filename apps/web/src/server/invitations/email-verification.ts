/**
 * Verificación de titularidad del email (INC-9).
 *
 * Un borrador nace SIN pareja. Solo quien recibe el correo puede vincularlo a la pareja de ese
 * email (y crearla si no existe). Así nadie puede insertar contenido en el panel de otra persona
 * escribiendo su email, ni convertir un email ajeno en cuenta con acceso por enlace mágico.
 *
 * - Token aleatorio de 256 bits; en BD solo su SHA-256 (único).
 * - Caduca a las 24 h y es de un solo uso (marcado atómico: dos usos simultáneos ⇒ solo uno gana).
 * - Viaja en el fragmento `#t=` (no llega a logs ni a Referer) y se confirma por POST, no al abrir
 *   el enlace (los escáneres de correo que visitan enlaces no lo consumen).
 * - Errores genéricos: inválido, caducado y usado son indistinguibles para el cliente.
 */
import { createHash, randomBytes } from "node:crypto";
import type { Prisma, PrismaClient } from "@inv/db";
import { AppError } from "@/lib/errors";
import { localePath } from "@/i18n/paths";

export const VERIFICATION_TTL_MS = 24 * 60 * 60 * 1000;
const TOKEN_RE = /^[A-Za-z0-9_-]{43}$/;

export function generateVerificationToken(): string {
  return randomBytes(32).toString("base64url"); // 43 caracteres
}

export function hashVerificationToken(token: string): string {
  return createHash("sha256").update(token, "utf8").digest("hex");
}

export function isWellFormedVerificationToken(token: string): boolean {
  return TOKEN_RE.test(token);
}

export function verificationUrl(appUrl: string, lang: string, token: string): string {
  return `${appUrl.replace(/\/$/, "")}${localePath(lang, "/verificar")}#t=${token}`;
}

/** Crea la verificación dentro de la transacción de creación del borrador. */
export async function createEmailVerification(
  tx: Prisma.TransactionClient,
  data: { invitationId: string; email: string; now: Date; consentTextVersion: string; ipHash: string | null },
): Promise<string> {
  const token = generateVerificationToken();
  await tx.emailVerification.create({
    data: {
      tokenHash: hashVerificationToken(token),
      invitationId: data.invitationId,
      email: data.email,
      expiresAt: new Date(data.now.getTime() + VERIFICATION_TTL_MS),
      consentTextVersion: data.consentTextVersion,
      consentAt: data.now,
      ipHash: data.ipHash,
    },
  });
  return token;
}

/**
 * Consume el token y vincula el borrador a la pareja del email verificado.
 * Cualquier fallo (formato, inexistente, caducado, usado, borrador eliminado) ⇒ NOT_FOUND genérico.
 */
export async function confirmEmailVerification(db: PrismaClient, token: string, now: Date) {
  if (!isWellFormedVerificationToken(token)) throw new AppError("NOT_FOUND");
  const tokenHash = hashVerificationToken(token);

  return db.$transaction(async (tx) => {
    // Marcado atómico de un solo uso: solo actualiza si sigue sin usar y sin caducar
    const { count } = await tx.emailVerification.updateMany({
      where: { tokenHash, usedAt: null, expiresAt: { gt: now } },
      data: { usedAt: now },
    });
    if (count !== 1) throw new AppError("NOT_FOUND");

    const v = await tx.emailVerification.findUniqueOrThrow({
      where: { tokenHash },
      include: { invitation: { select: { id: true, slug: true, lang: true, status: true, coupleId: true } } },
    });
    if (v.invitation.status === "DELETED") throw new AppError("NOT_FOUND");

    const couple = await tx.couple.upsert({
      where: { email: v.email },
      create: { email: v.email, lang: v.invitation.lang },
      update: {},
    });
    // Solo se vincula un borrador aún sin pareja (nunca se reasigna uno ajeno)
    await tx.invitation.updateMany({
      where: { id: v.invitation.id, coupleId: null },
      data: { coupleId: couple.id, lastActivityAt: now },
    });
    // Consentimiento con la fecha y la versión de texto del momento en que se dio
    await tx.consentRecord.create({
      data: {
        coupleId: couple.id,
        kind: "privacy",
        granted: true,
        textVersion: v.consentTextVersion,
        ipHash: v.ipHash,
        createdAt: v.consentAt,
      },
    });
    await tx.auditLog.create({
      data: {
        actor: `couple:${couple.id}`,
        action: "invitation.email_verified",
        target: `invitation:${v.invitation.id}`,
      },
    });
    return { slug: v.invitation.slug, lang: v.invitation.lang };
  });
}
