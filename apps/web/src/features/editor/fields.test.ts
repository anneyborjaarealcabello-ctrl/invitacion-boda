import { FORMATTABLE_FIELDS, createInvitationDoc, invitationDocSchema, type InvitationDoc } from "@inv/template-engine";
import { TEMPLATES } from "@inv/templates";
import { InvitationView } from "@inv/templates/render";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { CONTENT_SHEETS, FIELDS, fieldDef, fieldForServerError, getAt, setAt, sheetForSection } from "./fields";

/** Documento con todos los campos pintables rellenos y todas las secciones visibles (para que todos se pinten). */
function fullDoc(): InvitationDoc {
  const d = createInvitationDoc({ names: ["Lucía", "Tomás"], date: "2027-09-18", time: "18:00" });
  return invitationDocSchema.parse({
    ...d,
    hero: { tagline: "Nos casamos", dateText: "18.09.27", place: "Sevilla", photo: { id: "p", url: "/uploads/a.webp" } },
    ceremony: { title: "Ceremonia", time: "17:00", venue: "Capilla", address: "Calle 1", note: "Puntuales" },
    party: { title: "Fiesta", time: "19:00", venue: "Finca", address: "Camino 2", note: "Hasta tarde" },
    schedule: { title: "Programa", items: [{ id: "a", time: "17:00", label: "Ceremonia" }] },
    gallery: { title: "Galería", photos: [{ id: "g", url: "/uploads/g.webp", alt: "Los dos" }] },
    footer: { text: "Con cariño" },
    sections: d.sections.map((s) => ({ ...s, enabled: true })),
  });
}

/** `data-field` pintados dentro de las secciones editables en esta fase. */
function renderedFields(templateId: string, paletteId: string): Set<string> {
  const out = renderToStaticMarkup(createElement(InvitationView, { doc: fullDoc(), templateId, paletteId, mode: "full", embedded: true }));
  const found = new Set<string>();
  for (const id of CONTENT_SHEETS) {
    const tag = id === "hero" ? "header" : id === "footer" ? "footer" : "section";
    const block = out.match(new RegExp(`<${tag} data-section="${id}"[\\s\\S]*?</${tag}>`))?.[0] ?? "";
    for (const m of block.matchAll(/data-field="([^"]+)"/g)) found.add(m[1] as string);
  }
  return found;
}

describe("registro de campos ↔ renderizador (§5)", () => {
  it.each(TEMPLATES.flatMap((t) => t.palettes.map((p) => [t.id, p.id])))("%s/%s: todo campo pintado tiene entrada y viceversa", (t, p) => {
    const rendered = renderedFields(t, p);
    for (const path of rendered) expect(fieldDef(path), `sin registro: ${path}`).toBeDefined();
    for (const f of FIELDS.filter((x) => x.rendered)) expect(rendered.has(f.path), `no pintado: ${f.path}`).toBe(true);
  });

  it("las claves de formato del registro existen en la lista blanca del motor", () => {
    for (const f of FIELDS) if (f.format) expect(FORMATTABLE_FIELDS).toContain(f.format);
  });

  it("toda ruta del registro existe en el documento", () => {
    const d = fullDoc();
    for (const f of FIELDS) expect(getAt(d, f.path), f.path).not.toBeUndefined();
  });

  it("toda etiqueta del registro tiene texto en es y en (también las pistas)", async () => {
    const [es, en] = await Promise.all([import("@/messages/es.json"), import("@/messages/en.json")]);
    for (const m of [es.default, en.default] as unknown as { editor: { fields: Record<string, string> } }[]) {
      for (const f of FIELDS) expect(m.editor.fields[f.label], f.label).toBeTruthy();
      for (const f of FIELDS) if (f.hint) expect(m.editor.fields[f.hint], f.hint).toBeTruthy();
      expect(m.editor.fields.names).toBeTruthy();
    }
  });

  it("secciones → hojas", () => {
    expect(sheetForSection("ceremony")).toBe("ceremony");
    expect(sheetForSection("countdown")).toBe("countdown"); // Fase 5 · A2
    expect(sheetForSection("footer")).toBe("footer");
    expect(sheetForSection("desconocida")).toBeNull();
  });

  it("errores del servidor → campo (prefijo más largo)", () => {
    expect(fieldForServerError("doc.ceremony.time")?.path).toBe("ceremony.time");
    expect(fieldForServerError("doc.couple.names.0")?.path).toBe("couple.names.0");
    expect(fieldForServerError("doc.schedule.items.2.time")?.path).toBe("schedule.items");
    expect(fieldForServerError("doc.event.date")?.path).toBe("event.date");
    expect(fieldForServerError("doc.gallery.photos.3.alt")?.path).toBe("gallery.photos");
    expect(fieldForServerError("doc.music.url")?.sheet).toBe("music");
    expect(fieldForServerError("doc.theme.titleFont")).toBeUndefined();
  });
});

describe("getAt / setAt inmutables", () => {
  it("escribe por ruta copiando solo los nodos de la ruta", () => {
    const d = fullDoc();
    const n = setAt(d, "couple.names.0", "LucíaX");
    expect(n.couple.names).toEqual(["LucíaX", "Tomás"]);
    expect(d.couple.names[0]).toBe("Lucía");
    expect(n.greeting).toBe(d.greeting); // se comparte lo que no cambia
    expect(Array.isArray(n.couple.names)).toBe(true);
  });

  it("sin cambio devuelve el mismo objeto", () => {
    const d = fullDoc();
    expect(setAt(d, "greeting.text", d.greeting.text)).toBe(d);
  });
});
