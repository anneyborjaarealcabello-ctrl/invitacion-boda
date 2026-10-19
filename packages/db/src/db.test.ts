/**
 * Pruebas de integración contra la BD de desarrollo (requiere `docker compose up -d` y migraciones).
 * Se ejecutan con `pnpm --filter @inv/db test:db`; no forman parte de `pnpm test`.
 * Todo lo creado usa el prefijo "test-" y se borra al terminar.
 */
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { Prisma, prisma } from "./index";

const TPL = "test-tpl";
const SLUG = "test-lucia-y-tomas";

async function cleanup() {
  await prisma.invitation.deleteMany({ where: { slug: { startsWith: "test-" } } });
  await prisma.template.deleteMany({ where: { id: TPL } });
}

beforeAll(async () => {
  await cleanup();
  await prisma.template.create({
    data: { id: TPL, name: "Test", categories: ["romanticas"], colors: [], sortOrder: 999, isDevData: true },
  });
});

afterAll(async () => {
  await cleanup();
  await prisma.$disconnect();
});

describe("base de datos (integración)", () => {
  it("guarda y lee una invitación con doc JSON", async () => {
    const inv = await prisma.invitation.create({
      data: {
        slug: SLUG,
        editKeyHash: "a".repeat(64),
        templateId: TPL, paletteId: "p",
        market: "EUROPE",
        doc: { couple: { names: ["Lucía", "Tomás"] } },
        eventDate: new Date("2027-09-18"),
      },
    });
    const read = await prisma.invitation.findUniqueOrThrow({ where: { id: inv.id } });
    expect(read.status).toBe("DRAFT");
    expect(read.unlimitedEdits).toBe(true);
    expect(read.docVersion).toBe(1);
    expect((read.doc as { couple: { names: string[] } }).couple.names).toEqual(["Lucía", "Tomás"]);
  });

  it("el slug es único", async () => {
    await expect(
      prisma.invitation.create({
        data: { slug: SLUG, editKeyHash: "b".repeat(64), templateId: TPL, paletteId: "p", market: "EUROPE", doc: {} },
      }),
    ).rejects.toBeInstanceOf(Prisma.PrismaClientKnownRequestError);
  });

  it("RSVP: un registro por (invitación, email); upsert actualiza sin duplicar", async () => {
    const inv = await prisma.invitation.findUniqueOrThrow({ where: { slug: SLUG } });
    const key = { invitationId_email: { invitationId: inv.id, email: "marta@example.com" } };
    const base = { invitationId: inv.id, email: "marta@example.com", name: "Marta Gómez", nameNormalized: "marta gomez" };
    await prisma.rsvp.upsert({ where: key, create: { ...base, attending: true }, update: { attending: true } });
    await prisma.rsvp.upsert({ where: key, create: { ...base, attending: false }, update: { attending: false } });
    const all = await prisma.rsvp.findMany({ where: { invitationId: inv.id } });
    expect(all).toHaveLength(1);
    expect(all[0]?.attending).toBe(false);
  });

  it("borrar la invitación borra en cascada sus RSVP", async () => {
    const inv = await prisma.invitation.findUniqueOrThrow({ where: { slug: SLUG } });
    await prisma.invitation.delete({ where: { id: inv.id } });
    expect(await prisma.rsvp.count({ where: { invitationId: inv.id } })).toBe(0);
  });

  it("ProcessedWebhook impide procesar dos veces el mismo evento", async () => {
    const id = `test-evt-${Date.now()}`;
    await prisma.processedWebhook.create({ data: { id, provider: "STRIPE" } });
    await expect(prisma.processedWebhook.create({ data: { id, provider: "STRIPE" } })).rejects.toBeInstanceOf(
      Prisma.PrismaClientKnownRequestError,
    );
    await prisma.processedWebhook.delete({ where: { id } });
  });
});
