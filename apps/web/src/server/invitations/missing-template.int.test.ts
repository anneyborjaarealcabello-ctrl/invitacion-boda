/**
 * A-5: plantilla presente en el catálogo de código pero ausente en PostgreSQL.
 * Se llama al route handler real de POST /api/v1/invitations (contrato HTTP completo).
 * La plantilla se elimina temporalmente de la BD y se restaura desde su manifiesto al terminar.
 */
import { randomUUID } from "node:crypto";
import { prisma, syncTemplates } from "@inv/db";
import { createInvitationDoc } from "@inv/template-engine";
import { TEMPLATES, type TemplateManifest } from "@inv/templates";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { POST } from "../../../app/api/v1/invitations/route";

let removed: TemplateManifest | undefined;

beforeAll(async () => {
  // Una plantilla del catálogo sin invitaciones que la referencien (borrable sin romper datos)
  for (const t of TEMPLATES) {
    if ((await prisma.invitation.count({ where: { templateId: t.id } })) === 0) {
      removed = t;
      break;
    }
  }
  if (!removed) throw new Error("Todas las plantillas del catálogo tienen invitaciones; no se puede simular A-5");
  await prisma.template.delete({ where: { id: removed.id } });
});

afterAll(async () => {
  if (removed) {
    const t = removed;
    // Restauración con la misma función que usa el despliegue (fuente única)
    await syncTemplates(prisma, [
      {
        id: t.id,
        name: t.name.es,
        categories: [...t.categories],
        colors: [...new Set(t.palettes.map((p) => p.color))],
        sortOrder: t.sortOrder,
        isDevData: t.isDevData,
      },
    ]);
  }
  await prisma.$disconnect();
});

describe("A-5 · plantilla del catálogo ausente en la BD", () => {
  it("responde 400 VALIDATION (no 500), sin detalles internos ni registros parciales", async () => {
    const t = removed as TemplateManifest;
    const email = "test-a5@example.test";
    const clientRef = randomUUID();
    const req = new Request("http://localhost/api/v1/invitations", {
      method: "POST",
      headers: { "content-type": "application/json", "x-forwarded-for": "203.0.113.5" },
      body: JSON.stringify({
        templateId: t.id,
        paletteId: t.palettes[0].id,
        doc: createInvitationDoc({ names: ["Ana", "Luis"] }),
        contact: { email },
        consents: { privacy: true },
        clientRef,
      }),
    });

    const res = await POST(req);
    const raw = await res.text();
    expect(res.status).toBe(400);
    const body = JSON.parse(raw) as { error: { code: string; message: string; fields?: Record<string, string> } };
    expect(body.error.code).toBe("VALIDATION");
    expect(body.error.fields).toEqual({ templateId: "invalid_style" });
    expect(res.headers.get("x-request-id")).toBeTruthy();
    // Sin filtración de detalles internos (Prisma, claves foráneas, nombres de tablas)
    // (el nombre de campo público "templateId" sí es esperable)
    expect(raw).not.toMatch(/P2003|foreign key|prisma|constraint|"Template"|Invitation_|_fkey/i);
    expect(body.error.message).toBe("Hay datos que revisar.");

    // Sin registros parciales: la transacción se revierte por completo
    expect(await prisma.invitation.count({ where: { clientRef } })).toBe(0);
    expect(await prisma.emailVerification.count({ where: { email } })).toBe(0);
    expect(await prisma.couple.count({ where: { email } })).toBe(0);
    expect(await prisma.emailLog.count({ where: { to: email } })).toBe(0);
  });
});
