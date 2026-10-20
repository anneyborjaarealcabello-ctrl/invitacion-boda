import { createInvitationDoc } from "@inv/template-engine";
import { TEMPLATES } from "@inv/templates";
import { describe, expect, it } from "vitest";
import { setAt } from "./fields";
import { editorReducer, initEditorState, sectionsAfter, sheetIsDirty, snapshotEquals, visibleSnapshot, withNormalizedSections, withStyle, type EditorAction, type EditorState, type Snapshot } from "./state";

const base = (): Snapshot => ({
  doc: createInvitationDoc({ names: ["Lucía", "Tomás"], date: "2027-09-18" }),
  templateId: "dev-aurora",
  paletteId: "rosa",
});
const run = (state: EditorState, ...actions: EditorAction[]) => actions.reduce(editorReducer, state);

describe("editor · hojas (T-3)", () => {
  it("AT-06/AT-07: aplicar crea un paso; deshacer y rehacer", () => {
    let s = run(initEditorState(base()), { type: "openSheet", id: "hero", focusField: "couple.names.0" });
    expect(s.sheet?.focusField).toBe("couple.names.0");
    s = run(s, { type: "setField", path: "couple.names.0", value: "LucíaX" });
    expect(visibleSnapshot(s).doc.couple.names[0]).toBe("LucíaX"); // la vista muestra la copia
    expect(s.history.present.doc.couple.names[0]).toBe("Lucía"); // aún no aplicado
    s = run(s, { type: "applySheet" });
    expect(s.sheet).toBeNull();
    expect(s.history.past).toHaveLength(1);
    expect(run(s, { type: "undo" }).history.present.doc.couple.names[0]).toBe("Lucía");
    expect(run(s, { type: "undo" }, { type: "redo" }).history.present.doc.couple.names[0]).toBe("LucíaX");
  });

  it("cancelar no modifica el documento ni el historial", () => {
    const s0 = initEditorState(base());
    const s = run(s0, { type: "openSheet", id: "greeting" }, { type: "setField", path: "greeting.text", value: "Hola" }, { type: "cancelSheet" });
    expect(s.history).toBe(s0.history);
    expect(visibleSnapshot(s).doc.greeting.text).toBe("");
  });

  it("aplicar sin cambios (o volviendo al valor original) no añade paso", () => {
    const s0 = initEditorState(base());
    const s = run(
      s0,
      { type: "openSheet", id: "greeting" },
      { type: "setField", path: "greeting.text", value: "Hola" },
      { type: "setField", path: "greeting.text", value: "" },
      { type: "applySheet" },
    );
    expect(s.history).toBe(s0.history);
  });

  it("la vista nunca muestra colores sin contraste suficiente (muestra los aplicados)", () => {
    let s = run(initEditorState(base()), { type: "openSheet", id: "colors" }, { type: "setField", path: "theme.colors", value: { title: "#FBF4F2" } });
    expect(visibleSnapshot(s).doc.theme.colors).toEqual({});
    s = run(s, { type: "setField", path: "theme.colors", value: { title: "#1F3A5F" } });
    expect(visibleSnapshot(s).doc.theme.colors).toEqual({ title: "#1F3A5F" });
  });

  it("detecta cambios sin aplicar en la hoja", () => {
    let s = run(initEditorState(base()), { type: "openSheet", id: "greeting" });
    expect(sheetIsDirty(s)).toBe(false);
    s = run(s, { type: "setField", path: "greeting.title", value: "¡Hola!" });
    expect(sheetIsDirty(s)).toBe(true);
  });

  it("deshacer/rehacer no actúan con una hoja abierta; setField sin hoja se ignora", () => {
    const s1 = run(initEditorState(base()), { type: "openSheet", id: "greeting" }, { type: "setField", path: "greeting.text", value: "A" }, { type: "applySheet" });
    const open = run(s1, { type: "openSheet", id: "greeting" });
    expect(run(open, { type: "undo" })).toBe(open);
    expect(run(open, { type: "redo" })).toBe(open);
    expect(run(s1, { type: "setField", path: "greeting.text", value: "B" })).toBe(s1);
    expect(run(s1, { type: "applySheet" })).toBe(s1);
    expect(run(s1, { type: "cancelSheet" })).toBe(s1);
  });

  it("deshacer tras guardar vuelve a dejar cambios (el historial no se vacía al guardar)", () => {
    const s = run(initEditorState(base()), { type: "openSheet", id: "greeting" }, { type: "setField", path: "greeting.text", value: "A" }, { type: "applySheet" });
    const saved = s.history.present;
    const undone = run(s, { type: "undo" });
    expect(snapshotEquals(undone.history.present, saved)).toBe(false);
  });

  it("adopt (versión de otro dispositivo) es un paso: deshacer recupera la de este dispositivo", () => {
    const mine = run(initEditorState(base()), { type: "openSheet", id: "greeting" }, { type: "setField", path: "greeting.text", value: "Mío" }, { type: "applySheet" });
    const other: Snapshot = { ...base(), doc: setAt(base().doc, "greeting.text", "Del otro") };
    const s = run(mine, { type: "openSheet", id: "hero" }, { type: "adopt", snapshot: other });
    expect(s.sheet).toBeNull();
    expect(s.history.present.doc.greeting.text).toBe("Del otro");
    expect(run(s, { type: "undo" }).history.present.doc.greeting.text).toBe("Mío");
  });

  it("replace (cargar del servidor) reinicia el historial", () => {
    const s = run(initEditorState(base()), { type: "openSheet", id: "greeting" }, { type: "setField", path: "greeting.text", value: "A" }, { type: "applySheet" });
    const r = run(s, { type: "replace", snapshot: base() });
    expect(r.history.past).toHaveLength(0);
    expect(r.sheet).toBeNull();
  });
});

