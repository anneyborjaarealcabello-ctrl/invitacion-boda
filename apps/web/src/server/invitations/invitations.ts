/**
 * Servicio de borradores de invitación (RF-01, RF-02; endpoints #5, #6, #7; BL-2, BL-3).
 *
 * Acceso a un borrador: con su `editKey` (link privado de edición) — modelo "crear ahora, pagar
 * después" sin cuenta. El acceso autenticado del panel (enlace mágico) es complementario y se
 * resuelve por la pareja propietaria (`getOwnedInvitation`). Un borrador solo pasa a tener
 * pareja tras verificar el email (INC-9, email-verification.ts).
 */
import { createHash } from "node:crypto";
import { Prisma, type PrismaClient } from "@inv/db";
import { validateDocForSave, type InvitationDoc } from "@inv/template-engine";
import { isValidStyle } from "@inv/templates";
import { z } from "zod";
import { AppError, zodFieldErrors } from "@/lib/errors";
import { localePath } from "@/i18n/paths";
import en from "@/messages/en.json";
import es from "@/messages/es.json";
import { generateEditKey, hashEditKey, verifyEditKey } from "../auth/edit-key";
import { normalizeEmail } from "../couples/couples";
import type { Mailer } from "../mail/mailer";
import { assertSelectableTemplate } from "../templates/catalog";
import { createEmailVerification, verificationUrl } from "./email-verification";
import { marketFromCountry } from "./market";
import { baseSlug, uniqueSlug } from "./slug";

/**
 * Versión del texto de la casilla de consentimiento (wizard.save.privacy en messages/*.json).
 * Cambiarla siempre que cambie ese texto. Se registra junto a la versión de la política de
 * privacidad publicada (o "none" mientras no exista, F-165): ConsentRecord.textVersion.
 */
export const DRAFT_CONSENT_TEXT_VERSION = "draft-email-consent-v1";

export function consentTextVersion(policyVersion: string | null): string {
  return `${DRAFT_CONSENT_TEXT_VERSION}|policy:${policyVersion ?? "none"}`;
}

export const createInvitationSchema = z.object({
  templateId: z.string().min(1).max(64),
  paletteId: z.string().min(1).max(64),
  doc: z.unknown(),
  // Sin opt-in de marketing hasta que existan marca y política (D-3, F-165)
  contact: z.object({ email: z.string().trim().toLowerCase().max(254).email("email") }),
  // Para guardar el borrador solo se exige privacidad. El consentimiento de inicio inmediato
  // (pérdida del desistimiento) pertenece al pago (S-10, Fase 7).
  consents: z.object({ privacy: z.literal(true, { errorMap: () => ({ message: "required" }) }) }),
  clientRef: z.string().uuid().optional(),
});
export type CreateInvitationInput = z.infer<typeof createInvitationSchema>;

export const updateInvitationSchema = z.object({
  templateId: z.string().min(1).max(64),
  paletteId: z.string().min(1).max(64),
  doc: z.unknown(),
  version: z.number().int().positive(),
});
export type UpdateInvitationInput = z.infer<typeof updateInvitationSchema>;

export interface RequestContext {
  now: Date;
  appUrl: string;
  ip: string;
  country: string | null;
  hashSecret: string;
  mailer: Mailer;
  /** Versión de la política de privacidad publicada; null si aún no existe (desarrollo). */
  privacyPolicyVersion: string | null;
}

type Db = PrismaClient;

function hashIp(ip: string, secret: string): string {
  return createHash("sha256").update(`${secret}:${ip}`).digest("hex").slice(0, 32);
}

/** Documento + estilo válidos; errores con rutas "doc.*" traducibles. */
function validatePayload(input: { templateId: string; paletteId: string; doc?: unknown }, now: Date): InvitationDoc {
  const parsed = validateDocForSave(input.doc, now);
  if (!parsed.success) {
    const fields = Object.fromEntries(Object.entries(zodFieldErrors(parsed.error)).map(([k, v]) => [`doc.${k}`, v]));
    throw new AppError("VALIDATION", undefined, fields);
  }
  if (!isValidStyle(input.templateId, input.paletteId)) {
    throw new AppError("VALIDATION", undefined, { templateId: "invalid_style" });
  }
  return parsed.data;
}

