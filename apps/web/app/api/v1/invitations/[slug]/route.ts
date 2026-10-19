import { prisma } from "@inv/db";
import { serverEnv } from "@/lib/env";
import { readJson, withErrors } from "@/lib/errors";
import { getStorage } from "@/server/storage/storage";
import { enforceInvitationWriteLimit, enforceRateLimit } from "@/server/http/context";
import { editAccessFromRequest, renewalHeaders } from "@/server/invitations/edit-request";
import { readDraft, readDraftVersion, saveDraft, updateInvitationSchema } from "@/server/invitations/invitations";

export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ slug: string }> };

const NO_STORE = { "Cache-Control": "private, no-store" };

/**
 * Endpoint #6: lee el borrador con `Authorization: EditKey`, cookie de edición o sesión del panel.
 * `?fields=version` devuelve solo la versión (detección temprana de conflictos, §8.3).
 */
export const GET = withErrors(async (req: Request, ctx: Ctx) => {
  enforceRateLimit("read", req);
  const { slug } = await ctx.params;
  const access = await editAccessFromRequest(req, slug, { write: false });
  const onlyVersion = new URL(req.url).searchParams.get("fields") === "version";
  const body = onlyVersion ? readDraftVersion(access.invitation) : await readDraft(prisma, access.invitation, new Date());
  return Response.json(body, { headers: NO_STORE });
});

/** Endpoint #7: guarda con control de versión (409 si cambió en otro lugar). */
export const PUT = withErrors(async (req: Request, ctx: Ctx) => {
  enforceRateLimit("write", req);
  const { slug } = await ctx.params;
  const access = await editAccessFromRequest(req, slug, { write: true });
  enforceInvitationWriteLimit(access.invitation.id);
  const input = await readJson(req, updateInvitationSchema);
  const now = new Date();
  const result = await saveDraft(prisma, access.invitation, input, now, { storage: getStorage(serverEnv().APP_ENV) });
  return Response.json(result, { headers: { ...NO_STORE, ...renewalHeaders(access, now.getTime()) } });
});
