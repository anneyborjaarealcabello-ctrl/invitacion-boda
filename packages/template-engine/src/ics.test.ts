import { describe, expect, it } from "vitest";
import { createInvitationDoc } from "./defaults";
import { buildIcs, escapeIcsText, foldLine, formatIcsUtc, icsEventFromDoc } from "./ics";

const NOW = new Date("2026-10-19T12:00:00Z");

function docAT20() {
  const d = createInvitationDoc({ names: ["Lucía", "Tomás"], date: "2027-09-18", time: "18:00" });
  d.calendar.durationHours = 6;
  d.ceremony.venue = "Capilla Ejemplo";
  d.ceremony.address = "Calle 1";
  return d;
}

describe("ICS (AT-20, BL-1.8)", () => {
  it("genera el evento con inicio, fin, lugar y alarma −1 día", () => {
    const ev = icsEventFromDoc(docAT20(), { uid: "inv-1@test", summary: "Boda de Lucía & Tomás" });
    expect(ev).not.toBeNull();
    const ics = buildIcs(ev!, NOW);
    // 18:00 Europe/Madrid (CEST, UTC+2) = 16:00Z; +6 h = 22:00Z (00:00 hora local del día siguiente)
    expect(ics).toContain("DTSTART:20270918T160000Z");
    expect(ics).toContain("DTEND:20270918T220000Z");
    expect(ics).toContain("LOCATION:Capilla Ejemplo\\, Calle 1");
    expect(ics).toContain("TRIGGER:-P1D");
    expect(ics).toContain("SUMMARY:Boda de Lucía & Tomás");
    expect(ics).toContain("DTSTAMP:20261019T120000Z");
    expect(ics.startsWith("BEGIN:VCALENDAR\r\n")).toBe(true);
    expect(ics.endsWith("END:VCALENDAR\r\n")).toBe(true);
    expect(ics).not.toMatch(/[^\r]\n/); // solo CRLF
  });

  it("usa el nombre del evento personalizado", () => {
    const d = docAT20();
    d.calendar.eventName = "Nuestra boda";
    const ev = icsEventFromDoc(d, { uid: "u", summary: "x" });
    expect(ev?.summary).toBe("Nuestra boda");
  });

  it("sin fecha u hora no hay evento", () => {
    const d = createInvitationDoc({ names: ["Lucía", "Tomás"], date: "2027-09-18" });
    expect(icsEventFromDoc(d, { uid: "u", summary: "x" })).toBeNull();
  });

  it("permite omitir la alarma y rechaza duraciones no permitidas", () => {
    const start = new Date("2027-09-18T16:00:00Z");
    expect(buildIcs({ uid: "u", start, durationHours: 2, summary: "s", alarm: null }, NOW)).not.toContain("VALARM");
    expect(() => buildIcs({ uid: "u", start, durationHours: 9, summary: "s" }, NOW)).toThrow(RangeError);
  });

  it("escapa texto según RFC 5545", () => {
    expect(escapeIcsText("a,b;c\\d\ne")).toBe("a\\,b\\;c\\\\d\\ne");
  });

  it("pliega líneas largas a 75 octetos sin partir caracteres", () => {
    const long = "DESCRIPTION:" + "ñ".repeat(80);
    const folded = foldLine(long);
    const enc = new TextEncoder();
    for (const part of folded.split("\r\n")) expect(enc.encode(part).length).toBeLessThanOrEqual(75);
    expect(folded.replace(/\r\n /g, "")).toBe(long);
  });

  it("formatea fechas UTC", () => {
    expect(formatIcsUtc(new Date("2027-01-02T03:04:05.678Z"))).toBe("20270102T030405Z");
  });

  it("incluye URL y descripción si se pasan", () => {
    const ics = buildIcs(
      { uid: "u", start: new Date("2027-09-18T16:00:00Z"), durationHours: 2, summary: "s", url: "https://x.test/i/a", description: "d" },
      NOW,
    );
    expect(ics).toContain("URL:https://x.test/i/a");
    expect(ics).toContain("DESCRIPTION:d");
  });
});
