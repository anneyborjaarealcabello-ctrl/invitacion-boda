/**
 * Integración con PostgreSQL del servicio de borradores (endpoints #5–#7, RF-02, AT-03, AT-11)
 * y de la verificación de titularidad del email (INC-9).
 * Usa emails `test-inv-*@example.test` y los elimina al terminar.
 */
import { randomUUID } from "node:crypto";
import { prisma } from "@inv/db";
import { createInvitationDoc } from "@inv/template-engine";
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { isCoupleEmail } from "../couples/couples";
import type { Mailer } from "../mail/mailer";
import { listCoupleInvitations } from "../panel/panel";
import { VERIFICATION_TTL_MS, confirmEmailVerification } from "./email-verification";
import {
  consentTextVersion,
  createDraftInvitation,
  createInvitationSchema,
  getDraftForEdit,
  updateDraft,
  updateInvitationSchema,
  type RequestContext,
} from "./invitations";

const NOW = new Date("2026-10-19T12:00:00Z");
const LATER = new Date(NOW.getTime() + 60_000);
const EMAIL = "test-inv-pareja@example.test";
const send = vi.fn<Mailer["send"]>(async () => ({ id: "x" }));
const ctx = (over: Partial<RequestContext> = {}): RequestContext => ({
  now: NOW,
  appUrl: "http://localhost:3000",
  ip: "127.0.0.1",
  country: "ES",
  hashSecret: "secret",
  mailer: { send },
  privacyPolicyVersion: null,
  ...over,
});
const doc = () => createInvitationDoc({ names: ["Zoé", "Íñigo"], date: "2027-09-18", time: "18:00" });
const input = (over: Record<string, unknown> = {}) =>
  createInvitationSchema.parse({
    templateId: "dev-salvia",
    paletteId: "terracota",
    doc: doc(),
    contact: { email: EMAIL },
    consents: { privacy: true },
    ...over,
  });

/** Entrada del PUT con los valores por defecto del esquema (saveKind, overwrite). */
const upd = (over: Record<string, unknown>) =>
  updateInvitationSchema.parse({ templateId: "dev-salvia", paletteId: "terracota", doc: doc(), version: 1, ...over });

