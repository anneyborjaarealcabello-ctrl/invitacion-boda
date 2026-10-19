/**
 * Integración: autorización de edición por clave, cookie o sesión del panel (§9.4, §9.1, AT-23).
 * Datos con prefijo "test-edit-", eliminados al terminar.
 */
import { prisma } from "@inv/db";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { generateEditKey, hashEditKey } from "../auth/edit-key";
import { resolveEditAccess, type EditAccessInput } from "./edit-access";
import { issueEditSession, signEditSession } from "./edit-session";

const TPL = "test-edit-tpl";
const SECRET = "test-secret-de-al-menos-32-caracteres!!";
const NOW = Date.UTC(2026, 9, 19, 12);
const key = generateEditKey();
let invId = "";
let ownerCouple = "";
let otherCouple = "";

async function cleanup() {
  await prisma.invitation.deleteMany({ where: { slug: { startsWith: "test-edit-" } } });
  await prisma.couple.deleteMany({ where: { email: { startsWith: "test-edit-" } } });
  await prisma.template.deleteMany({ where: { id: TPL } });
}

beforeAll(async () => {
  await cleanup();
  await prisma.template.create({ data: { id: TPL, name: "T", categories: [], colors: [], sortOrder: 0, isDevData: true } });
  ownerCouple = (await prisma.couple.create({ data: { email: "test-edit-owner@example.test" } })).id;
  otherCouple = (await prisma.couple.create({ data: { email: "test-edit-other@example.test" } })).id;
  const inv = await prisma.invitation.create({
    data: { slug: "test-edit-a", editKeyHash: hashEditKey(key), templateId: TPL, paletteId: "p", market: "EUROPE", coupleId: ownerCouple, doc: {} },
  });
  invId = inv.id;
});

afterAll(async () => {
  await cleanup();
  await prisma.$disconnect();
});

const access = (over: Partial<EditAccessInput>) =>
  resolveEditAccess(prisma, { slug: "test-edit-a", editKey: null, cookie: null, secret: SECRET, now: NOW, coupleId: async () => null, ...over });
const cookieFor = (id: string, hash: string, at = NOW) => signEditSession(issueEditSession(id, hash, at), SECRET);

describe("resolveEditAccess", () => {
  it("con la clave correcta → acceso por clave", async () => {
    expect(await access({ editKey: key })).toMatchObject({ via: "key", invitation: { id: invId } });
  });

  it("clave incorrecta → NOT_FOUND, sin caer a otras vías", async () => {
    await expect(access({ editKey: "A".repeat(22), coupleId: async () => ownerCouple })).rejects.toMatchObject({ code: "NOT_FOUND" });
  });

  it("cookie válida de esta invitación → acceso por cookie", async () => {
    const a = await access({ cookie: cookieFor(invId, hashEditKey(key)) });
    expect(a.via).toBe("cookie");
    expect(a.session?.inv).toBe(invId);
  });

  it("cookie de otra invitación, caducada, manipulada o con otra clave → sin acceso", async () => {
    for (const cookie of [
      cookieFor("otra", hashEditKey(key)),
      cookieFor(invId, hashEditKey(generateEditKey())),
      cookieFor(invId, hashEditKey(key), NOW - 13 * 3600_000),
      `${cookieFor(invId, hashEditKey(key))}x`,
    ]) {
      await expect(access({ cookie })).rejects.toMatchObject({ code: "UNAUTHORIZED" });
    }
  });

  it("sin credenciales → UNAUTHORIZED, exista o no el slug", async () => {
    await expect(access({})).rejects.toMatchObject({ code: "UNAUTHORIZED" });
    await expect(access({ slug: "test-edit-no-existe" })).rejects.toMatchObject({ code: "UNAUTHORIZED" });
  });

  it("sesión del panel: la propietaria accede; otra pareja → FORBIDDEN (AT-23)", async () => {
    expect((await access({ coupleId: async () => ownerCouple })).via).toBe("session");
    await expect(access({ coupleId: async () => otherCouple })).rejects.toMatchObject({ code: "FORBIDDEN", status: 403 });
  });

  it("invitación eliminada → la cookie deja de valer y la sesión recibe NOT_FOUND", async () => {
    const cookie = cookieFor(invId, hashEditKey(key));
    await prisma.invitation.update({ where: { id: invId }, data: { status: "DELETED" } });
    try {
      await expect(access({ cookie })).rejects.toMatchObject({ code: "UNAUTHORIZED" });
      await expect(access({ coupleId: async () => ownerCouple })).rejects.toMatchObject({ code: "NOT_FOUND" });
      await expect(access({ editKey: key })).rejects.toMatchObject({ code: "NOT_FOUND" });
    } finally {
      await prisma.invitation.update({ where: { id: invId }, data: { status: "DRAFT" } });
    }
  });

  it("cambiar la clave de edición revoca las cookies emitidas", async () => {
    const cookie = cookieFor(invId, hashEditKey(key));
    await prisma.invitation.update({ where: { id: invId }, data: { editKeyHash: hashEditKey(generateEditKey()) } });
    await expect(access({ cookie })).rejects.toMatchObject({ code: "UNAUTHORIZED" });
    await prisma.invitation.update({ where: { id: invId }, data: { editKeyHash: hashEditKey(key) } });
    expect((await access({ cookie })).via).toBe("cookie");
  });
});
