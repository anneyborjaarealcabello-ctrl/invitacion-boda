import { createInvitationDoc } from "@inv/template-engine";
import { describe, expect, it } from "vitest";
import {
  buildDoc,
  canReach,
  initialWizardState,
  validateStep,
  wizardReducer,
  type WizardAction,
  type WizardState,
} from "./wizard";

const NOW = new Date("2026-10-19T12:00:00Z");
const REF = "00000000-0000-4000-8000-000000000001";
const start = () => initialWizardState({ timezone: "Europe/Madrid", clientRef: REF });
const run = (s: WizardState, ...actions: WizardAction[]) => actions.reduce(wizardReducer, s);

describe("wizard · nombres (AT-01, AT-02)", () => {
  it("no avanza con el segundo nombre vacío", () => {
    const s = run(start(), { type: "setName", index: 0, value: "Lucía" }, { type: "next", now: NOW });
    expect(s.step).toBe("names");
    expect(validateStep(s, "names")).toEqual({ name1: "required" });
  });

  it("solo espacios cuenta como vacío", () => {
    const s = run(start(), { type: "setName", index: 0, value: "   " }, { type: "setName", index: 1, value: "Tomás" });
    expect(validateStep(s, "names")).toEqual({ name0: "required" });
  });

  it("limita cada nombre a 40 caracteres", () => {
    const s = run(start(), { type: "setName", index: 0, value: "x".repeat(41) });
    expect(s.names[0]).toHaveLength(40);
  });

  it("con ambos nombres avanza a la fecha", () => {
    const s = run(
      start(),
      { type: "setName", index: 0, value: "Lucía" },
      { type: "setName", index: 1, value: "Tomás" },
      { type: "next", now: NOW },
    );
    expect(s.step).toBe("date");
  });
});

describe("wizard · fecha (AT-03, C-4)", () => {
  const atDate = () =>
    run(start(), { type: "setName", index: 0, value: "Lucía" }, { type: "setName", index: 1, value: "Tomás" }, { type: "next", now: NOW });

  it("exige fecha o 'Todavía no tenemos fecha'", () => {
    expect(validateStep(atDate(), "date", NOW)).toEqual({ date: "required" });
    const s = run(atDate(), { type: "setNoDate", value: true }, { type: "next", now: NOW });
    expect(s.step).toBe("style");
  });

  it("rechaza el año 0027 y no avanza", () => {
    const s = run(atDate(), { type: "setDate", value: "0027-06-26" }, { type: "next", now: NOW });
    expect(s.step).toBe("date");
    expect(validateStep(s, "date", NOW)).toEqual({ date: "date_too_early" });
  });

  it("acepta 18/09/2027 y lo lleva al documento", () => {
    const s = run(atDate(), { type: "setDate", value: "2027-09-18" }, { type: "next", now: NOW });
    expect(s.step).toBe("style");
    expect(buildDoc(s, "es").event.date).toBe("2027-09-18");
  });

  it("elegir una fecha desmarca 'sin fecha' y viceversa", () => {
    let s = run(atDate(), { type: "setNoDate", value: true });
    s = run(s, { type: "setDate", value: "2027-09-18" });
    expect(s.noDate).toBe(false);
    s = run(s, { type: "setNoDate", value: true });
    expect(s.date).toBe("");
  });

  it("valida la zona horaria IANA", () => {
    const s = run(atDate(), { type: "setNoDate", value: true }, { type: "setTimezone", value: "X/Y" });
    expect(validateStep(s, "date", NOW)).toEqual({ timezone: "timezone" });
    expect(initialWizardState({ timezone: "Inválida", clientRef: REF }).timezone).toBe("Europe/Madrid");
  });
});

describe("wizard · estilo y navegación", () => {
  const ready = () =>
    run(
      start(),
      { type: "setName", index: 0, value: "Lucía" },
      { type: "setName", index: 1, value: "Tomás" },
      { type: "next", now: NOW },
      { type: "setNoDate", value: true },
      { type: "next", now: NOW },
    );

  it("solo acepta combinaciones del catálogo", () => {
    const s = run(ready(), { type: "selectStyle", templateId: "dev-noche", paletteId: "negro" });
    expect([s.templateId, s.paletteId]).toEqual(["dev-noche", "negro"]);
    const t = run(s, { type: "selectStyle", templateId: "dev-noche", paletteId: "rosa" });
    expect(t).toBe(s);
  });

  it("cambiar de estilo no modifica el documento (RF-03, AT-05)", () => {
    const a = ready();
    const b = run(a, { type: "selectStyle", templateId: "dev-salvia", paletteId: "terracota" });
    expect(buildDoc(b, "es")).toEqual(buildDoc(a, "es"));
  });

  it("atrás y adelante; no se puede saltar a un paso con pasos previos inválidos", () => {
    const s = run(ready(), { type: "back" });
    expect(s.step).toBe("date");
    expect(run(start(), { type: "goTo", step: "style" }).step).toBe("names");
    expect(canReach(ready(), "save")).toBe(true);
    expect(run(start(), { type: "back" }).step).toBe("names");
  });

  it("'Empezar de nuevo' descarta todo salvo los nombres (AT-11)", () => {
    const s = run(ready(), { type: "selectStyle", templateId: "dev-noche", paletteId: "azul" }, { type: "startOver", clientRef: REF });
    expect(s.step).toBe("names");
    expect(s.names).toEqual(["Lucía", "Tomás"]);
    expect(s.noDate).toBe(false);
    expect(s.templateId).toBe("dev-aurora");
  });
});

describe("wizard · documento", () => {
  it("recorta los nombres y usa el idioma", () => {
    const s = run(start(), { type: "setName", index: 0, value: " Lucía " }, { type: "setName", index: 1, value: "Tomás" });
    const doc = buildDoc({ ...s, noDate: true }, "en");
    expect(doc.couple.names).toEqual(["Lucía", "Tomás"]);
    expect(doc.lang).toBe("en");
  });

  it("con documento del servidor conserva el resto del contenido", () => {
    const base = createInvitationDoc({ names: ["Ana", "Juan"], date: "2027-05-01" });
    base.greeting.text = "Los esperamos con alegría";
    const s = run(start(), {
      type: "loadServer",
      doc: base,
      templateId: "dev-litoral",
      paletteId: "arena",
      server: { slug: "ana-y-juan", version: 3 },
    });
    expect(s.step).toBe("style");
    expect(s.names).toEqual(["Ana", "Juan"]);
    const edited = run(s, { type: "setName", index: 0, value: "Ana María" });
    const doc = buildDoc(edited, "es");
    expect(doc.couple.names).toEqual(["Ana María", "Juan"]);
    expect(doc.greeting.text).toBe("Los esperamos con alegría");
    expect(run(edited, { type: "saved", server: { slug: "ana-y-juan", version: 4 } }).server?.version).toBe(4);
  });
});