function eventDateColumn(doc: InvitationDoc): Date | null {
  return doc.event.date ? new Date(`${doc.event.date}T00:00:00Z`) : null;
}

export function editUrl(appUrl: string, lang: string, slug: string, editKey: string): string {
  // La clave va en el fragmento (#): no se envía al servidor ni queda en logs ni en Referer
  return `${appUrl.replace(/\/$/, "")}${localePath(lang, "/crear")}?i=${encodeURIComponent(slug)}#k=${editKey}`;
}

const DRAFT_EMAIL = { es: es.emails.draftSaved, en: en.emails.draftSaved };

/** Correo con el enlace de verificación (INC-9) y el enlace privado de edición. */
export function buildDraftSavedEmail(lang: "es" | "en", urls: { verify: string; edit: string }) {
  const m = DRAFT_EMAIL[lang];
  return {
    subject: m.subject,
    text: [m.intro, "", m.verify, urls.verify, m.verifyExpires, "", m.edit, urls.edit, m.keep, "", m.notYou].join("\n"),
  };
}

function isUniqueViolation(err: unknown, field: string): boolean {
  return (
    err instanceof Prisma.PrismaClientKnownRequestError &&
    err.code === "P2002" &&
    JSON.stringify(err.meta?.target ?? "").includes(field)
  );
}

export async function createDraftInvitation(db: Db, input: CreateInvitationInput, ctx: RequestContext) {
  const doc = validatePayload(input, ctx.now);
  // Solo plantillas publicadas (no ocultas ni privadas) — F-020
  await assertSelectableTemplate(db, input.templateId);
  const email = normalizeEmail(input.contact.email);
  const editKey = generateEditKey();
  const ipHash = hashIp(ctx.ip, ctx.hashSecret);

  // Reintento ante colisión concurrente de slug (dos parejas con los mismos nombres a la vez)
  for (let attempt = 1; ; attempt++) {
    try {
      const { invitation: created, verifyToken } = await db.$transaction(async (tx) => {
        // INC-9: el borrador nace SIN pareja. No se crea ni se toca ninguna Couple hasta que
        // quien recibe el correo confirme la titularidad (email-verification.ts).
        const slug = await uniqueSlug(baseSlug(doc.couple.names, doc.lang), async (s) =>
          Boolean(await tx.invitation.findUnique({ where: { slug: s }, select: { id: true } })),
        );
        const invitation = await tx.invitation.create({
          data: {
            slug,
            editKeyHash: hashEditKey(editKey),
            coupleId: null,
            templateId: input.templateId,
            paletteId: input.paletteId,
            clientRef: input.clientRef ?? null,
            lang: doc.lang,
            market: marketFromCountry(ctx.country),
            doc,
            docVersion: 1,
            eventDate: eventDateColumn(doc),
            eventTimezone: doc.event.timezone,
            lastActivityAt: ctx.now,
          },
        });
        await tx.invitationVersion.create({
          data: { invitationId: invitation.id, version: 1, templateId: input.templateId, doc },
        });
        const verifyToken = await createEmailVerification(tx, {
          invitationId: invitation.id,
          email,
          now: ctx.now,
          consentTextVersion: consentTextVersion(ctx.privacyPolicyVersion),
          ipHash,
        });
        await tx.auditLog.create({
          data: { actor: "anonymous", action: "invitation.create_draft", target: `invitation:${invitation.id}`, meta: { ipHash } },
        });
        return { invitation, verifyToken };
      });

      const url = editUrl(ctx.appUrl, created.lang, created.slug, editKey);
      const verifyUrl = verificationUrl(ctx.appUrl, created.lang, verifyToken);
      let emailSent = false;
      try {
        await ctx.mailer.send({
          to: email,
          template: "draft_saved",
          ...buildDraftSavedEmail(created.lang, { verify: verifyUrl, edit: url }),
        });
        emailSent = true;
      } catch (err) {
        // El borrador ya está guardado: el fallo del correo no lo invalida; la clave se devuelve en la respuesta
        console.error(JSON.stringify({ level: "error", msg: "draft_email_failed", invitationId: created.id, error: String(err) }));
      }
      await db.emailLog.create({
        data: { to: email, template: "draft_saved", invitationId: created.id, status: emailSent ? "sent" : "failed" },
      });

      return {
        slug: created.slug,
        editKey,
        editUrl: url,
        status: created.status,
        version: created.docVersion,
        emailSent,
      };
    } catch (err) {
      if (input.clientRef && isUniqueViolation(err, "clientRef")) throw new AppError("DUPLICATE");
      if (isUniqueViolation(err, "slug") && attempt < 3) continue;
      // Plantilla del catálogo en código ausente en la BD (seed no aplicado): no es un 500 del cliente
      if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === "P2003") {
        throw new AppError("VALIDATION", undefined, { templateId: "invalid_style" });
      }
      throw err;
    }
  }
}