describe("editor · cambio de plantilla (AT-05, condición 10)", () => {
  it("cambiar de plantilla en todo el catálogo conserva el contenido", () => {
    const s0 = base();
    s0.doc = setAt(s0.doc, "greeting.text", "Los esperamos con alegría");
    s0.doc = setAt(s0.doc, "ceremony.venue", "Capilla");
    s0.doc = setAt(s0.doc, "textStyles", { "greeting.text": { bold: true } });
    for (const t of TEMPLATES)
      for (const p of t.palettes) {
        const { snapshot } = withStyle(s0, t.id, p.id);
        expect({ ...snapshot.doc }).toEqual(s0.doc);
        expect([snapshot.templateId, snapshot.paletteId]).toEqual([t.id, p.id]);
      }
  });

  it("deshacer vuelve a la plantilla anterior", () => {
    const s = run(initEditorState(base()), { type: "setStyle", templateId: "dev-noche", paletteId: "azul" });
    expect(s.history.present.templateId).toBe("dev-noche");
    expect(run(s, { type: "undo" }).history.present.templateId).toBe("dev-aurora");
  });

  it("colores propios ilegibles con el nuevo diseño ⇒ se restauran con aviso; deshacer los recupera", () => {
    const dark: Snapshot = { ...base(), templateId: "dev-noche", paletteId: "azul" };
    dark.doc = setAt(dark.doc, "theme.colors", { title: "#F5F0E6" }); // claro: legible solo sobre fondo oscuro
    let s = run(initEditorState(dark), { type: "setStyle", templateId: "dev-aurora", paletteId: "rosa" });
    expect(s.history.present.doc.theme.colors).toEqual({});
    expect(s.notice).toBe("colorsReset");
    s = run(s, { type: "undo" });
    expect(s.history.present.doc.theme.colors).toEqual({ title: "#F5F0E6" });
    expect(s.notice).toBeNull();
  });

  it("colores propios legibles con el nuevo diseño ⇒ se conservan", () => {
    const s0 = base();
    s0.doc = setAt(s0.doc, "theme.colors", { title: "#1F3A5F" });
    const { snapshot, colorsReset } = withStyle(s0, "dev-salvia", "salvia");
    expect(colorsReset).toBe(false);
    expect(snapshot.doc.theme.colors).toEqual({ title: "#1F3A5F" });
  });

  it("en la hoja Diseño, probar varios diseños parte siempre de los colores aplicados", () => {
    const dark: Snapshot = { ...base(), templateId: "dev-noche", paletteId: "azul" };
    dark.doc = setAt(dark.doc, "theme.colors", { title: "#F5F0E6" });
    let s = run(initEditorState(dark), { type: "openSheet", id: "design" }, { type: "setDraftStyle", templateId: "dev-aurora", paletteId: "rosa" });
    expect(s.sheet?.colorsReset).toBe(true);
    s = run(s, { type: "setDraftStyle", templateId: "dev-noche", paletteId: "negro" });
    expect(s.sheet?.draft.doc.theme.colors).toEqual({ title: "#F5F0E6" });
    expect(s.sheet?.colorsReset).toBe(false);
    s = run(s, { type: "setDraftStyle", templateId: "dev-aurora", paletteId: "rosa" }, { type: "applySheet" });
    expect(s.notice).toBe("colorsReset");
    expect(run(s, { type: "dismissNotice" }).notice).toBeNull();
  });
});

