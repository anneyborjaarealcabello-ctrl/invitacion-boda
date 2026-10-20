/**
 * Servicio de borradores de invitación (RF-01, RF-02; endpoints #5, #6, #7; BL-2, BL-3).
 *
 * Acceso a un borrador: con su `editKey` (link privado de edición) — modelo "crear ahora, pagar
 * después" sin cuenta. El acceso autenticado del panel (enlace mágico) es complementario y se
 * resuelve por la pareja propietaria (`getOwnedInvitation`). Un borrador solo pasa a tener
 * pareja tras verificar el email (INC-9, email-verification.ts).
 */
import { createHash } from "node:crypto";
import { Prisma, type Invitation, type PrismaClient } from "@inv/db";
import { countDocPhotos, entitlementsFor, isFormattableField, upgradeStoredDoc, validateDocForSave, type InvitationDoc } from "@inv/template-engine";
import { TOKEN_NAMES, contrastIssues, isFontId, isValidStyle } from "@inv/templates";
import { z } from "zod";
import { AppError, zodFieldErrors } from "@/lib/errors";
import { localePath } from "@/i18n/paths";
import en from "@/messages/en.json";
import es from "@/messages/es.json";
import { assertPhotosOwned, collectOrphanAssets } from "../assets/assets";
import { generateEditKey, hashEditKey, verifyEditKey } from "../auth/edit-key";
import type { StorageProvider } from "../storage/storage";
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
  /** Autoguardado del editor o guardado explícito (DISENO_TECNICO_FASE4 §8.4). */
  saveKind: z.enum(["auto", "manual"]).default("manual"),
  /** "Mantener mis cambios" tras un conflicto: se conserva antes la versión que se sobrescribe. */
  overwrite: z.boolean().default(false),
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
  const styleErrors = styleFieldErrors(parsed.data, input.templateId, input.paletteId);
  if (Object.keys(styleErrors).length > 0) throw new AppError("VALIDATION", undefined, styleErrors);
  // Límite de fotos del plan (F5-1); hoy todas las invitaciones están en la beta
  if (countDocPhotos(parsed.data) > entitlementsFor().maxPhotos) {
    throw new AppError("VALIDATION", undefined, { "doc.gallery.photos": "photo_limit" });
  }
  return parsed.data;
}

/**
 * Reglas de estilo que el esquema estático no puede comprobar (DISENO_TECNICO_FASE4 §11): fuentes
 * de la lista cerrada, colores solo para tokens conocidos y con contraste AA en la paleta
 * resultante, y formato solo en los campos permitidos. Protege también frente a peticiones
 * manipuladas, no solo frente a la interfaz.
 */
export function styleFieldErrors(doc: InvitationDoc, templateId: string, paletteId: string): Record<string, string> {
  const errors: Record<string, string> = {};
  for (const key of ["titleFont", "bodyFont"] as const) {
    const v = doc.theme[key];
    if (v !== "" && !isFontId(v)) errors[`doc.theme.${key}`] = "invalid";
  }
  for (const key of Object.keys(doc.theme.colors)) {
    if (!(TOKEN_NAMES as readonly string[]).includes(key)) errors[`doc.theme.colors.${key}`] = "invalid";
  }
  if (Object.keys(doc.theme.colors).length > 0 && !errors["doc.theme.colors"]) {
    const issues = contrastIssues(templateId, paletteId, doc.theme);
    if (issues && issues.length > 0) errors["doc.theme.colors"] = "low_contrast";
  }
  for (const key of Object.keys(doc.textStyles)) {
    if (!isFormattableField(key)) errors[`doc.textStyles.${key}`] = "invalid";
  }
  return errors;
}

function eventDateColumn(doc: InvitationDoc): Date | null {
  return doc.event.date ? new Date(`${doc.event.date}T00:00:00Z`) : null;
}

