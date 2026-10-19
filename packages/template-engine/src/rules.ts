/**
 * Reglas derivadas del documento (BL-1.5 … BL-1.11, BL-16).
 */
import type { InvitationDoc, Lang } from "./schema";

const DEFAULT_CONNECTOR = "&";

/** Quita acentos y todo lo que no sea letra/número ASCII. */
export function asciiWord(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^A-Za-z0-9]/g, "");
}

function initial(name: string): string {
  const first = name.trim().charAt(0);
  return first ? first.toLocaleUpperCase() : "";
}

/** BL-1.5: monograma vacío ⇒ iniciales + conector ("L & T"). */
export function deriveMonogram(doc: Pick<InvitationDoc, "couple">): string {
  const custom = doc.couple.monogram.trim();
  if (custom) return custom;
  const connector = doc.couple.connector.trim() || DEFAULT_CONNECTOR;
  const [a, b] = doc.couple.names;
  return `${initial(a)} ${connector} ${initial(b)}`;
}

/** Iniciales para el lacre del sobre: siempre letras (BL-1.5). */
export function sealInitials(doc: Pick<InvitationDoc, "couple">): string {
  const [a, b] = doc.couple.names;
  return `${initial(a)}${initial(b)}`;
}

const HASHTAG_JOINER: Record<Lang, string> = { es: "Y", en: "And" };

/**
 * BL-1.6 adaptada [P]: el original antepone su marca; nosotros usamos solo los nombres.
 * "Lucía", "Tomás" ⇒ "#LuciaYTomas" (es) / "#LuciaAndTomas" (en).
 */
export function deriveHashtag(doc: Pick<InvitationDoc, "couple" | "lang">): string {
  const [a, b] = doc.couple.names;
  return `#${asciiWord(a)}${HASHTAG_JOINER[doc.lang]}${asciiWord(b)}`;
}

/** BL-1.9: la caja bancaria solo se muestra con al menos un IBAN o alias. */
export function visibleBankAccounts(doc: Pick<InvitationDoc, "gifts">) {
  return doc.gifts.accounts.filter((a) => a.iban.trim() !== "" || a.alias.trim() !== "");
}

/** Texto para "Copiar datos": IBAN sin espacios (AT-21). */
export function bankCopyText(account: { holder: string; iban: string; alias: string }): string {
  return [account.holder.trim(), account.iban.replace(/\s+/g, ""), account.alias.trim()]
    .filter(Boolean)
    .join("\n");
}

/**
 * BL-1.11: el formulario genérico "ya hicimos la transferencia" no se muestra si hay
 * mesa de regalos (cada ítem ya tiene su propio aviso), para evitar doble formulario.
 */
export function showGenericTransferNotice(doc: Pick<InvitationDoc, "gifts">): boolean {
  return doc.gifts.allowTransferNotice && doc.gifts.registry.length === 0;
}

/** BL-8: "el más elegido" solo con ≥ 2 avisos en total y un único máximo. */
export function mostChosenGift(counts: Record<string, number>): string | null {
  const entries = Object.entries(counts).filter(([, n]) => n > 0);
  const total = entries.reduce((s, [, n]) => s + n, 0);
  if (total < 2) return null;
  const max = Math.max(...entries.map(([, n]) => n));
  const leaders = entries.filter(([, n]) => n === max);
  return leaders.length === 1 ? (leaders[0]?.[0] ?? null) : null;
}

/** BL-1.8: lugar del evento de calendario = ceremonia (nombre + dirección). */
export function calendarLocation(doc: Pick<InvitationDoc, "ceremony">): string {
  return [doc.ceremony.venue.trim(), doc.ceremony.address.trim()].filter(Boolean).join(", ");
}

export type ChecklistItem =
  | "heroPhoto"
  | "eventDate"
  | "ceremonyVenue"
  | "greetingText"
  | "galleryPhotos"
  | "rsvpDestination";

/**
 * BL-16: checklist de completitud. Un ítem está hecho cuando el usuario puso su propio valor
 * (los campos vacíos usan el texto por defecto de la plantilla, BL-1.1).
 */
export function completeness(doc: InvitationDoc): Record<ChecklistItem, boolean> {
  const rsvpOk =
    doc.rsvp.channel === "whatsapp"
      ? doc.rsvp.whatsappNumber !== ""
      : doc.rsvp.notifyEmail !== "" &&
        (doc.rsvp.channel === "email" || doc.rsvp.whatsappNumber !== "");
  return {
    heroPhoto: doc.hero.photo !== null,
    eventDate: doc.event.date !== null,
    ceremonyVenue: doc.ceremony.venue.trim() !== "",
    greetingText: doc.greeting.text.trim() !== "",
    galleryPhotos: doc.gallery.photos.length > 0,
    rsvpDestination: rsvpOk,
  };
}
