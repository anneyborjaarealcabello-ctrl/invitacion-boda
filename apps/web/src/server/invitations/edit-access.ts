/**
 * Autorización de edición de una invitación (DISENO_TECNICO_FASE4 §9.4).
 *
 * Tres vías con los mismos permisos sobre ESA invitación y ninguno sobre otras:
 *   1. `Authorization: EditKey <clave>` (wizard y clientes existentes)
 *   2. cookie de sesión de edición (edit-session.ts)
 *   3. sesión del panel de la pareja propietaria
 *
 * Respuestas:
 * - clave presentada pero incorrecta, o invitación inexistente/eliminada → NOT_FOUND
 * - sin ninguna credencial válida → UNAUTHORIZED (no revela si el slug existe)
 * - sesión de otra pareja → FORBIDDEN (AT-23)
 */
import type { Invitation, PrismaClient } from "@inv/db";
import { AppError } from "@/lib/errors";
import { sessionMatches, verifyEditSession, type EditSessionPayload } from "./edit-session";
import { findForKey } from "./invitations";

export type EditAccessVia = "key" | "cookie" | "session";

export interface EditAccess {
  invitation: Invitation;
  via: EditAccessVia;
  /** Contenido de la cookie cuando el acceso es por cookie (para renovarla) */
  session: EditSessionPayload | null;
}

export interface EditAccessInput {
  slug: string;
  editKey: string | null;
  cookie: string | null;
  secret: string;
  now: number;
  /** Pareja de la sesión del panel; solo se consulta si hace falta */
  coupleId: () => Promise<string | null>;
}

export async function resolveEditAccess(db: Pick<PrismaClient, "invitation">, input: EditAccessInput): Promise<EditAccess> {
  if (input.editKey) {
    // Clave presentada: decide ella (no se cae a otras vías si es incorrecta)
    return { invitation: await findForKey(db, input.slug, input.editKey), via: "key", session: null };
  }

  const invitation = await db.invitation.findUnique({ where: { slug: input.slug } });
  const alive = invitation !== null && invitation.status !== "DELETED";

  const session = verifyEditSession(input.cookie, input.secret, input.now);
  if (session && alive && sessionMatches(session, invitation)) {
    return { invitation, via: "cookie", session };
  }

  const coupleId = await input.coupleId();
  if (coupleId) {
    if (!alive) throw new AppError("NOT_FOUND");
    if (invitation.coupleId !== coupleId) throw new AppError("FORBIDDEN");
    return { invitation, via: "session", session: null };
  }
  throw new AppError("UNAUTHORIZED");
}
