/**
 * Integración con PostgreSQL: vinculación User↔Couple y autorización por propietario (AT-23).
 * Crea datos con prefijo "test-" y los elimina al terminar.
 */
import { prisma } from "@inv/db";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { isCoupleEmail, linkCoupleToUser } from "../couples/couples";
import { getOwnedInvitation, getPanelSummary, listCoupleInvitations } from "./panel";

const TPL = "test-int-tpl";
const A = { email: "test-int-a@example.test", slug: "test-int-a" };
const B = { email: "test-int-b@example.test", slug: "test-int-b" };
let coupleA = "";
let coupleB = "";

async function cleanup() {
  await prisma.invitation.deleteMany({ where: { slug: { startsWith: "test-int-" } } });
  await prisma.couple.deleteMany({ where: { email: { startsWith: "test-int-" } } });
  await prisma.user.deleteMany({ where: { email: { startsWith: "test-int-" } } });
  await prisma.template.deleteMany({ where: { id: TPL } });
}

beforeAll(async () => {
  await cleanup();
  await prisma.template.create({ data: { id: TPL, name: "T", categories: [], colors: [], sortOrder: 0, isDevData: true } });
  for (const [c, setId] of [
    [A, (id: string) => (coupleA = id)],
    [B, (id: string) => (coupleB = id)],
  ] as const) {
    const couple = await prisma.couple.create({ data: { email: c.email } });
    setId(couple.id);
    await prisma.invitation.create({
      data: {
        slug: c.slug,
        editKeyHash: "0".repeat(64),
        templateId: TPL, paletteId: "p",
        market: "EUROPE",
        coupleId: couple.id,
        doc: { couple: { names: ["Lucía", "Tomás"] } },
        eventDate: new Date("2027-09-18T00:00:00Z"),
      },
    });
  }
});

afterAll(async () => {
  await cleanup();
  await prisma.$disconnect();
});

describe("parejas y usuarios", () => {
  it("reconoce emails de parejas sin distinguir mayúsculas", async () => {
    expect(await isCoupleEmail(prisma, " TEST-INT-A@example.test ")).toBe(true);
    expect(await isCoupleEmail(prisma, "nadie@example.test")).toBe(false);
  });

  it("vincula la pareja al usuario una sola vez y nunca la reasigna", async () => {
    const u1 = await prisma.user.create({ data: { email: A.email } });
    const u2 = await prisma.user.create({ data: { email: "test-int-otro@example.test" } });
    expect(await linkCoupleToUser(prisma, u1.id, A.email)).toBe(true);
    expect(await linkCoupleToUser(prisma, u1.id, A.email)).toBe(false); // idempotente
    expect(await linkCoupleToUser(prisma, u2.id, A.email)).toBe(false); // no reasigna
    const couple = await prisma.couple.findUniqueOrThrow({ where: { email: A.email } });
    expect(couple.userId).toBe(u1.id);
  });
});

describe("autorización por propietario (AT-23)", () => {
  it("la pareja accede a su invitación", async () => {
    const inv = await getOwnedInvitation(prisma, coupleA, A.slug);
    expect(inv.slug).toBe(A.slug);
  });

  it("otra pareja recibe FORBIDDEN (403)", async () => {
    await expect(getOwnedInvitation(prisma, coupleB, A.slug)).rejects.toMatchObject({ code: "FORBIDDEN", status: 403 });
  });

  it("slug inexistente ⇒ NOT_FOUND (404)", async () => {
    await expect(getOwnedInvitation(prisma, coupleA, "test-int-no-existe")).rejects.toMatchObject({ code: "NOT_FOUND" });
  });

  it("invitación eliminada ⇒ NOT_FOUND", async () => {
    await prisma.invitation.update({ where: { slug: B.slug }, data: { status: "DELETED" } });
    await expect(getOwnedInvitation(prisma, coupleB, B.slug)).rejects.toMatchObject({ code: "NOT_FOUND" });
    expect(await listCoupleInvitations(prisma, coupleB)).toEqual([]);
  });

  it("el listado solo contiene invitaciones propias", async () => {
    const list = await listCoupleInvitations(prisma, coupleA);
    expect(list.map((i) => i.slug)).toEqual([A.slug]);
  });

  it("resumen con RSVP reales: 7 sí y 3 no ⇒ 7 confirmados", async () => {
    const inv = await getOwnedInvitation(prisma, coupleA, A.slug);
    await prisma.rsvp.createMany({
      data: Array.from({ length: 10 }, (_, i) => ({
        invitationId: inv.id,
        name: `Invitado ${i}`,
        nameNormalized: `invitado ${i}`,
        email: `test-int-g${i}@example.test`,
        attending: i < 7,
      })),
    });
    const summary = await getPanelSummary(prisma, inv, new Date("2026-10-19T12:00:00Z"));
    expect(summary.confirmed).toEqual({ people: 7, adults: 7, children: 0, notAttending: 3 });
    expect(summary.daysLeft).toBe(334);
    expect(summary.status).toBe("DRAFT");
  });
});
