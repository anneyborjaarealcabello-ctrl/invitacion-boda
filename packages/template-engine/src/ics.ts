/**
 * Generación de eventos de calendario .ics (RFC 5545) — BL-1.8, AT-20.
 *
 * Decisión [P]: DTSTART/DTEND se emiten en UTC ("Z") calculados desde la zona IANA del evento.
 * Representan el mismo instante que la hora local del evento y evitan tener que incluir
 * un bloque VTIMEZONE (obligatorio en RFC 5545 cuando se usa TZID).
 */
import { CALENDAR_DURATIONS, type InvitationDoc } from "./schema";
import { zonedToUtc } from "./date";
import { calendarLocation } from "./rules";

export interface IcsEvent {
  uid: string;
  start: Date;
  durationHours: number;
  summary: string;
  location?: string;
  description?: string;
  url?: string;
  /** Recordatorio previo; por defecto 1 día antes (BL-1.8). */
  alarm?: "P1D" | null;
}

export function formatIcsUtc(d: Date): string {
  return d.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
}

export function escapeIcsText(value: string): string {
  return value
    .replace(/\\/g, "\\\\")
    .replace(/;/g, "\\;")
    .replace(/,/g, "\\,")
    .replace(/\r\n?|\n/g, "\\n");
}

/** Pliega líneas a 75 octetos UTF-8 sin partir caracteres multibyte. */
export function foldLine(line: string): string {
  const encoder = new TextEncoder();
  const parts: string[] = [];
  let current = "";
  let currentBytes = 0;
  let limit = 75;
  for (const ch of line) {
    const bytes = encoder.encode(ch).length;
    if (currentBytes + bytes > limit) {
      parts.push(current);
      current = "";
      currentBytes = 0;
      limit = 74; // las continuaciones empiezan con un espacio
    }
    current += ch;
    currentBytes += bytes;
  }
  parts.push(current);
  return parts.join("\r\n ");
}

export function buildIcs(event: IcsEvent, now: Date = new Date()): string {
  if (!(CALENDAR_DURATIONS as readonly number[]).includes(event.durationHours)) {
    throw new RangeError(`Duración no permitida: ${event.durationHours}`);
  }
  const end = new Date(event.start.getTime() + event.durationHours * 3_600_000);
  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//invitaciones//ES",
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
    "BEGIN:VEVENT",
    `UID:${event.uid}`,
    `DTSTAMP:${formatIcsUtc(now)}`,
    `DTSTART:${formatIcsUtc(event.start)}`,
    `DTEND:${formatIcsUtc(end)}`,
    `SUMMARY:${escapeIcsText(event.summary)}`,
  ];
  if (event.location) lines.push(`LOCATION:${escapeIcsText(event.location)}`);
  if (event.description) lines.push(`DESCRIPTION:${escapeIcsText(event.description)}`);
  if (event.url) lines.push(`URL:${event.url}`);
  if (event.alarm !== null) {
    lines.push(
      "BEGIN:VALARM",
      `TRIGGER:-${event.alarm ?? "P1D"}`,
      "ACTION:DISPLAY",
      `DESCRIPTION:${escapeIcsText(event.summary)}`,
      "END:VALARM",
    );
  }
  lines.push("END:VEVENT", "END:VCALENDAR");
  return lines.map(foldLine).join("\r\n") + "\r\n";
}

/**
 * Construye el evento a partir del documento. Devuelve null si falta fecha u hora:
 * sin ambas no se ofrece el botón de agendar.
 */
export function icsEventFromDoc(
  doc: InvitationDoc,
  opts: { uid: string; summary: string; url?: string },
): IcsEvent | null {
  const { date, time, timezone } = doc.event;
  if (!date || !time) return null;
  const location = calendarLocation(doc);
  return {
    uid: opts.uid,
    start: zonedToUtc(date, time, timezone),
    durationHours: doc.calendar.durationHours,
    summary: doc.calendar.eventName.trim() || opts.summary,
    ...(location ? { location } : {}),
    ...(opts.url ? { url: opts.url } : {}),
  };
}
