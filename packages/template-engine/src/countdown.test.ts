import { describe, expect, it } from "vitest";
import { countdownSentence, countdownState, eventInstant, eventStartTime, msToNextSecond, splitDuration } from "./countdown";
import { createInvitationDoc } from "./defaults";

const doc = (date: string | null, time: string | null, timezone = "Europe/Madrid", ceremonyTime = "") => {
  const d = createInvitationDoc({ names: ["Lucía", "Tomás"], date, time, timezone });
  return { ...d, ceremony: { ...d.ceremony, time: ceremonyTime } };
};

describe("instante de la boda (fecha + hora + zona)", () => {
  it("Madrid en verano (UTC+2) e invierno (UTC+1)", () => {
    expect(eventInstant(doc("2027-07-10", "18:00"))?.toISOString()).toBe("2027-07-10T16:00:00.000Z");
    expect(eventInstant(doc("2027-12-11", "18:00"))?.toISOString()).toBe("2027-12-11T17:00:00.000Z");
  });

  it("Ciudad de México y Buenos Aires", () => {
    expect(eventInstant(doc("2027-07-10", "18:00", "America/Mexico_City"))?.toISOString()).toBe("2027-07-11T00:00:00.000Z");
    expect(eventInstant(doc("2027-07-10", "18:00", "America/Argentina/Buenos_Aires"))?.toISOString()).toBe("2027-07-10T21:00:00.000Z");
  });

  it("el día del cambio de hora (Madrid, 28/03/2027: a las 02:00 pasan a ser las 03:00)", () => {
    expect(eventInstant(doc("2027-03-28", "12:00"))?.toISOString()).toBe("2027-03-28T10:00:00.000Z");
    expect(eventInstant(doc("2027-10-31", "12:00"))?.toISOString()).toBe("2027-10-31T11:00:00.000Z");
  });

  it("sin hora: la de la ceremonia; sin ninguna: 00:00 de ese día en su zona", () => {
    expect(eventStartTime(doc("2027-07-10", null, "Europe/Madrid", "17:30"))).toBe("17:30");
    expect(eventInstant(doc("2027-07-10", null, "Europe/Madrid", "17:30"))?.toISOString()).toBe("2027-07-10T15:30:00.000Z");
    expect(eventInstant(doc("2027-07-10", null))?.toISOString()).toBe("2027-07-09T22:00:00.000Z");
    // Una hora de ceremonia no válida no rompe nada
    expect(eventStartTime(doc("2027-07-10", null, "Europe/Madrid", "tarde"))).toBe("00:00");
  });

  it("sin fecha o con datos no válidos ⇒ null", () => {
    expect(eventInstant(doc(null, "18:00"))).toBeNull();
    const broken = doc("2027-07-10", "18:00");
    expect(eventInstant({ ...broken, event: { ...broken.event, timezone: "Marte/Olimpo" } })).toBeNull();
  });
});

describe("estado de la cuenta atrás", () => {
  const d = doc("2027-07-10", "18:00"); // 16:00 UTC

  it("antes: días, horas, minutos y segundos exactos", () => {
    const s = countdownState(d, new Date("2027-07-08T13:58:30Z"));
    expect(s).toMatchObject({ kind: "future", days: 2, hours: 2, minutes: 1, seconds: 30 });
  });

  it("cada segundo baja un segundo (sin saltos)", () => {
    const a = countdownState(d, new Date("2027-07-10T15:59:58.400Z"));
    const b = countdownState(d, new Date("2027-07-10T15:59:59.400Z"));
    expect(a).toMatchObject({ kind: "future", days: 0, hours: 0, minutes: 0, seconds: 1 });
    expect(b).toMatchObject({ kind: "future", seconds: 0 });
  });

  it("al llegar la hora y durante el resto del día ⇒ «hoy»; al día siguiente ⇒ «pasado» (en la zona de la boda)", () => {
    expect(countdownState(d, new Date("2027-07-10T16:00:00Z"))).toEqual({ kind: "today" });
    expect(countdownState(d, new Date("2027-07-10T21:59:59Z"))).toEqual({ kind: "today" }); // 23:59:59 en Madrid
    expect(countdownState(d, new Date("2027-07-10T22:00:00Z"))).toEqual({ kind: "past" }); // 00:00 del día 11
  });

  it("sin fecha ⇒ noDate", () => {
    expect(countdownState(doc(null, null), new Date())).toEqual({ kind: "noDate" });
  });

  it("el resultado no depende de la zona horaria del dispositivo del invitado", () => {
    const now = new Date("2027-07-01T12:00:00Z");
    const s = countdownState(d, now);
    expect(s).toMatchObject({ days: 9, hours: 4, minutes: 0, seconds: 0 });
  });
});

describe("utilidades", () => {
  it("splitDuration redondea hacia abajo y nunca es negativa", () => {
    expect(splitDuration(90_061_999)).toEqual({ days: 1, hours: 1, minutes: 1, seconds: 1 });
    expect(splitDuration(-5000)).toEqual({ days: 0, hours: 0, minutes: 0, seconds: 0 });
  });

  it("msToNextSecond alinea el temporizador con el reloj", () => {
    expect(msToNextSecond(new Date(1_000_250))).toBe(750);
    expect(msToNextSecond(new Date(2_000_000))).toBe(1000);
  });

  it("frase para lectores de pantalla en es y en, con singular", () => {
    expect(countdownSentence("es", { days: 333, hours: 4, minutes: 12, seconds: 9 })).toBe("Faltan 333 días, 4 horas y 12 minutos");
    expect(countdownSentence("es", { days: 1, hours: 1, minutes: 1, seconds: 0 })).toBe("Falta 1 día, 1 hora y 1 minuto");
    expect(countdownSentence("en", { days: 2, hours: 0, minutes: 5, seconds: 0 })).toBe("2 days, 0 hours and 5 minutes to go");
  });
});
