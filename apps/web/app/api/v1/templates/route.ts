import { prisma } from "@inv/db";
import { validationError, withErrors } from "@/lib/errors";
import { listPublishedTemplates, templatesQuerySchema, toPublicTemplates } from "@/server/templates/catalog";

export const dynamic = "force-dynamic";

/** Endpoint #1: catálogo publicado, filtrable por estilo (F-021) y color (F-022). Público y cacheable. */
export const GET = withErrors(async (req: Request) => {
  const params = Object.fromEntries(new URL(req.url).searchParams);
  const parsed = templatesQuerySchema.safeParse(params);
  if (!parsed.success) throw validationError(parsed.error);
  const templates = toPublicTemplates(await listPublishedTemplates(prisma), parsed.data);
  return Response.json(
    { templates },
    { headers: { "Cache-Control": "public, max-age=60, s-maxage=300, stale-while-revalidate=600" } },
  );
});