export function editUrl(appUrl: string, lang: string, slug: string, editKey: string): string {
  // La clave va en el fragmento (#): no se envía al servidor ni queda en logs ni en Referer.
  // Los enlaces antiguos (/crear?i=<slug>#k=) siguen funcionando: el wizard redirige al editor.
  return `${appUrl.replace(/\/$/, "")}${localePath(lang, `/editar/${encodeURIComponent(slug)}`)}#k=${editKey}`;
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
  // Un borrador nuevo aún no tiene archivos: ninguna foto puede venir de fuera
  await assertPhotosOwned(db, null, doc);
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
          data: { invitationId: invitation.id, version: 1, templateId: input.templateId, doc, createdAt: ctx.now },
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

export async function findForKey(db: Pick<Db, "invitation">, slug: string, editKey: string): Promise<Invitation> {
  const inv = await db.invitation.findUnique({ where: { slug } });
  // Misma respuesta para "no existe" y "clave incorrecta": no se confirma la existencia del slug
  if (!inv || inv.status === "DELETED" || !verifyEditKey(editKey, inv.editKeyHash)) {
    throw new AppError("NOT_FOUND");
  }
  return inv;
}

/** Lectura completa para el editor (invitación ya autorizada, edit-access.ts). */
export async function readDraft(db: Db, inv: Invitation, now: Date) {
  await db.invitation.update({ where: { id: inv.id }, data: { lastActivityAt: now } });
  return {
    slug: inv.slug,
    templateId: inv.templateId,
    paletteId: inv.paletteId,
    // Borradores de fases anteriores se entregan en la forma actual (sin tocar lo guardado)
    doc: upgradeStoredDoc(inv.doc),
    status: inv.status,
    version: inv.docVersion,
    updatedAt: inv.updatedAt.toISOString(),
    unlimitedEdits: inv.unlimitedEdits,
    editsRemaining: inv.editsRemaining,
  };
}

/** Solo la versión (detección temprana de conflictos, §8.3): sin documento y sin escribir. */
export function readDraftVersion(inv: Invitation) {
  return { slug: inv.slug, version: inv.docVersion, updatedAt: inv.updatedAt.toISOString() };
}

export async function getDraftForEdit(db: Db, slug: string, editKey: string, now: Date) {
  return readDraft(db, await findForKey(db, slug, editKey), now);
}

export async function updateDraft(db: Db, slug: string, editKey: string, input: UpdateInvitationInput, now: Date) {
  return saveDraft(db, await findForKey(db, slug, editKey), input, now);
}

/**
 * Puntos de control de versión (DISENO_TECNICO_FASE4 §8.4): con autoguardado, una fila de
 * `InvitationVersion` por guardado crecería sin control. `docVersion` sube siempre (bloqueo
 * optimista); las filas solo se crean como puntos de control. La tabla admite huecos.
 */
export const AUTO_CHECKPOINT_MS = 10 * 60 * 1000;
export const MANUAL_CHECKPOINT_MIN_GAP_MS = 30 * 1000;

export function needsCheckpoint(kind: "auto" | "manual", lastCheckpointAt: Date | null, now: Date): boolean {
  if (!lastCheckpointAt) return true;
  const age = now.getTime() - lastCheckpointAt.getTime();
  return age >= (kind === "auto" ? AUTO_CHECKPOINT_MS : MANUAL_CHECKPOINT_MIN_GAP_MS);
}

export async function saveDraft(db: Db, inv: Invitation, input: UpdateInvitationInput, now: Date, opts: { storage?: StorageProvider } = {}) {
  // C-1: ediciones ilimitadas mientras la invitación esté viva; caducada o suspendida no se edita
  if (inv.status === "EXPIRED" || inv.status === "SUSPENDED") throw new AppError("FORBIDDEN");
  const manual = input.saveKind === "manual";
  // Si algún día se limitan las ediciones, solo cuentan los guardados explícitos (§8.4)
  if (!inv.unlimitedEdits && manual && (inv.editsRemaining ?? 0) <= 0) throw new AppError("FORBIDDEN");
  const doc = validatePayload(input, now);
  await assertPhotosOwned(db, inv.id, doc);
  // Cambiar a otra plantilla exige que esté publicada; conservar la actual siempre se permite
  if (input.templateId !== inv.templateId) await assertSelectableTemplate(db, input.templateId);

  const nextVersion = input.version + 1;
  const checkpoint = await db.$transaction(async (tx) => {
    const current = await tx.invitation.findUnique({
      where: { id: inv.id },
      select: { docVersion: true, doc: true, templateId: true },
    });
    if (!current || current.docVersion !== input.version) throw new AppError("CONFLICT_VERSION");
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
        ...(inv.unlimitedEdits || !manual ? {} : { editsRemaining: { decrement: 1 } }),
      },
    });
    if (count === 0) throw new AppError("CONFLICT_VERSION");

    const last = await tx.invitationVersion.findFirst({
      where: { invitationId: inv.id },
      orderBy: { version: "desc" },
      select: { version: true, createdAt: true },
    });
    // Tras un conflicto, la versión que se sobrescribe queda guardada antes de perderse
    if (input.overwrite && last?.version !== input.version) {
      await tx.invitationVersion.create({
        data: { invitationId: inv.id, version: input.version, templateId: current.templateId, doc: current.doc as Prisma.InputJsonValue, createdAt: now },
      });
    }
    if (input.overwrite || needsCheckpoint(input.saveKind, last?.createdAt ?? null, now)) {
      await tx.invitationVersion.create({
        data: { invitationId: inv.id, version: nextVersion, templateId: input.templateId, doc, createdAt: now },
      });
      return true;
    }
    return false;
  });
  // La limpieza de fotos huérfanas solo acompaña a los puntos de control (no a cada autoguardado)
  if (checkpoint && opts.storage) {
    try {
      await collectOrphanAssets(db, inv.id, doc, opts.storage, now);
    } catch (err) {
      console.error(JSON.stringify({ level: "error", msg: "orphan_cleanup_failed", invitationId: inv.id, error: String(err) }));
    }
  }
  return { slug: inv.slug, version: nextVersion, updatedAt: now.toISOString(), checkpoint };
}
