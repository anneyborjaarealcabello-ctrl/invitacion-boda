import { describe, expect, it } from "vitest";
import { coupleNames, summarizeRsvps, toCivilDate } from "./panel";

describe("resumen del panel", () => {
  it("AT-23: 10 RSVPs (7 sí, 3 no) sin acompañantes ⇒ 7 confirmados", () => {
    const rsvps = [
      ...Array.from({ length: 7 }, () => ({ attending: true, companions: [] })),
      ...Array.from({ length: 3 }, () => ({ attending: false, companions: [] })),
    ];
    expect(summarizeRsvps(rsvps)).toEqual({ people: 7, adults: 7, children: 0, notAttending: 3 });
  });

  it("AT-18: titular + 1 adulto + 1 niño ⇒ 3 personas (2 adultos, 1 niño)", () => {
    expect(
      summarizeRsvps([{ attending: true, companions: [{ isChild: false }, { isChild: true }] }]),
    ).toEqual({ people: 3, adults: 2, children: 1, notAttending: 0 });
  });

  it("los acompañantes de un 'no' no cuentan", () => {
    expect(summarizeRsvps([{ attending: false, companions: [{ isChild: true }] }])).toEqual({
      people: 0,
      adults: 0,
      children: 0,
      notAttending: 1,
    });
  });

  it("lee nombres del doc de forma tolerante", () => {
    expect(coupleNames({ couple: { names: ["Lucía", "Tomás"] } })).toEqual(["Lucía", "Tomás"]);
    expect(coupleNames({ couple: { names: ["Lucía"] } })).toBeNull();
    expect(coupleNames(null)).toBeNull();
    expect(coupleNames({ couple: { names: [1, 2] } })).toBeNull();
  });

  it("fecha civil de una columna DATE", () => {
    expect(toCivilDate(new Date("2027-09-18T00:00:00Z"))).toBe("2027-09-18");
  });
});