async function findForKey(db: Db, slug: string, editKey: string) {
  const inv = await db.invitation.findUnique({ where: { slug } });
  // Misma respuesta para "no existe" y "clave incorrecta": no se confirma la existencia del slug
  if (!inv || inv.status === "DELETED" || !verifyEditKey(editKey, inv.editKeyHash)) {
    throw new AppError("NOT_FOUND");
  }
  return inv;
}

export async function getDraftForEdit(db: Db, slug: string, editKey: string, now: Date) {
  const inv = await findForKey(db, slug, editKey);
  await db.invitation.update({ where: { id: inv.id }, data: { lastActivityAt: now } });
  return {
    slug: inv.slug,
    templateId: inv.templateId,
    paletteId: inv.paletteId,
    doc: inv.doc as InvitationDoc,
    status: inv.status,
    version: inv.docVersion,
    unlimitedEdits: inv.unlimitedEdits,
    editsRemaining: inv.editsRemaining,
  };
}

export async function updateDraft(db: Db, slug: string, editKey: string, input: UpdateInvitationInput, now: Date) {
  const inv = await findForKey(db, slug, editKey);
  // C-1: ediciones ilimitadas mientras la invitación esté viva; caducada o suspendida no se edita
  if (inv.status === "EXPIRED" || inv.status === "SUSPENDED") throw new AppError("FORBIDDEN");
  if (!inv.unlimitedEdits && (inv.editsRemaining ?? 0) <= 0) throw new AppError("FORBIDDEN");
  const doc = validatePayload(input, now);
  // Cambiar a otra plantilla exige que esté publicada; conservar la actual siempre se permite
  if (input.templateId !== inv.templateId) await assertSelectableTemplate(db, input.templateId);

  const nextVersion = input.version + 1;
  await db.$transaction(async (tx) => {
    // Bloqueo optimista: solo actualiza si nadie lo cambió desde la versión leída
    const { count } = await tx.invitation.updateMany({
      where: { id: inv.id, docVersion: input.version },
      data: {
        doc,
        templateId: input.templateId,
        paletteId: input.paletteId,
        docVersion: nextVersion,
        eventDate: eventDateColumn(doc),
        eventTimezone: doc.event.timezone,
        lastActivityAt: now,
        ...(inv.unlimitedEdits ? {} : { editsRemaining: { decrement: 1 } }),
      },
    });
    if (count === 0) throw new AppError("CONFLICT_VERSION");
    await tx.invitationVersion.create({
      data: { invitationId: inv.id, version: nextVersion, templateId: input.templateId, doc },
    });
  });
  return { slug: inv.slug, version: nextVersion };
}
