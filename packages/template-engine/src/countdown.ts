/**
 * Cuenta atrás real (PLAN_EXPERIENCIA_PREMIUM §3.1, etapa P1).
 *
 * Se cuenta hasta un INSTANTE absoluto (fecha + hora + zona horaria de la boda): todos los
 * invitados ven lo mismo estén donde estén, y los cambios de horario de verano no la desajustan.
 * Funciones puras: el reloj se inyecta (`now`) para poder probarlas.
 */
import { DATE_RE, TIME_RE, civilDateInTimeZone, isValidTimeZone, zonedToUtc } from "./date";
import type { InvitationDoc } from "./schema";

/** Solo lo necesario: la fecha del evento y la hora de la ceremonia (datos serializables). */
type EventSource = { event: InvitationDoc["event"]; ceremony?: { time: string } };

/** Hora usada cuando el evento no tiene hora propia: la de la ceremonia y, si tampoco, las 00:00. */
export function eventStartTime(doc: EventSource): string {
  if (doc.event.time && TIME_RE.test(doc.event.time)) return doc.event.time;
  const ceremony = doc.ceremony?.time?.trim() ?? "";
  if (TIME_RE.test(ceremony)) return ceremony;
  return "00:00";
}

/** Instante (UTC) en que empieza la boda, o null si aún no hay fecha (o los datos no son válidos). */
export function eventInstant(doc: EventSource): Date | null {
  const { date, timezone } = doc.event;
  if (!date || !DATE_RE.test(date) || !isValidTimeZone(timezone)) return null;
  try {
    return zonedToUtc(date, eventStartTime(doc), timezone);
  } catch {
    return null;
  }
}

export interface CountdownParts {
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
}

export type CountdownState =
  /** Sin fecha: «Fecha por confirmar» */
  | { kind: "noDate" }
  /** Antes del inicio: días, horas, minutos y segundos restantes */
  | ({ kind: "future"; totalMs: number } & CountdownParts)
  /** Ya empezó y sigue siendo el día de la boda (en su zona horaria) */
  | { kind: "today" }
  /** Pasado el día de la boda */
  | { kind: "past" };

/** Descompone una duración en días, horas, minutos y segundos (redondeo hacia abajo). */
export function splitDuration(ms: number): CountdownParts {
  const total = Math.max(0, Math.floor(ms / 1000));
  return {
    days: Math.floor(total / 86_400),
    hours: Math.floor((total % 86_400) / 3_600),
    minutes: Math.floor((total % 3_600) / 60),
    seconds: total % 60,
  };
}

export function countdownState(doc: EventSource, now: Date): CountdownState {
  const start = eventInstant(doc);
  if (!start) return { kind: "noDate" };
  const ms = start.getTime() - now.getTime();
  if (ms > 0) return { kind: "future", totalMs: ms, ...splitDuration(ms) };
  const today = civilDateInTimeZone(now, doc.event.timezone);
  return today === doc.event.date ? { kind: "today" } : { kind: "past" };
}

/** Milisegundos hasta el próximo cambio de segundo del reloj (para no acumular deriva). */
export function msToNextSecond(now: Date): number {
  const r = 1000 - (now.getTime() % 1000);
  return r === 0 ? 1000 : r;
}

const WORDS = {
  es: { day: ["día", "días"], hour: ["hora", "horas"], minute: ["minuto", "minutos"], lead: "Faltan", leadOne: "Falta", and: "y" },
  en: { day: ["day", "days"], hour: ["hour", "hours"], minute: ["minute", "minutes"], lead: "", leadOne: "", and: "and" },
} as const;

/**
 * Frase completa para lectores de pantalla («Faltan 333 días, 4 horas y 12 minutos»). Se lee una
 * vez, sin segundos: anunciar cada segundo sería insoportable.
 */
export function countdownSentence(lang: "es" | "en", p: CountdownParts): string {
  const w = WORDS[lang];
  const unit = (n: number, [one, many]: readonly [string, string]) => `${n} ${n === 1 ? one : many}`;
  const list = `${unit(p.days, w.day)}, ${unit(p.hours, w.hour)} ${w.and} ${unit(p.minutes, w.minute)}`;
  if (lang === "en") return `${list} to go`;
  return `${p.days === 1 ? w.leadOne : w.lead} ${list}`;
}
