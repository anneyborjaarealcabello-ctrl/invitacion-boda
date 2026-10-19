import { withErrors } from "@/lib/errors";

export const dynamic = "force-dynamic";

export const GET = withErrors(async () =>
  Response.json({ ok: true, service: "web", time: new Date().toISOString() }),
);
