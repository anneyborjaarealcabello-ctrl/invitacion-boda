/**
 * Servicios del panel privado (F-141, F-142, AT-23).
 * Toda lectura pasa por `getOwnedInvitation`: una pareja solo accede a sus propias invitaciones.
 */
import type { InvitationStatus, PrismaClient } from "@inv/db";
import { daysUntilEvent } from "@inv/template-engine";
import { AppError } from "@/lib/errors";

type Db = Pick<PrismaClient, "invitation" | "rsvp">;

export interface OwnedInvitation {
  id: string;
  slug: string;
  status: InvitationStatus;
  coupleId: string | null;
  eventDate: Date | null;
  eventTimezone: string;
  doc: unknown;
}

/**
 * Autorización por propietario.
 * - No existe (o está eliminada) → NOT_FOUND (404).
 * - Existe pero es de otra pareja → FORBIDDEN (403), según AT-23.
 */
export async function getOwnedInvitation(db: Db, coupleId: string, slug: string): Promise<OwnedInvitation> {
  const invitation = await db.invitation.findUnique({
    where: { slug },
    select: { id: true, slug: true, status: true, coupleId: true, eventDate: true, eventTimezone: true, doc: true },
  });
  if (!invitation || invitation.status === "DELETED") throw new AppError("NOT_FOUND");
  if (invitation.coupleId !== coupleId) throw new AppError("FORBIDDEN");
  return invitation;
}

export async function listCoupleInvitations(db: Db, coupleId: string) {
  const rows = await db.invitation.findMany({
    where: { coupleId, status: { not: "DELETED" } },
    orderBy: { createdAt: "desc" },
    select: { slug: true, status: true, eventDate: true, doc: true },
  });
  return rows.map((r) => ({ slug: r.slug, status: r.status, eventDate: r.eventDate, names: coupleNames(r.doc) }));
}

/** Nombres de la pareja desde el doc, tolerante a documentos incompletos. */
export function coupleNames(doc: unknown): [string, string] | null {
  const names = (doc as { couple?: { names?: unknown } } | null)?.couple?.names;
  return Array.isArray(names) && names.length === 2 && names.every((n) => typeof n === "string")
    ? [names[0] as string, names[1] as string]
    : null;
}

export interface RsvpCounts {
  people: number;
  adults: number;
  children: number;
  notAttending: number;
}

/** Totales de confirmaciones: cada RSVP afirmativo cuenta a su titular (adulto) + acompañantes. */
export function summarizeRsvps(
  rsvps: ReadonlyArray<{ attending: boolean; companions: ReadonlyArray<{ isChild: boolean }> }>,
): RsvpCounts {
  const counts: RsvpCounts = { people: 0, adults: 0, children: 0, notAttending: 0 };
  for (const r of rsvps) {
    if (!r.attending) {
      counts.notAttending += 1;
      continue;
    }
    const kids = r.companions.filter((c) => c.isChild).length;
    counts.adults += 1 + (r.companions.length - kids);
    counts.children += kids;
  }
  counts.people = counts.adults + counts.children;
  return counts;
}

export function toCivilDate(d: Date): string {
  return d.toISOString().slice(0, 10);
}

export async function getPanelSummary(db: Db, invitation: OwnedInvitation, now: Date = new Date()) {
  const rsvps = await db.rsvp.findMany({
    where: { invitationId: invitation.id },
    select: { attending: true, companions: { select: { isChild: true } } },
  });
  return {
    slug: invitation.slug,
    status: invitation.status,
    names: coupleNames(invitation.doc),
    daysLeft: invitation.eventDate
      ? daysUntilEvent(toCivilDate(invitation.eventDate), invitation.eventTimezone, now)
      : null,
    confirmed: summarizeRsvps(rsvps),
  };
}
