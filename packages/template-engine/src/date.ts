/**
 * Validación de la fecha y hora del evento.
 *
 * Corrige el defecto C-4 del producto de referencia (aceptaba el año 0027).
 * Regla BL-17: fecha válida entre hoy − 1 año y hoy + 5 años.
 * Las fechas se manejan como fecha civil "YYYY-MM-DD" + hora "HH:mm" + zona IANA,
 * nunca como Date local del navegador, para evitar desplazamientos por zona horaria.
 */

export const DATE_RE = /^(\d{4})-(\d{2})-(\d{2})$/;
export const TIME_RE = /^([01]\d|2[0-3]):([0-5]\d)$/;

export const EVENT_DATE_MIN_YEARS_BACK = 1;
export const EVENT_DATE_MAX_YEARS_AHEAD = 5;

export type DateValidationError = "format" | "nonexistent" | "too_early" | "too_late";

export interface CivilDate {
  year: number;
  month: number; // 1-12
  day: number;
}

export function parseCivilDate(value: string): CivilDate | null {
  const m = DATE_RE.exec(value);
  if (!m) return null;
  const year = Number(m[1]);
  const month = Number(m[2]);
  const day = Number(m[3]);
  if (month < 1 || month > 12 || day < 1) return null;
  if (day > daysInMonth(year, month)) return null;
  return { year, month, day };
}

export function daysInMonth(year: number, month: number): number {
  return new Date(Date.UTC(year, month, 0)).getUTCDate();
}

export function formatCivilDate(d: CivilDate): string {
  return `${String(d.year).padStart(4, "0")}-${pad2(d.month)}-${pad2(d.day)}`;
}

/** Fecha civil de `now` en UTC. Suficiente para límites de ±años. */
export function todayCivil(now: Date): CivilDate {
  return { year: now.getUTCFullYear(), month: now.getUTCMonth() + 1, day: now.getUTCDate() };
}

function addYears(d: CivilDate, years: number): CivilDate {
  const year = d.year + years;
  // 29-feb + 1 año → 28-feb
  const day = Math.min(d.day, daysInMonth(year, d.month));
  return { year, month: d.month, day };
}

export function eventDateBounds(now: Date): { min: string; max: string } {
  const today = todayCivil(now);
  return {
    min: formatCivilDate(addYears(today, -EVENT_DATE_MIN_YEARS_BACK)),
    max: formatCivilDate(addYears(today, EVENT_DATE_MAX_YEARS_AHEAD)),
  };
}

export function validateEventDate(
  value: string,
  now: Date = new Date(),
): { ok: true } | { ok: false; error: DateValidationError } {
  if (!DATE_RE.test(value)) return { ok: false, error: "format" };
  if (!parseCivilDate(value)) return { ok: false, error: "nonexistent" };
  const { min, max } = eventDateBounds(now);
  // Comparación lexicográfica válida para YYYY-MM-DD con año de 4 cifras
  if (value < min) return { ok: false, error: "too_early" };
  if (value > max) return { ok: false, error: "too_late" };
  return { ok: true };
}

export function isValidTime(value: string): boolean {
  return TIME_RE.test(value);
}

export function isValidTimeZone(tz: string): boolean {
  try {
    new Intl.DateTimeFormat("en-US", { timeZone: tz });
    return true;
  } catch {
    return false;
  }
}

/**
 * Convierte una fecha/hora civil en una zona IANA al instante UTC correspondiente.
 * Usa Intl para obtener el desfase de la zona en ese instante (maneja horario de verano).
 */
export function zonedToUtc(date: string, time: string, timeZone: string): Date {
  const d = parseCivilDate(date);
  const t = TIME_RE.exec(time);
  if (!d || !t) throw new RangeError(`Fecha u hora inválida: ${date} ${time}`);
  const hour = Number(t[1]);
  const minute = Number(t[2]);
  const asIfUtc = Date.UTC(d.year, d.month - 1, d.day, hour, minute);
  // Primera aproximación con el desfase en ese instante, y corrección por si cruza un cambio de hora
  let offset = tzOffsetMs(asIfUtc, timeZone);
  let utc = asIfUtc - offset;
  const offset2 = tzOffsetMs(utc, timeZone);
  if (offset2 !== offset) {
    offset = offset2;
    utc = asIfUtc - offset;
  }
  return new Date(utc);
}

/** Fecha civil "YYYY-MM-DD" de un instante en una zona IANA. */
export function civilDateInTimeZone(instant: Date, timeZone: string): string {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(instant);
  const get = (t: string) => parts.find((p) => p.type === t)?.value ?? "";
  return `${get("year")}-${get("month")}-${get("day")}`;
}

/** Días civiles entre dos fechas "YYYY-MM-DD" (b − a); negativo si b es anterior. */
export function daysBetweenCivil(a: string, b: string): number {
  const pa = parseCivilDate(a);
  const pb = parseCivilDate(b);
  if (!pa || !pb) throw new RangeError(`Fecha inválida: ${a} / ${b}`);
  const ms = Date.UTC(pb.year, pb.month - 1, pb.day) - Date.UTC(pa.year, pa.month - 1, pa.day);
  return Math.round(ms / 86_400_000);
}

/** Días que faltan para el evento según el calendario de su propia zona horaria (F-141). */
export function daysUntilEvent(eventDate: string, timeZone: string, now: Date = new Date()): number {
  return daysBetweenCivil(civilDateInTimeZone(now, timeZone), eventDate);
}

function tzOffsetMs(utcMs: number, timeZone: string): number {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone,
    hourCycle: "h23",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  }).formatToParts(new Date(utcMs));
  const get = (type: Intl.DateTimeFormatPartTypes) =>
    Number(parts.find((p) => p.type === type)?.value ?? "0");
  const local = Date.UTC(
    get("year"),
    get("month") - 1,
    get("day"),
    get("hour"),
    get("minute"),
    get("second"),
  );
  return local - Math.floor(utcMs / 1000) * 1000;
}

function pad2(n: number): string {
  return String(n).padStart(2, "0");
}
