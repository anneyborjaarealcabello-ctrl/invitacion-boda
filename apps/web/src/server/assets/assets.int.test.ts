/**
 * Integración: fotos de la invitación (DISENO_TECNICO_FASE4 §10). Datos "test-asset-*".
 */
import { mkdtemp, readdir, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { prisma } from "@inv/db";
import { createInvitationDoc, entitlementsFor } from "@inv/template-engine";
import sharp from "sharp";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { generateEditKey, hashEditKey } from "../auth/edit-key";
import { saveDraft, updateInvitationSchema } from "../invitations/invitations";
import { createLocalStorage } from "../storage/storage";
import { MAX_ASSETS_PER_INVITATION, ORPHAN_GRACE_MS, assertPhotosOwned, collectOrphanAssets, uploadImage } from "./assets";

const NOW = new Date("2026-10-19T12:00:00Z");
let dir = "";
let storage: ReturnType<typeof createLocalStorage>;
let invId = "";
let otherId = "";

const jpeg = () => sharp({ create: { width: 64, height: 48, channels: 3, background: "#336699" } }).jpeg().withExif({ IFD3: { GPSLatitudeRef: "N", GPSLatitude: "1/1 2/1 3/1" } }).toBuffer();

async function cleanup() {
  await prisma.invitation.deleteMany({ where: { slug: { startsWith: "test-asset-" } } });
}

beforeAll(async () => {
  await cleanup();
  dir = await mkdtemp(join(tmpdir(), "inv-assets-"));
  storage = createLocalStorage(dir);
  const mk = (slug: string) =>
    prisma.invitation.create({
      data: { slug, editKeyHash: hashEditKey(generateEditKey()), templateId: "dev-aurora", paletteId: "rosa", market: "EUROPE", doc: createInvitationDoc({ names: ["A", "B"] }) },
    });
  invId = (await mk("test-asset-a")).id;
  otherId = (await mk("test-asset-b")).id;
});

afterAll(async () => {
  await cleanup();
  await rm(dir, { recursive: true, force: true });
  await prisma.$disconnect();
});

describe("subida de fotos", () => {
  it("crea el archivo WebP y su Asset", async () => {
    const r = await uploadImage(prisma, { id: invId, status: "DRAFT" }, await jpeg(), storage);
    expect(r.url).toMatch(/^\/uploads\/[A-Za-z0-9_-]{22}\.webp$/);
    const asset = await prisma.asset.findUniqueOrThrow({ where: { id: r.id } });
    expect(asset).toMatchObject({ invitationId: invId, kind: "IMAGE", mime: "image/webp", width: 64, height: 48 });
    const file = await storage.read(asset.storageKey);
    expect((await sharp(file as Buffer).metadata()).exif).toBeUndefined();
  });

  it("tipo falso ⇒ UPLOAD_TYPE; invitación suspendida ⇒ FORBIDDEN", async () => {
    await expect(uploadImage(prisma, { id: invId, status: "DRAFT" }, Buffer.from("MZ\x90\x00"), storage)).rejects.toMatchObject({ code: "UPLOAD_TYPE", status: 415 });
    await expect(uploadImage(prisma, { id: invId, status: "SUSPENDED" }, await jpeg(), storage)).rejects.toMatchObject({ code: "FORBIDDEN" });
  });

  it("cuota por invitación", async () => {
    const count = await prisma.asset.count({ where: { invitationId: otherId } });
    await prisma.asset.createMany({
      data: Array.from({ length: MAX_ASSETS_PER_INVITATION - count }, (_, i) => ({
        invitationId: otherId,
        kind: "IMAGE" as const,
        storageKey: `test-asset-quota-${i}-${Date.now()}`,
        url: `/uploads/x${i}`,
        mime: "image/webp",
        bytes: 1,
      })),
    });
    await expect(uploadImage(prisma, { id: otherId, status: "DRAFT" }, await jpeg(), storage)).rejects.toMatchObject({ code: "UNPROCESSABLE", fields: { file: "quota" } });
    await prisma.asset.deleteMany({ where: { invitationId: otherId } });
  });
});

describe("propiedad de las fotos al guardar (§10.2)", () => {
  it("solo se aceptan fotos de esta invitación con su url exacta", async () => {
    const mine = await uploadImage(prisma, { id: invId, status: "DRAFT" }, await jpeg(), storage);
    const theirs = await uploadImage(prisma, { id: otherId, status: "DRAFT" }, await jpeg(), storage);
    const doc = (photo: { id: string; url: string }) => ({ ...createInvitationDoc({ names: ["A", "B"] }), hero: { tagline: "", dateText: "", place: "", photo: { ...photo, focusX: 50, focusY: 50, alt: "" } } });
    await expect(assertPhotosOwned(prisma, invId, doc(mine))).resolves.toBeUndefined();
    for (const bad of [theirs, { id: mine.id, url: "https://tracker.example/pixel.gif" }, { id: "inventado", url: mine.url }]) {
      await expect(assertPhotosOwned(prisma, invId, doc(bad))).rejects.toMatchObject({ code: "VALIDATION", fields: { "doc.hero.photo": "photo_not_owned" } });
    }
    await expect(assertPhotosOwned(prisma, null, doc(mine))).rejects.toMatchObject({ code: "VALIDATION" });

    const inv = await prisma.invitation.findUniqueOrThrow({ where: { id: invId } });
    const input = updateInvitationSchema.parse({ templateId: "dev-aurora", paletteId: "rosa", doc: doc({ id: theirs.id, url: theirs.url }), version: inv.docVersion });
    await expect(saveDraft(prisma, inv, input, NOW)).rejects.toMatchObject({ code: "VALIDATION" });
  });
});

describe("galería y límite de fotos del plan (F5-1)", () => {
  it("guarda una galería propia con texto alternativo; por encima del límite beta ⇒ photo_limit", async () => {
    await prisma.asset.deleteMany({ where: { invitationId: invId } });
    const { maxPhotos } = entitlementsFor();
    const uploaded: Awaited<ReturnType<typeof uploadImage>>[] = [];
    for (let i = 0; i < maxPhotos + 1; i++) uploaded.push(await uploadImage(prisma, { id: invId, status: "DRAFT" }, await jpeg(), storage));
    const docWith = (n: number) => ({
      ...createInvitationDoc({ names: ["A", "B"] }),
      gallery: { title: "", photos: uploaded.slice(0, n).map((u, i) => ({ id: u.id, url: u.url, focusX: 50, focusY: 50, alt: `Foto ${i + 1}` })) },
    });
    const save = async (n: number) => {
      const inv = await prisma.invitation.findUniqueOrThrow({ where: { id: invId } });
      return saveDraft(prisma, inv, updateInvitationSchema.parse({ templateId: "dev-aurora", paletteId: "rosa", doc: docWith(n), version: inv.docVersion }), NOW);
    };
    await expect(save(maxPhotos)).resolves.toBeDefined();
    const saved = await prisma.invitation.findUniqueOrThrow({ where: { id: invId } });
    expect((saved.doc as { gallery: { photos: { alt: string }[] } }).gallery.photos[0]?.alt).toBe("Foto 1");
    await expect(save(maxPhotos + 1)).rejects.toMatchObject({ code: "VALIDATION", fields: { "doc.gallery.photos": "photo_limit" } });
  });

  it("una foto de la galería en uso no se borra en la limpieza", async () => {
    const inv = await prisma.invitation.findUniqueOrThrow({ where: { id: invId } });
    const inUse = (inv.doc as { gallery: { photos: { id: string }[] } }).gallery.photos.map((p) => p.id);
    await prisma.asset.updateMany({ where: { invitationId: invId }, data: { createdAt: new Date(NOW.getTime() - ORPHAN_GRACE_MS - 1000) } });
    await collectOrphanAssets(prisma, invId, inv.doc as Parameters<typeof collectOrphanAssets>[2], storage, NOW);
    const left = (await prisma.asset.findMany({ where: { invitationId: invId }, select: { id: true } })).map((a) => a.id);
    for (const id of inUse) expect(left).toContain(id);
    expect(left).toHaveLength(inUse.length); // la que sobraba (no usada) sí se limpia
  });
});

describe("limpieza de huérfanas", () => {
  it("borra solo las no referenciadas y con más de 24 h", async () => {
    await prisma.asset.deleteMany({ where: { invitationId: invId } });
    const used = await uploadImage(prisma, { id: invId, status: "DRAFT" }, await jpeg(), storage);
    const old = await uploadImage(prisma, { id: invId, status: "DRAFT" }, await jpeg(), storage);
    const recent = await uploadImage(prisma, { id: invId, status: "DRAFT" }, await jpeg(), storage);
    const past = new Date(NOW.getTime() - ORPHAN_GRACE_MS - 1000);
    await prisma.asset.updateMany({ where: { id: { in: [used.id, old.id] } }, data: { createdAt: past } });
    const doc = { ...createInvitationDoc({ names: ["A", "B"] }), hero: { tagline: "", dateText: "", place: "", photo: { id: used.id, url: used.url, focusX: 50, focusY: 50, alt: "" } } };
    const removed = await collectOrphanAssets(prisma, invId, doc, storage, NOW);
    expect(removed).toBe(1);
    const left = (await prisma.asset.findMany({ where: { invitationId: invId }, select: { id: true } })).map((a) => a.id).sort();
    expect(left).toEqual([used.id, recent.id].sort());
    expect((await readdir(dir)).length).toBeGreaterThanOrEqual(2);
    expect(await storage.read(`${old.url.split("/").pop()}`)).toBeNull();
  });
});
