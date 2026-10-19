import { prisma } from "@inv/db";
import { AppError, readJson, withErrors } from "@/lib/errors";
import { editKeyFromRequest } from "@/server/auth/edit-key";
import { enforceRateLimit } from "@/server/http/context";
import { getDraftForEdit, updateDraft, updateInvitationSchema } from "@/server/invitations/invitations";

export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ slug: string }> };

function requireKey(req: Request): string {
  const key = editKeyFromRequest(req);
  if (!key) throw new AppError("UNAUTHORIZED");
  return key;
}

const NO_STORE = { "Cache-Control": "private, no-store" };

/** Endpoint #6: lee el borrador con `Authorization: EditKey <clave>`. */
export const GET = withErrors(async (req: Request, ctx: Ctx) => {
  enforceRateLimit("edit", req);
  const key = requireKey(req);
  const { slug } = await ctx.params;
  return Response.json(await getDraftForEdit(prisma, slug, key, new Date()), { headers: NO_STORE });
});

/** Endpoint #7: guarda cambios con control de versión (409 si cambió en otro lugar). */
export const PUT = withErrors(async (req: Request, ctx: Ctx) => {
  enforceRateLimit("edit", req);
  const key = requireKey(req);
  const { slug } = await ctx.params;
  const input = await readJson(req, updateInvitationSchema);
  return Response.json(await updateDraft(prisma, slug, key, input, new Date()), { headers: NO_STORE });
});