/** El token de verificación solo existe en el correo enviado: se extrae de ahí (prueba del canal). */
function lastMailTo(to: string) {
  const call = [...send.mock.calls].reverse().find(([m]) => m.to === to);
  if (!call) throw new Error(`sin correo para ${to}`);
  return call[0];
}
function tokenFromMail(to: string): string {
  const token = lastMailTo(to).text.match(/\/verificar#t=([A-Za-z0-9_-]{43})/)?.[1];
  if (!token) throw new Error("sin token en el correo");
  return token;
}

async function cleanup() {
  const couples = await prisma.couple.findMany({ where: { email: { startsWith: "test-inv-" } }, select: { id: true } });
  const ids = couples.map((c) => c.id);
  await prisma.invitation.deleteMany({
    where: { OR: [{ coupleId: { in: ids } }, { emailVerifications: { some: { email: { startsWith: "test-inv-" } } } }] },
  });
  await prisma.consentRecord.deleteMany({ where: { coupleId: { in: ids } } });
  await prisma.emailLog.deleteMany({ where: { to: { startsWith: "test-inv-" } } });
  await prisma.couple.deleteMany({ where: { id: { in: ids } } });
}

beforeAll(cleanup);
beforeEach(() => send.mockClear());
afterAll(async () => {
  await cleanup();
  await prisma.$disconnect();
});

describe("POST /api/v1/invitations · createDraftInvitation", () => {
  let created: Awaited<ReturnType<typeof createDraftInvitation>>;

  it("crea el borrador SIN pareja, con verificación pendiente, y envía ambos enlaces", async () => {
    created = await createDraftInvitation(prisma, input({ contact: { email: "  TEST-INV-PAREJA@example.test " } }), ctx());
    expect(created.slug).toBe("zoe-y-inigo");
    expect(created.status).toBe("DRAFT");
    expect(created.version).toBe(1);
    expect(created.emailSent).toBe(true);
    expect(created.editUrl).toBe(`http://localhost:3000/editar/zoe-y-inigo#k=${created.editKey}`);
    expect(JSON.stringify(created)).not.toMatch(/verificar|#t=/); // el creador no recibe el token

    const inv = await prisma.invitation.findUniqueOrThrow({
      where: { slug: created.slug },
      include: { versions: true, emailVerifications: true },
    });
    // INC-9: ni pareja, ni vínculo, ni consentimiento hasta verificar
    expect(inv.coupleId).toBeNull();
    expect(await prisma.couple.count({ where: { email: EMAIL } })).toBe(0);
    expect(await isCoupleEmail(prisma, EMAIL)).toBe(false);
    expect(inv.editKeyHash).not.toContain(created.editKey);
    expect([inv.templateId, inv.paletteId, inv.market]).toEqual(["dev-salvia", "terracota", "EUROPE"]);
    expect(inv.versions).toHaveLength(1);

    const [v] = inv.emailVerifications;
    expect(inv.emailVerifications).toHaveLength(1);
    expect(v?.email).toBe(EMAIL);
    expect(v?.usedAt).toBeNull();
    expect(v?.expiresAt.getTime()).toBe(NOW.getTime() + VERIFICATION_TTL_MS);
    expect(v?.consentTextVersion).toBe("draft-email-consent-v1|policy:none");
    expect(v?.ipHash).not.toContain("127.0.0.1");

    const mail = lastMailTo(EMAIL);
    expect(mail.template).toBe("draft_saved");
    expect(mail.text).toContain(created.editUrl);
    const token = tokenFromMail(EMAIL);
    expect(v?.tokenHash).toMatch(/^[0-9a-f]{64}$/);
    expect(v?.tokenHash).not.toContain(token); // solo el hash
    expect(await prisma.auditLog.findFirst({ where: { target: `invitation:${inv.id}` } })).toMatchObject({ actor: "anonymous" });
  });

  it("INC-9 · el titular verifica: se crea su pareja, el borrador aparece en su panel y se registra el consentimiento", async () => {
    const created2 = await createDraftInvitation(prisma, input(), ctx());
    const token = tokenFromMail(EMAIL);
    const r = await confirmEmailVerification(prisma, token, LATER);
    expect(r.slug).toBe(created2.slug);

    const couple = await prisma.couple.findUniqueOrThrow({ where: { email: EMAIL } });
    expect(await isCoupleEmail(prisma, EMAIL)).toBe(true);
    expect((await listCoupleInvitations(prisma, couple.id)).map((i) => i.slug)).toEqual([created2.slug]);
    const consents = await prisma.consentRecord.findMany({ where: { coupleId: couple.id } });
    expect(consents.map((c) => [c.kind, c.textVersion, c.createdAt.toISOString()])).toEqual([
      ["privacy", "draft-email-consent-v1|policy:none", NOW.toISOString()], // fecha en que se dio
    ]);
    expect(consentTextVersion("2027-01")).toBe("draft-email-consent-v1|policy:2027-01");
    expect(await prisma.auditLog.count({ where: { action: "invitation.email_verified", actor: `couple:${couple.id}` } })).toBe(1);

    // INC-9 · un token ya utilizado no puede reutilizarse
    await expect(confirmEmailVerification(prisma, token, LATER)).rejects.toMatchObject({ code: "NOT_FOUND" });
    expect(await prisma.consentRecord.count({ where: { coupleId: couple.id } })).toBe(1);
  });

  it("INC-9 · un tercero que usa el email de una pareja existente no inserta nada en su panel", async () => {
    const victim = await prisma.couple.findUniqueOrThrow({ where: { email: EMAIL } });
    const before = (await listCoupleInvitations(prisma, victim.id)).map((i) => i.slug);
    const consentsBefore = await prisma.consentRecord.count({ where: { coupleId: victim.id } });

    // El atacante obtiene el editKey de SU borrador, pero nunca el token (va al buzón de la víctima)
    const attack = await createDraftInvitation(prisma, input({ doc: createInvitationDoc({ names: ["Mal", "Icioso"] }) }), ctx());
    expect(attack.editKey).toBeTruthy();
    const inv = await prisma.invitation.findUniqueOrThrow({ where: { slug: attack.slug } });
    expect(inv.coupleId).toBeNull();
    expect((await listCoupleInvitations(prisma, victim.id)).map((i) => i.slug)).toEqual(before);
    expect(await prisma.consentRecord.count({ where: { coupleId: victim.id } })).toBe(consentsBefore);
    // Adivinar tokens no sirve
    for (const guess of ["x", "A".repeat(43), attack.editKey]) {
      await expect(confirmEmailVerification(prisma, guess, LATER)).rejects.toMatchObject({ code: "NOT_FOUND" });
    }
    expect((await prisma.invitation.findUniqueOrThrow({ where: { slug: attack.slug } })).coupleId).toBeNull();
  });

  it("INC-9 · un enlace caducado no vincula el borrador", async () => {
    const email = "test-inv-caducado@example.test";
    const c = await createDraftInvitation(prisma, input({ contact: { email } }), ctx());
    const token = tokenFromMail(email);
    const justAfterExpiry = new Date(NOW.getTime() + VERIFICATION_TTL_MS + 1);
    await expect(confirmEmailVerification(prisma, token, justAfterExpiry)).rejects.toMatchObject({ code: "NOT_FOUND" });
    expect((await prisma.invitation.findUniqueOrThrow({ where: { slug: c.slug } })).coupleId).toBeNull();
    expect(await prisma.couple.count({ where: { email } })).toBe(0);
    // Justo antes de caducar sí funciona
    const ok = await confirmEmailVerification(prisma, token, new Date(NOW.getTime() + VERIFICATION_TTL_MS - 1));
    expect(ok.slug).toBe(c.slug);
  });

  it("INC-9 · dos confirmaciones simultáneas del mismo token: solo una tiene efecto", async () => {
    const email = "test-inv-carrera@example.test";
    await createDraftInvitation(prisma, input({ contact: { email } }), ctx());
    const token = tokenFromMail(email);
    const results = await Promise.allSettled([
      confirmEmailVerification(prisma, token, LATER),
      confirmEmailVerification(prisma, token, LATER),
    ]);
    expect(results.filter((r) => r.status === "fulfilled")).toHaveLength(1);
    const couple = await prisma.couple.findUniqueOrThrow({ where: { email } });
    expect(await prisma.consentRecord.count({ where: { coupleId: couple.id } })).toBe(1);
  });

  it("INC-9 · borrador eliminado: el token no vincula nada", async () => {
    const email = "test-inv-eliminado@example.test";
    const c = await createDraftInvitation(prisma, input({ contact: { email } }), ctx());
    const token = tokenFromMail(email);
    await prisma.invitation.update({ where: { slug: c.slug }, data: { status: "DELETED" } });
    await expect(confirmEmailVerification(prisma, token, LATER)).rejects.toMatchObject({ code: "NOT_FOUND" });
    expect(await prisma.couple.count({ where: { email } })).toBe(0);
  });

  it("el correo de verificación respeta el idioma del borrador", async () => {
    const email = "test-inv-en@example.test";
    await createDraftInvitation(
      prisma,
      input({ contact: { email }, doc: createInvitationDoc({ names: ["Lucy", "Tom"], lang: "en" }) }),
      ctx(),
    );
    const mail = lastMailTo(email);
    expect(mail.subject).toBe("Confirm your email to save your draft");
    expect(mail.text).toMatch(/http:\/\/localhost:3000\/en\/verificar#t=/);
    expect(mail.text).toMatch(/http:\/\/localhost:3000\/en\/editar\/lucy-and-tom(-[a-z0-9]+)?#k=[A-Za-z0-9_-]{22}/);
  });

  it("mismos nombres ⇒ slug único con sufijo; mercado según país", async () => {
    const second = await createDraftInvitation(prisma, input(), ctx({ country: "MX" }));
    expect(second.slug).toMatch(/^zoe-y-inigo-\d+$/);
    expect((await prisma.invitation.findUniqueOrThrow({ where: { slug: second.slug } })).market).toBe("LATAM");
  });

  it("reenvío con el mismo clientRef ⇒ DUPLICATE (409) sin crear otro borrador", async () => {
    const clientRef = randomUUID();
    const email = "test-inv-dup@example.test";
    await createDraftInvitation(prisma, input({ clientRef, contact: { email } }), ctx());
    await expect(createDraftInvitation(prisma, input({ clientRef, contact: { email } }), ctx())).rejects.toMatchObject({
      code: "DUPLICATE",
      status: 409,
    });
    expect(await prisma.invitation.count({ where: { clientRef } })).toBe(1);
  });

  it("AT-03: fecha 0027 ⇒ VALIDATION en doc.event.date y nada se guarda", async () => {
    const bad = { ...doc(), event: { ...doc().event, date: "0027-06-26" } };
    const email = "test-inv-fecha@example.test";
    await expect(createDraftInvitation(prisma, input({ doc: bad, contact: { email } }), ctx())).rejects.toMatchObject({
      code: "VALIDATION",
      fields: { "doc.event.date": "date_too_early" },
    });
    expect(await prisma.emailVerification.count({ where: { email } })).toBe(0);
    expect(send).not.toHaveBeenCalled();
  });

  it("estilo fuera del catálogo ⇒ VALIDATION templateId", async () => {
    await expect(createDraftInvitation(prisma, input({ paletteId: "rosa" }), ctx())).rejects.toMatchObject({
      code: "VALIDATION",
      fields: { templateId: "invalid_style" },
    });
  });

  it("el esquema exige consentimiento de privacidad y email válido, e ignora el marketing", () => {
    expect(createInvitationSchema.safeParse({ ...input(), consents: { privacy: false } }).success).toBe(false);
    expect(createInvitationSchema.safeParse({ ...input(), contact: { email: "prueba-invalida" } }).success).toBe(false);
    const parsed = createInvitationSchema.parse({ ...input(), contact: { email: EMAIL, marketingOptIn: true } });
    expect(parsed.contact).toEqual({ email: EMAIL });
  });

  it("si el correo falla, el borrador se guarda igualmente y se informa", async () => {
    const failing: Mailer = { send: async () => Promise.reject(new Error("smtp down")) };
    const r = await createDraftInvitation(prisma, input({ contact: { email: "test-inv-mailfail@example.test" } }), ctx({ mailer: failing }));
    expect(r.emailSent).toBe(false);
    expect(await prisma.emailLog.findFirst({ where: { to: "test-inv-mailfail@example.test" } })).toMatchObject({ status: "failed" });
  });

  describe("GET/PUT con editKey (#6, #7)", () => {
    it("lee el borrador solo con la clave correcta", async () => {
      const d = await getDraftForEdit(prisma, created.slug, created.editKey, NOW);
      expect(d).toMatchObject({ slug: created.slug, templateId: "dev-salvia", paletteId: "terracota", version: 1, unlimitedEdits: true });
      expect(d.doc.couple.names).toEqual(["Zoé", "Íñigo"]);
      const wrongKey = "A".repeat(22);
      await expect(getDraftForEdit(prisma, created.slug, wrongKey, NOW)).rejects.toMatchObject({ code: "NOT_FOUND" });
      await expect(getDraftForEdit(prisma, "test-inv-no-existe", created.editKey, NOW)).rejects.toMatchObject({ code: "NOT_FOUND" });
    });

    it("actualiza con versión correcta, cambia estilo sin perder contenido y guarda historial", async () => {
      const changed = { ...doc(), greeting: { ...doc().greeting, text: "Los esperamos con alegría" } };
      const r = await updateDraft(prisma, created.slug, created.editKey, upd({ templateId: "dev-noche", paletteId: "azul", doc: changed, version: 1 }), LATER);
      expect(r.version).toBe(2);
      const d = await getDraftForEdit(prisma, created.slug, created.editKey, NOW);
      expect(d.templateId).toBe("dev-noche");
      expect(d.doc.greeting.text).toBe("Los esperamos con alegría");
      expect(await prisma.invitationVersion.count({ where: { invitation: { slug: created.slug } } })).toBe(2);
    });

    it("versión desactualizada ⇒ CONFLICT_VERSION (409) sin cambios", async () => {
      await expect(
        updateDraft(prisma, created.slug, created.editKey, upd({ templateId: "dev-aurora", paletteId: "rosa", doc: doc(), version: 1 }), NOW),
      ).rejects.toMatchObject({ code: "CONFLICT_VERSION", status: 409 });
      expect((await getDraftForEdit(prisma, created.slug, created.editKey, NOW)).templateId).toBe("dev-noche");
    });

    it("documento inválido en PUT ⇒ VALIDATION", async () => {
      const bad = { ...doc(), event: { ...doc().event, date: "2027-02-30" } };
      await expect(
        updateDraft(prisma, created.slug, created.editKey, upd({ templateId: "dev-noche", paletteId: "azul", doc: bad, version: 2 }), NOW),
      ).rejects.toMatchObject({ code: "VALIDATION", fields: { "doc.event.date": "date_nonexistent" } });
    });

    it("invitación suspendida no se edita", async () => {
      await prisma.invitation.update({ where: { slug: created.slug }, data: { status: "SUSPENDED" } });
      await expect(
        updateDraft(prisma, created.slug, created.editKey, upd({ templateId: "dev-noche", paletteId: "azul", doc: doc(), version: 2 }), NOW),
      ).rejects.toMatchObject({ code: "FORBIDDEN" });
    });
  });

  describe("autoguardado: puntos de control de versión (§8.4)", () => {
    const at = (ms: number) => new Date(NOW.getTime() + ms);
    const versions = (slug: string) =>
      prisma.invitationVersion.findMany({ where: { invitation: { slug } }, orderBy: { version: "asc" }, select: { version: true } });

    it("100 autoguardados seguidos no crean 100 versiones; sí uno cada 10 min y en cada Guardar", async () => {
      const c = await createDraftInvitation(prisma, input({ contact: { email: "test-inv-auto@example.test" } }), ctx());
      let version = c.version;
      for (let i = 1; i <= 100; i++) {
        const greeting = { title: "", text: `Cambio ${i}` };
        const r = await updateDraft(prisma, c.slug, c.editKey, upd({ doc: { ...doc(), greeting }, version, saveKind: "auto" }), at(i * 1000));
        version = r.version;
      }
      expect(version).toBe(101); // el bloqueo optimista sube en cada guardado
      expect((await versions(c.slug)).map((v) => v.version)).toEqual([1]); // ningún punto de control en < 10 min

      const later = await updateDraft(prisma, c.slug, c.editKey, upd({ doc: doc(), version, saveKind: "auto" }), at(11 * 60_000));
      expect(later.checkpoint).toBe(true);
      const manual = await updateDraft(prisma, c.slug, c.editKey, upd({ doc: doc(), version: later.version }), at(12 * 60_000));
      expect(manual.checkpoint).toBe(true);
      const tooSoon = await updateDraft(prisma, c.slug, c.editKey, upd({ doc: doc(), version: manual.version }), at(12 * 60_000 + 5000));
      expect(tooSoon.checkpoint).toBe(false);
      expect((await versions(c.slug)).map((v) => v.version)).toEqual([1, 102, 103]);
    });

    it("sobrescribir tras un conflicto conserva antes la versión que se pierde", async () => {
      const c = await createDraftInvitation(prisma, input({ contact: { email: "test-inv-over@example.test" } }), ctx());
      const other = { ...doc(), greeting: { title: "", text: "Del otro dispositivo" } };
      const a = await updateDraft(prisma, c.slug, c.editKey, upd({ doc: other, version: 1, saveKind: "auto" }), at(1000));
      expect(a.checkpoint).toBe(false);
      const mine = { ...doc(), greeting: { title: "", text: "Mío" } };
      await expect(updateDraft(prisma, c.slug, c.editKey, upd({ doc: mine, version: 1, saveKind: "auto" }), at(2000))).rejects.toMatchObject({
        code: "CONFLICT_VERSION",
      });
      const r = await updateDraft(prisma, c.slug, c.editKey, upd({ doc: mine, version: a.version, overwrite: true }), at(3000));
      const rows = await prisma.invitationVersion.findMany({ where: { invitation: { slug: c.slug } }, orderBy: { version: "asc" } });
      expect(rows.map((v) => [v.version, (v.doc as { greeting: { text: string } }).greeting.text])).toEqual([
        [1, ""],
        [2, "Del otro dispositivo"],
        [r.version, "Mío"],
      ]);
    });

    it("con ediciones limitadas, el autoguardado no descuenta ediciones (C-1)", async () => {
      const c = await createDraftInvitation(prisma, input({ contact: { email: "test-inv-limit@example.test" } }), ctx());
      await prisma.invitation.update({ where: { slug: c.slug }, data: { unlimitedEdits: false, editsRemaining: 1 } });
      const a = await updateDraft(prisma, c.slug, c.editKey, upd({ doc: doc(), version: 1, saveKind: "auto" }), at(1000));
      expect((await prisma.invitation.findUniqueOrThrow({ where: { slug: c.slug } })).editsRemaining).toBe(1);
      const m = await updateDraft(prisma, c.slug, c.editKey, upd({ doc: doc(), version: a.version }), at(2000));
      expect((await prisma.invitation.findUniqueOrThrow({ where: { slug: c.slug } })).editsRemaining).toBe(0);
      await expect(updateDraft(prisma, c.slug, c.editKey, upd({ doc: doc(), version: m.version }), at(3000))).rejects.toMatchObject({
        code: "FORBIDDEN",
      });
    });
  });
});

describe("compatibilidad: borrador guardado con la forma de la Fase 4 (F5 · §3.5)", () => {
  it("se lee en la forma actual, se edita y se guarda sin perder la música ni el encuadre", async () => {
    const created = await createDraftInvitation(prisma, input({ contact: { email: "test-inv-legacy@example.test" } }), ctx());
    // Se escribe en la BD exactamente lo que guardaba la Fase 4 (sin pasar por el esquema actual)
    const base = doc();
    const legacy = {
      ...base,
      music: { source: "youtube", youtubeUrl: "https://www.youtube.com/watch?v=dQw4w9WgXcQ", autoplay: true },
      sections: base.sections.filter((s) => s.id !== "dresscode"),
    };
    await prisma.invitation.update({ where: { slug: created.slug }, data: { doc: legacy } });

    const d = await getDraftForEdit(prisma, created.slug, created.editKey, NOW);
    expect(d.doc.music).toEqual({ source: "youtube", url: "https://www.youtube.com/watch?v=dQw4w9WgXcQ", playOnOpen: true });
    expect(d.doc.couple.names).toEqual(["Zoé", "Íñigo"]);
    // Lo guardado no se toca hasta que la pareja guarde
    const raw = (await prisma.invitation.findUniqueOrThrow({ where: { slug: created.slug } })).doc as { music: { youtubeUrl?: string } };
    expect(raw.music.youtubeUrl).toBe("https://www.youtube.com/watch?v=dQw4w9WgXcQ");

    const edited = { ...d.doc, greeting: { ...d.doc.greeting, text: "Editado tras la Fase 5" } };
    await updateDraft(prisma, created.slug, created.editKey, upd({ doc: edited, version: d.version }), LATER);
    const after = await getDraftForEdit(prisma, created.slug, created.editKey, NOW);
    expect(after.doc.music).toEqual(d.doc.music);
    expect(after.doc.greeting.text).toBe("Editado tras la Fase 5");
  });
});
