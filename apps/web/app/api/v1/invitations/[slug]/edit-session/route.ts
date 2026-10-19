import { prisma } from "@inv/db";
import { serverEnv } from "@/lib/env";
import { AppError, withErrors } from "@/lib/errors";
import { editKeyFromRequest } from "@/server/auth/edit-key";
import { enforceRateLimit } from "@/server/http/context";
import { assertSameOrigin } from "@/server/http/origin";
import { cookieOptions } from "@/server/invitations/edit-request";
import { clearEditCookie, isCookieSafeSlug, issueEditSession, serializeEditCookie, signEditSession } from "@/server/invitations/edit-session";
import { findForKey } from "@/server/invitations/invitations";

export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ slug: string }> };

const NO_STORE = { "Cache-Control": "private, no-store" };

/**
 * Cambia la clave de edición (presentada una vez en `Authorization: EditKey`) por una cookie
 * HttpOnly limitada a la API de esta invitación (DISENO_TECNICO_FASE4 §9.1).
 */
export const POST = withErrors(async (req: Request, ctx: Ctx) => {
  enforceRateLimit("editSession", req);
  const env = serverEnv();
  assertSameOrigin(req, env.APP_URL, { required: false });
  const key = editKeyFromRequest(req);
  if (!key) throw new AppError("UNAUTHORIZED");
  const { slug } = await ctx.params;
  const invitation = await findForKey(prisma, slug, key);
  const now = Date.now();
  const payload = issueEditSession(invitation.id, invitation.editKeyHash, now);
  const cookie = serializeEditCookie(invitation.slug, signEditSession(payload, env.AUTH_SECRET as string), payload.exp - now, cookieOptions());
  return Response.json(
    { slug: invitation.slug, expiresAt: new Date(payload.exp).toISOString() },
    { headers: { ...NO_STORE, "Set-Cookie": cookie } },
  );
});

/** "Salir de la edición en este dispositivo": retira la cookie. */
export const DELETE = withErrors(async (req: Request, ctx: Ctx) => {
  assertSameOrigin(req, serverEnv().APP_URL, { required: true });
  const { slug } = await ctx.params;
  if (!isCookieSafeSlug(slug)) throw new AppError("NOT_FOUND");
  return new Response(null, { status: 204, headers: { ...NO_STORE, "Set-Cookie": clearEditCookie(slug, cookieOptions()) } });
});
