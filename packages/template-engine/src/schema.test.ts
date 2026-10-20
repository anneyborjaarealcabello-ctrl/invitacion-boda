import { describe, expect, it } from "vitest";
import { createInvitationDoc } from "./defaults";
import { MAX_CUSTOM_QUESTIONS, invitationDocSchema, validateDocForSave } from "./schema";

const NOW = new Date("2026-10-19T12:00:00Z");
const base = () => createInvitationDoc({ names: ["Lucía", "Tomás"], date: "2027-09-18", time: "18:00" });

describe("invitationDocSchema", () => {
  it("crea un documento nuevo válido con valores por defecto", () => {
    const doc = base();
    expect(doc.couple.names).toEqual(["Lucía", "Tomás"]);
    expect(doc.lang).toBe("es");
    expect(doc.event.timezone).toBe("Europe/Madrid");
    expect(doc.greeting.text).toBe("");
    expect(doc.calendar.durationHours).toBe(6);
    expect(doc.sections[0]).toEqual({ id: "hero", enabled: true });
  });

  it("recorta nombres y exige 1–40 caracteres (AT-02, BL-17)", () => {
    expect(createInvitationDoc({ names: ["  Lucía ", "Tomás"] }).couple.names[0]).toBe("Lucía");
    expect(() => createInvitationDoc({ names: ["Lucía", "   "] })).toThrow();
    expect(() => createInvitationDoc({ names: ["x".repeat(41), "Tomás"] })).toThrow();
    expect(createInvitationDoc({ names: ["x".repeat(40), "Tomás"] }).couple.names[0]).toHaveLength(40);
  });

  it("es independiente de la plantilla: el doc no tiene campo de plantilla (AT-05)", () => {
    expect(Object.keys(base())).not.toContain("templateId");
  });

  it("rechaza URLs que no son https", () => {
    const doc = { ...base(), music: { source: "youtube", youtubeUrl: "http://youtube.com/x", autoplay: false } };
    expect(invitationDocSchema.safeParse(doc).success).toBe(false);
    const ok = { ...base(), music: { source: "youtube", youtubeUrl: "https://youtu.be/dQw4w9WgXcQ", autoplay: false } };
    expect(invitationDocSchema.safeParse(ok).success).toBe(true);
    const js = { ...base(), dresscode: { ...base().dresscode, inspirationUrl: "javascript:alert(1)" } };
    expect(invitationDocSchema.safeParse(js).success).toBe(false);
  });

  it("valida colores hex", () => {
    const doc = { ...base(), theme: { ...base().theme, colors: { titles: "#1F3A5F" } } };
    expect(invitationDocSchema.safeParse(doc).success).toBe(true);
    const bad = { ...base(), theme: { ...base().theme, colors: { titles: "red" } } };
    expect(invitationDocSchema.safeParse(bad).success).toBe(false);
  });

  it(`limita las preguntas propias a ${MAX_CUSTOM_QUESTIONS} (BL-7, AT-19)`, () => {
    const q = (i: number, kind: "question" | "notice") => ({ id: `q${i}`, kind, label: `P${i}` });
    const six = Array.from({ length: 6 }, (_, i) => q(i, "question"));
    const withNotices = [...six, q(10, "notice"), q(11, "notice")];
    expect(invitationDocSchema.safeParse({ ...base(), rsvp: { ...base().rsvp, questions: withNotices } }).success).toBe(true);
    const seven = [...six, q(7, "question")];
    expect(invitationDocSchema.safeParse({ ...base(), rsvp: { ...base().rsvp, questions: seven } }).success).toBe(false);
  });

  it("valida WhatsApp en E.164 y email de notificación", () => {
    const ok = { ...base(), rsvp: { ...base().rsvp, whatsappNumber: "+34600000000", notifyEmail: "a@b.co" } };
    expect(invitationDocSchema.safeParse(ok).success).toBe(true);
    const bad = { ...base(), rsvp: { ...base().rsvp, whatsappNumber: "600000000" } };
    expect(invitationDocSchema.safeParse(bad).success).toBe(false);
  });

  it("solo admite duraciones de agenda permitidas", () => {
    const bad = { ...base(), calendar: { ...base().calendar, durationHours: 9 } };
    expect(invitationDocSchema.safeParse(bad).success).toBe(false);
  });

  it("rechaza horas inválidas y zonas desconocidas", () => {
    expect(invitationDocSchema.safeParse({ ...base(), event: { ...base().event, time: "25:00" } }).success).toBe(false);
    expect(invitationDocSchema.safeParse({ ...base(), event: { ...base().event, timezone: "X/Y" } }).success).toBe(false);
  });
});

describe("validateDocForSave (C-4)", () => {
  it("acepta un documento con fecha en rango", () => {
    expect(validateDocForSave(base(), NOW).success).toBe(true);
  });

  it("acepta un documento sin fecha ('Todavía no tenemos fecha')", () => {
    const doc = createInvitationDoc({ names: ["Lucía", "Tomás"] });
    expect(validateDocForSave(doc, NOW).success).toBe(true);
  });

  it("rechaza el año 0027 con un error en event.date", () => {
    const doc = { ...base(), event: { ...base().event, date: "0027-06-26" } };
    const r = validateDocForSave(doc, NOW);
    expect(r.success).toBe(false);
    if (!r.success) {
      expect(r.error.issues[0]?.path).toEqual(["event", "date"]);
      expect(r.error.issues[0]?.message).toBe("date_too_early");
    }
  });

  it("propaga errores de esquema", () => {
    expect(validateDocForSave({ foo: 1 }, NOW).success).toBe(false);
  });
});
