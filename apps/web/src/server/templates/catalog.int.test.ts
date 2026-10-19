/**
 * Integración: sincronización del catálogo, plantillas publicadas y GET /api/v1/templates (#1).
 * Modifica temporalmente `hidden`/`isPrivate` de plantillas del catálogo y los restaura.
 */
import { prisma, syncTemplates } from "@inv/db";
import { TEMPLATES } from "@inv/templates";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { GET } from "../../../app/api/v1/templates/route";
import { assertSelectableTemplate, listPublishedTemplates } from "./catalog";

const meta = () =>
  TEMPLATES.map((t) => ({
    id: t.id,
    name: t.name.es,
    categories: [...t.categories],
    colors: [...new Set(t.palettes.map((p) => p.color))],
    sortOrder: t.sortOrder,
    isDevData: t.isDevData,
  }));

async function restore() {
  await prisma.template.updateMany({ where: { id: { in: TEMPLATES.map((t) => t.id) } }, data: { hidden: false, isPrivate: false } });
  await syncTemplates(prisma, meta());
}

beforeAll(restore);
afterAll(async () => {
  await restore();
  await prisma.$disconnect();
});

const get = async (qs = "") => {
  const res = await GET(new Request(`http://localhost/api/v1/templates${qs}`));
  return { res, body: (await res.json()) as { templates: Array<{ id: string; name: string; palettes: Array<{ id: string; color: string }> }>; error?: { code: string } } };
};

describe("sincronización del catálogo", () => {
  it("es idempotente y no toca hidden/isPrivate", async () => {
    expect((await syncTemplates(prisma, meta())).unchanged).toHaveLength(TEMPLATES.length);
    await prisma.template.update({ where: { id: "dev-noche" }, data: { hidden: true, name: "cambiado" } });
    const r = await syncTemplates(prisma, meta());
    expect(r.updated).toEqual(["dev-noche"]);
    const row = await prisma.template.findUniqueOrThrow({ where: { id: "dev-noche" } });
    expect(row.name).toBe("Noche (provisional)");
    expect(row.hidden).toBe(true); // decisión operativa conservada
    await prisma.template.update({ where: { id: "dev-noche" }, data: { hidden: false } });
  });
});

describe("plantillas publicadas (F-020)", () => {
  it("excluye ocultas y privadas, y no se pueden elegir", async () => {
    await prisma.template.update({ where: { id: "dev-litoral" }, data: { hidden: true } });
    await prisma.template.update({ where: { id: "dev-salvia" }, data: { isPrivate: true } });
    const ids = (await listPublishedTemplates(prisma)).map((t) => t.id);
    expect(ids).toEqual(["dev-aurora", "dev-noche"]);
    await expect(assertSelectableTemplate(prisma, "dev-litoral")).rejects.toMatchObject({ code: "VALIDATION" });
    await expect(assertSelectableTemplate(prisma, "dev-salvia")).rejects.toMatchObject({ code: "VALIDATION" });
    await expect(assertSelectableTemplate(prisma, "no-existe")).rejects.toMatchObject({ code: "VALIDATION" });
    await expect(assertSelectableTemplate(prisma, "dev-aurora")).resolves.toBeUndefined();

    const { body } = await get();
    expect(body.templates.map((t) => t.id)).toEqual(["dev-aurora", "dev-noche"]);
    await restore();
  });
});

describe("GET /api/v1/templates (#1)", () => {
  it("lista localizada, cacheable, con paletas y sin datos internos de la BD", async () => {
    const { res, body } = await get("?lang=en");
    expect(res.status).toBe(200);
    expect(res.headers.get("cache-control")).toContain("s-maxage");
    expect(body.templates.map((t) => t.id)).toEqual(["dev-aurora", "dev-litoral", "dev-salvia", "dev-noche"]);
    expect(body.templates[3]?.name).toBe("Night (provisional)");
    expect(JSON.stringify(body)).not.toMatch(/hidden|isPrivate|createdAt|ownerInvitationId/);
  });

  it("filtra por estilo y por color (F-021, F-022)", async () => {
    expect((await get("?category=playa")).body.templates.map((t) => t.id)).toEqual(["dev-litoral"]);
    const byColor = (await get("?color=naranja")).body.templates;
    expect(byColor.map((t) => [t.id, t.palettes.map((p) => p.id)])).toEqual([
      ["dev-litoral", ["arena"]],
      ["dev-salvia", ["terracota"]],
    ]);
  });

  it("parámetros inválidos ⇒ 400 VALIDATION", async () => {
    const { res, body } = await get("?category=<script>&color=fucsia");
    expect(res.status).toBe(400);
    expect(body.error?.code).toBe("VALIDATION");
  });
});
