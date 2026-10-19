import { describe, expect, it } from "vitest";
import {
  civilDateInTimeZone,
  daysBetweenCivil,
  daysUntilEvent,
  eventDateBounds,
  isValidTime,
  isValidTimeZone,
  parseCivilDate,
  validateEventDate,
  zonedToUtc,
} from "./date";

const NOW = new Date("2026-10-19T12:00:00Z");

describe("validateEventDate (C-4 / AT-03)", () => {
  it("acepta una fecha válida dentro del rango", () => {
    expect(validateEventDate("2027-09-18", NOW)).toEqual({ ok: true });
  });

  it("rechaza el año 0027 que el producto de referencia aceptaba", () => {
    expect(validateEventDate("0027-06-26", NOW)).toEqual({ ok: false, error: "too_early" });
  });

  it("rechaza formatos no ISO", () => {
    expect(validateEventDate("18/09/2027", NOW)).toEqual({ ok: false, error: "format" });
    expect(validateEventDate("27-09-18", NOW)).toEqual({ ok: false, error: "format" });
    expect(validateEventDate("", NOW)).toEqual({ ok: false, error: "format" });
  });

  it("rechaza fechas inexistentes", () => {
    expect(validateEventDate("2027-02-29", NOW)).toEqual({ ok: false, error: "nonexistent" });
    expect(validateEventDate("2027-13-01", NOW)).toEqual({ ok: false, error: "nonexistent" });
    expect(validateEventDate("2027-04-31", NOW)).toEqual({ ok: false, error: "nonexistent" });
  });

  it("acepta el 29 de febrero de un año bisiesto", () => {
    expect(validateEventDate("2028-02-29", NOW)).toEqual({ ok: true });
  });

  it("aplica los límites hoy − 1 año y hoy + 5 años, ambos incluidos", () => {
    expect(eventDateBounds(NOW)).toEqual({ min: "2025-10-19", max: "2031-10-19" });
    expect(validateEventDate("2025-10-19", NOW).ok).toBe(true);
    expect(validateEventDate("2025-10-18", NOW)).toEqual({ ok: false, error: "too_early" });
    expect(validateEventDate("2031-10-19", NOW).ok).toBe(true);
    expect(validateEventDate("2031-10-20", NOW)).toEqual({ ok: false, error: "too_late" });
  });

  it("calcula límites correctos desde un 29 de febrero", () => {
    expect(eventDateBounds(new Date("2028-02-29T00:00:00Z"))).toEqual({
      min: "2027-02-28",
      max: "2033-02-28",
    });
  });
});

describe("parseCivilDate / isValidTime / isValidTimeZone", () => {
  it("parsea fechas civiles", () => {
    expect(parseCivilDate("2027-09-18")).toEqual({ year: 2027, month: 9, day: 18 });
    expect(parseCivilDate("2027-00-10")).toBeNull();
  });
  it("valida horas HH:mm", () => {
    expect(isValidTime("18:00")).toBe(true);
    expect(isValidTime("23:59")).toBe(true);
    expect(isValidTime("24:00")).toBe(false);
    expect(isValidTime("8:00")).toBe(false);
  });
  it("valida zonas IANA", () => {
    expect(isValidTimeZone("Europe/Madrid")).toBe(true);
    expect(isValidTimeZone("America/Argentina/Buenos_Aires")).toBe(true);
    expect(isValidTimeZone("Marte/Olympus")).toBe(false);
  });
});

describe("días hasta el evento", () => {
  it("fecha civil en la zona del evento", () => {
    // 23:30Z del 18-sep = 01:30 del 19-sep en Madrid y 20:30 del 18-sep en Buenos Aires
    const t = new Date("2027-09-18T23:30:00Z");
    expect(civilDateInTimeZone(t, "Europe/Madrid")).toBe("2027-09-19");
    expect(civilDateInTimeZone(t, "America/Argentina/Buenos_Aires")).toBe("2027-09-18");
  });
  it("diferencia en días civiles (incluye cambio de hora y bisiestos)", () => {
    expect(daysBetweenCivil("2027-03-27", "2027-03-29")).toBe(2);
    expect(daysBetweenCivil("2028-02-28", "2028-03-01")).toBe(2);
    expect(daysBetweenCivil("2027-09-18", "2027-09-10")).toBe(-8);
    expect(() => daysBetweenCivil("x", "2027-01-01")).toThrow(RangeError);
  });
  it("cuenta según el día local del evento", () => {
    expect(daysUntilEvent("2027-09-18", "Europe/Madrid", NOW)).toBe(334);
    expect(daysUntilEvent("2026-10-19", "Europe/Madrid", NOW)).toBe(0);
    expect(daysUntilEvent("2026-10-18", "Europe/Madrid", NOW)).toBe(-1);
  });
});

describe("zonedToUtc", () => {
  it("convierte hora de verano de Madrid (UTC+2)", () => {
    expect(zonedToUtc("2027-09-18", "18:00", "Europe/Madrid").toISOString()).toBe(
      "2027-09-18T16:00:00.000Z",
    );
  });
  it("convierte hora de invierno de Madrid (UTC+1)", () => {
    expect(zonedToUtc("2027-01-15", "12:30", "Europe/Madrid").toISOString()).toBe(
      "2027-01-15T11:30:00.000Z",
    );
  });
  it("convierte Buenos Aires (UTC−3)", () => {
    expect(zonedToUtc("2027-09-18", "21:00", "America/Argentina/Buenos_Aires").toISOString()).toBe(
      "2027-09-19T00:00:00.000Z",
    );
  });
  it("rechaza entradas inválidas", () => {
    expect(() => zonedToUtc("2027-02-30", "10:00", "Europe/Madrid")).toThrow(RangeError);
    expect(() => zonedToUtc("2027-02-10", "25:00", "Europe/Madrid")).toThrow(RangeError);
  });
});
