/**
 * Creación de documentos nuevos y textos por defecto (BL-1.1).
 *
 * Los textos son redacción propia [P]; no reproducen los del producto de referencia.
 * Un campo vacío en el documento se muestra con el texto por defecto de su idioma.
 */
import { invitationDocSchema, type InvitationDoc, type Lang } from "./schema";
import { defaultSections } from "./sections";

export interface DefaultTexts {
  heroTagline: string;
  greetingTitle: string;
  greetingText: string;
  countdownTitle: string;
  countdownLabels: { days: string; hours: string; minutes: string; seconds: string };
  /** Singular (1 día, 1 hora) cuando la pareja no ha personalizado la etiqueta */
  countdownLabelsOne: { days: string; hours: string; minutes: string; seconds: string };
  ceremonyTitle: string;
  partyTitle: string;
  mapButton: string;
  scheduleTitle: string;
  galleryTitle: string;
  dresscodeTitle: string;
  giftsTitle: string;
  giftsText: string;
  calendarTitle: string;
  calendarButton: string;
  calendarSummary: (names: string) => string;
  rsvpTitle: string;
  rsvpButton: string;
  rsvpThanksTitle: string;
  rsvpThanksText: string;
  footerText: string;
  /** Textos de la vista previa (renderizador, Fase 3). */
  dateToBeConfirmed: string;
  placeToBeConfirmed: string;
  activeWhenPublished: string;
  photosPlaceholder: string;
  bankDetails: string;
  bankHolder: string;
  bankAlias: string;
  dresscodeMen: string;
  dresscodeWomen: string;
  dresscodeInspiration: string;
  rsvpSubtitle: string;
  countdownToday: string;
  countdownPast: string;
}

export const DEFAULT_TEXTS: Record<Lang, DefaultTexts> = {
  es: {
    heroTagline: "Nos casamos",
    greetingTitle: "Queremos celebrarlo con ustedes",
    greetingText: "Después de mucho camino juntos, llega el día de decir _sí_. Nos haría muy felices que nos acompañen.",
    countdownTitle: "Falta muy poco",
    countdownLabels: { days: "días", hours: "horas", minutes: "min", seconds: "seg" },
    countdownLabelsOne: { days: "día", hours: "hora", minutes: "min", seconds: "seg" },
    ceremonyTitle: "Ceremonia",
    partyTitle: "Celebración",
    mapButton: "Cómo llegar",
    scheduleTitle: "El día, paso a paso",
    galleryTitle: "Nuestra historia",
    dresscodeTitle: "Código de vestimenta",
    giftsTitle: "Regalos",
    giftsText: "Su presencia es nuestro mejor regalo. Si además quieren tener un detalle, aquí les dejamos cómo hacerlo.",
    calendarTitle: "Guarden la fecha",
    calendarButton: "Añadir al calendario",
    calendarSummary: (names) => `Boda de ${names}`,
    rsvpTitle: "¿Nos acompañan?",
    rsvpButton: "Enviar confirmación",
    rsvpThanksTitle: "¡Gracias!",
    rsvpThanksText: "Hemos recibido su respuesta.",
    footerText: "Con cariño",
    dateToBeConfirmed: "Fecha por confirmar",
    placeToBeConfirmed: "Lugar por confirmar",
    activeWhenPublished: "Se activará al publicar la invitación.",
    photosPlaceholder: "Aquí aparecerán sus fotos.",
    bankDetails: "Datos para transferencia",
    bankHolder: "Titular",
    bankAlias: "Alias",
    dresscodeMen: "Ellos",
    dresscodeWomen: "Ellas",
    dresscodeInspiration: "Ver inspiración",
    rsvpSubtitle: "Por favor, confirmen su asistencia.",
    countdownToday: "¡Es hoy!",
    countdownPast: "¡Gracias por acompañarnos!",
  },
  en: {
    heroTagline: "We're getting married",
    greetingTitle: "We'd love to celebrate with you",
    greetingText: "After a long road together, the day to say _yes_ is coming. It would mean the world to have you there.",
    countdownTitle: "Almost there",
    countdownLabels: { days: "days", hours: "hours", minutes: "min", seconds: "sec" },
    countdownLabelsOne: { days: "day", hours: "hour", minutes: "min", seconds: "sec" },
    ceremonyTitle: "Ceremony",
    partyTitle: "Reception",
    mapButton: "Get directions",
    scheduleTitle: "The day, step by step",
    galleryTitle: "Our story",
    dresscodeTitle: "Dress code",
    giftsTitle: "Gifts",
    giftsText: "Your presence is the best gift. If you'd also like to give something, here's how.",
    calendarTitle: "Save the date",
    calendarButton: "Add to calendar",
    calendarSummary: (names) => `${names}'s wedding`,
    rsvpTitle: "Will you join us?",
    rsvpButton: "Send RSVP",
    rsvpThanksTitle: "Thank you!",
    rsvpThanksText: "We've received your reply.",
    footerText: "With love",
    dateToBeConfirmed: "Date to be confirmed",
    placeToBeConfirmed: "Venue to be confirmed",
    activeWhenPublished: "This will be enabled when the invitation is published.",
    photosPlaceholder: "Your photos will appear here.",
    bankDetails: "Bank details",
    bankHolder: "Account holder",
    bankAlias: "Alias",
    dresscodeMen: "For him",
    dresscodeWomen: "For her",
    dresscodeInspiration: "See inspiration",
    rsvpSubtitle: "Please let us know if you can come.",
    countdownToday: "It's today!",
    countdownPast: "Thank you for celebrating with us!",
  },
};

export interface NewDocInput {
  names: [string, string];
  lang?: Lang;
  date?: string | null;
  time?: string | null;
  timezone?: string;
}

/** Crea un documento nuevo válido (sin validar el rango de fecha; eso es validateDocForSave). */
export function createInvitationDoc(input: NewDocInput): InvitationDoc {
  return invitationDocSchema.parse({
    lang: input.lang ?? "es",
    couple: { names: input.names },
    event: {
      date: input.date ?? null,
      time: input.time ?? null,
      ...(input.timezone ? { timezone: input.timezone } : {}),
    },
    sections: defaultSections(),
  });
}

/** Valor efectivo de un texto: el del usuario o el por defecto (BL-1.1). */
export function textOr(value: string, fallback: string): string {
  return value.trim() === "" ? fallback : value;
}

export function coupleDisplayName(doc: Pick<InvitationDoc, "couple">): string {
  const connector = doc.couple.connector.trim() || "&";
  return `${doc.couple.names[0]} ${connector} ${doc.couple.names[1]}`;
}
