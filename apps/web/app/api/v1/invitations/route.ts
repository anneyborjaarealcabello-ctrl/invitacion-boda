import { prisma } from "@inv/db";
import { readJson, withErrors } from "@/lib/errors";
import { enforceRateLimit, enforceRecipientLimit, requestContext } from "@/server/http/context";
import { createDraftInvitation, createInvitationSchema } from "@/server/invitations/invitations";

export const dynamic = "force-dynamic";

/** Endpoint #5: crea el borrador en servidor (RF-02). Devuelve slug + editKey una sola vez. */
export const POST = withErrors(async (req: Request) => {
  enforceRateLimit("create", req);
  const input = await readJson(req, createInvitationSchema);
  enforceRecipientLimit(input.contact.email);
  const result = await createDraftInvitation(prisma, input, requestContext(req));
  return Response.json(result, { status: 201, headers: { "Cache-Control": "no-store" } });
});