describe("editor · panel de secciones (Fase 5 · A2)", () => {
  const ids = (s: EditorState) => s.history.present.doc.sections.map((x) => x.id);
  const enabled = (s: EditorState, id: string) => s.history.present.doc.sections.find((x) => x.id === id)?.enabled;

  it("ocultar y mostrar: un paso de historial cada uno, sin borrar el contenido (F5-5)", () => {
    const s0 = initEditorState({ ...base(), doc: setAt(base().doc, "greeting.text", "Hola a todos") });
    const s1 = run(s0, { type: "setSectionEnabled", id: "greeting", enabled: false });
    expect(enabled(s1, "greeting")).toBe(false);
    expect(s1.history.present.doc.greeting.text).toBe("Hola a todos");
    expect(s1.history.past).toHaveLength(1);
    const s2 = run(s1, { type: "setSectionEnabled", id: "greeting", enabled: true });
    expect(enabled(s2, "greeting")).toBe(true);
    expect(run(s1, { type: "undo" }).history.present.doc.sections).toEqual(s0.history.present.doc.sections);
  });

  it("mover con flechas y a una posición; la portada no se mueve ni se oculta", () => {
    const s0 = initEditorState(base());
    const up = run(s0, { type: "moveSection", id: "party", direction: -1 });
    expect(ids(up).indexOf("party")).toBe(ids(s0).indexOf("party") - 1);
    const to = run(s0, { type: "moveSectionTo", id: "rsvp", index: 1 });
    expect(ids(to)[0]).toBe("hero");
    expect(ids(to)[1]).toBe("rsvp");
    expect(run(s0, { type: "moveSectionTo", id: "rsvp", index: 0 }).history.present.doc.sections[0]?.id).toBe("hero");
    expect(run(s0, { type: "setSectionEnabled", id: "hero", enabled: false })).toBe(s0);
    expect(run(s0, { type: "moveSection", id: "greeting", direction: -1 })).toBe(s0); // no sube por encima de la portada
  });

  it("con una hoja abierta las acciones del panel no hacen nada", () => {
    const s = run(initEditorState(base()), { type: "openSheet", id: "greeting" });
    expect(run(s, { type: "setSectionEnabled", id: "greeting", enabled: false })).toBe(s);
    expect(run(s, { type: "moveSection", id: "party", direction: 1 })).toBe(s);
  });

  it("sectionsAfter: sin cambio o fuera de rango ⇒ null", () => {
    const sections = base().doc.sections;
    const last = sections.at(-1)?.id as Parameters<typeof sectionsAfter>[1]["id"];
    expect(sectionsAfter(sections, { type: "moveSection", id: last, direction: 1 })).toBeNull();
    expect(sectionsAfter(sections, { type: "moveSectionTo", id: "greeting", index: 1 })).toBeNull();
  });

  it("borradores anteriores: se añaden al final y ocultas las secciones que falten (compatibilidad)", () => {
    const old = base();
    const legacy = { ...old, doc: { ...old.doc, sections: old.doc.sections.filter((s) => s.id !== "dresscode" && s.id !== "calendar") } };
    const { snapshot, added } = withNormalizedSections(legacy);
    expect(added).toEqual(["dresscode", "calendar"]);
    expect(snapshot.doc.sections.slice(-2)).toEqual([
      { id: "dresscode", enabled: false },
      { id: "calendar", enabled: false },
    ]);
    // Ya completo ⇒ el mismo objeto (no provoca guardados)
    expect(withNormalizedSections(snapshot).snapshot).toBe(snapshot);
  });
});
