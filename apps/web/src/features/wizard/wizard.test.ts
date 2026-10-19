import { createInvitationDoc } from "@inv/template-engine";
import { describe, expect, it } from "vitest";
import {
  buildDoc,
  canReach,
  initialWizardState,
  isColorFilter,
  previewDoc,
  progressIndex,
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

describe("wizard · estilo, propuesta y galería (F-013, F-014, F-020…F-022)", () => {
  const atStyle = () =>
    run(
      start(),
      { type: "setName", index: 0, value: "Lucía" },
      { type: "setName", index: 1, value: "Tomás" },
      { type: "next", now: NOW },
      { type: "setNoDate", value: true },
      { type: "next", now: NOW },
    );

  it("el estilo preferido es opcional y lleva a la propuesta", () => {
    expect(validateStep(atStyle(), "style")).toEqual({});
    const s = run(atStyle(), { type: "setCategory", value: "playa" }, { type: "next", now: NOW });
    expect(s.step).toBe("reveal");
    expect(s.category).toBe("playa");
  });

  it("cambiar la preferencia reinicia las propuestas", () => {
    const s = run(atStyle(), { type: "revealNext", count: 8 }, { type: "setCategory", value: "elegantes" });
    expect(s.revealIndex).toBe(0);
  });

  it("'Quiero ver otro' recorre las propuestas en ciclo", () => {
    let s = run(atStyle(), { type: "next" });
    s = run(s, { type: "revealNext", count: 3 }, { type: "revealNext", count: 3 });
    expect(s.revealIndex).toBe(2);
    expect(run(s, { type: "revealNext", count: 3 }).revealIndex).toBe(0);
    expect(run(s, { type: "revealNext", count: 0 })).toBe(s);
  });

  it("'Me gusta' / 'Elegir' fija el diseño y pasa a guardar; solo combinaciones del catálogo", () => {
    const s = run(atStyle(), { type: "next" }, { type: "choose", templateId: "dev-noche", paletteId: "negro" });
    expect([s.step, s.templateId, s.paletteId]).toEqual(["save", "dev-noche", "negro"]);
    const bad = run(atStyle(), { type: "choose", templateId: "dev-noche", paletteId: "rosa" });
    expect(bad.templateId).toBe("dev-aurora");
    expect(bad.step).toBe("style");
  });

  it("no se puede elegir sin nombres válidos (no salta pasos)", () => {
    const s = run(start(), { type: "choose", templateId: "dev-noche", paletteId: "negro" });
    expect(s.step).toBe("names");
  });

  it("filtros de galería por estilo y color", () => {
    const s = run(atStyle(), { type: "setGalleryCategory", value: "playa" }, { type: "setGalleryColor", value: "naranja" });
    expect([s.galleryCategory, s.galleryColor]).toEqual(["playa", "naranja"]);
    expect(isColorFilter("naranja")).toBe(true);
    expect(isColorFilter("fucsia")).toBe(false);
  });

  it("cambiar de estilo no modifica el documento (RF-03, AT-05)", () => {
    const a = atStyle();
    const b = run(a, { type: "selectStyle", templateId: "dev-salvia", paletteId: "terracota" });
    expect(buildDoc(b, "es")).toEqual(buildDoc(a, "es"));
  });

  it("navegación: atrás desde guardar vuelve a la galería; no se salta a pasos inválidos", () => {
    const saved = run(atStyle(), { type: "next" }, { type: "choose", templateId: "dev-aurora", paletteId: "rosa" });
    expect(run(saved, { type: "back" }).step).toBe("gallery");
    expect(run(saved, { type: "back" }, { type: "back" }).step).toBe("reveal");
    expect(run(start(), { type: "goTo", step: "gallery" }).step).toBe("names");
    expect(canReach(atStyle(), "save")).toBe(true);
    expect(run(start(), { type: "back" }).step).toBe("names");
  });

  it("indicador de progreso: propuesta y galería son el mismo paso", () => {
    expect(["names", "date", "style", "reveal", "gallery", "save"].map((s) => progressIndex(s as never))).toEqual([0, 1, 2, 3, 3, 4]);
  });

  it("'Empezar de nuevo' descarta todo salvo los nombres (AT-11)", () => {
    const s = run(atStyle(), { type: "choose", templateId: "dev-noche", paletteId: "azul" }, { type: "startOver", clientRef: REF });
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

  it("vista previa tolerante a nombres vacíos y fecha inválida mientras se editan (F-028)", () => {
    const s = run(start(), { type: "setName", index: 0, value: "Lucía" }, { type: "setDate", value: "0027-01-01" });
    const doc = previewDoc(s, "es");
    expect(doc.couple.names).toEqual(["Lucía", "…"]);
    expect(doc.event.date).toBeNull();
    expect(previewDoc({ ...s, date: "2027-09-18" }, "es").event.date).toBe("2027-09-18");
  });

  it("con documento del servidor conserva el resto del contenido y se retoma en la galería", () => {
    const base = createInvitationDoc({ names: ["Ana", "Juan"], date: "2027-05-01" });
    base.greeting.text = "Los esperamos con alegría";
    const s = run(start(), {
      type: "loadServer",
      doc: base,
      templateId: "dev-litoral",
      paletteId: "arena",
      server: { slug: "ana-y-juan", version: 3 },
    });
    expect(s.step).toBe("gallery");
    expect(s.names).toEqual(["Ana", "Juan"]);
    const edited = run(s, { type: "setName", index: 0, value: "Ana María" });
    const doc = buildDoc(edited, "es");
    expect(doc.couple.names).toEqual(["Ana María", "Juan"]);
    expect(doc.greeting.text).toBe("Los esperamos con alegría");
    expect(run(edited, { type: "saved", server: { slug: "ana-y-juan", version: 4 } }).server?.version).toBe(4);
  });
});
