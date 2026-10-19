import { prisma } from "@inv/db";
import { withErrors } from "@/lib/errors";
import { requireCoupleIdentity } from "@/server/auth/session";
import { getOwnedInvitation, getPanelSummary } from "@/server/panel/panel";

export const dynamic = "force-dynamic";

/** Endpoint #22: resumen del panel. 401 sin sesión, 403 si es de otra pareja, 404 si no existe. */
export const GET = withErrors(async (_req: Request, ctx: { params: Promise<{ slug: string }> }) => {
  const { coupleId } = await requireCoupleIdentity();
  const { slug } = await ctx.params;
  const invitation = await getOwnedInvitation(prisma, coupleId, slug);
  const summary = await getPanelSummary(prisma, invitation);
  return Response.json(summary, { headers: { "Cache-Control": "private, no-store" } });
});
