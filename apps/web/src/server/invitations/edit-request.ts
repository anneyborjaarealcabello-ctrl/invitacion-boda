/**
 * Pegamento HTTP de la edición: credenciales de la petición → `resolveEditAccess`, comprobación
 * de origen en escrituras y renovación de la cookie (DISENO_TECNICO_FASE4 §9, §9.1).
 */
import { prisma } from "@inv/db";
import { serverEnv } from "@/lib/env";
import { editKeyFromRequest } from "../auth/edit-key";
import { getCoupleIdentity } from "../auth/session";
import { assertSameOrigin } from "../http/origin";
import { resolveEditAccess, type EditAccess } from "./edit-access";
import {
  readEditCookie,
  renewEditSession,
  serializeEditCookie,
  signEditSession,
  type CookieOptions,
} from "./edit-session";

export function cookieOptions(): CookieOptions {
  return { https: serverEnv().APP_URL.startsWith("https://") };
}

export async function editAccessFromRequest(req: Request, slug: string, opts: { write: boolean }): Promise<EditAccess> {
  const env = serverEnv();
  const access = await resolveEditAccess(prisma, {
    slug,
    editKey: editKeyFromRequest(req),
    cookie: readEditCookie(req, cookieOptions()),
    secret: env.AUTH_SECRET as string,
    now: Date.now(),
    coupleId: async () => (await getCoupleIdentity())?.coupleId ?? null,
  });
  // Las credenciales que el navegador adjunta solo (cookie, sesión) exigen Origin propio
  if (opts.write) assertSameOrigin(req, env.APP_URL, { required: access.via !== "key" });
  else assertSameOrigin(req, env.APP_URL, { required: false });
  return access;
}

/** Cabeceras con la cookie renovada si la sesión de edición está cerca de caducar. */
export function renewalHeaders(access: EditAccess, now: number): Record<string, string> {
  if (access.via !== "cookie" || !access.session) return {};
  const renewed = renewEditSession(access.session, now);
  if (!renewed) return {};
  const value = signEditSession(renewed, serverEnv().AUTH_SECRET as string);
  return { "Set-Cookie": serializeEditCookie(access.invitation.slug, value, renewed.exp - now, cookieOptions()) };
}
