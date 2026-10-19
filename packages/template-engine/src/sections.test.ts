import { describe, expect, it } from "vitest";
import {
  SECTION_IDS,
  SectionRuleError,
  canMove,
  defaultSections,
  enabledSectionIds,
  moveSection,
  normalizeSections,
  setSectionEnabled,
} from "./sections";

describe("secciones (BL-1.2, BL-1.3, AT-08)", () => {
  it("las secciones por defecto empiezan por la portada encendida", () => {
    const s = defaultSections();
    expect(s[0]).toEqual({ id: "hero", enabled: true });
    expect(s.map((x) => x.id)).toEqual([...SECTION_IDS]);
  });

  it("apagar una sección la quita de las activas", () => {
    const s = setSectionEnabled(defaultSections(), "party", false);
    expect(enabledSectionIds(s)).not.toContain("party");
  });

  it("la portada no se puede apagar ni mover", () => {
    expect(() => setSectionEnabled(defaultSections(), "hero", false)).toThrow(SectionRuleError);
    expect(() => moveSection(defaultSections(), "hero", 1)).toThrow(SectionRuleError);
    expect(canMove(defaultSections(), "hero", 1)).toBe(false);
  });

  it("▲ en cuenta regresiva la coloca antes del saludo", () => {
    const s = moveSection(defaultSections(), "countdown", -1);
    const ids = s.map((x) => x.id);
    expect(ids.indexOf("countdown")).toBeLessThan(ids.indexOf("greeting"));
    expect(ids[0]).toBe("hero");
  });

  it("ninguna sección sube por encima de la portada", () => {
    expect(canMove(defaultSections(), "greeting", -1)).toBe(false);
    expect(() => moveSection(defaultSections(), "greeting", -1)).toThrow(SectionRuleError);
  });

  it("la última no baja más", () => {
    expect(canMove(defaultSections(), "rsvp", 1)).toBe(false);
    expect(() => moveSection(defaultSections(), "rsvp", 1)).toThrow(SectionRuleError);
  });

  it("normaliza: portada primera, sin duplicados ni ids desconocidos", () => {
    const { sections } = normalizeSections([
      { id: "rsvp", enabled: true },
      { id: "hero", enabled: false },
      { id: "rsvp", enabled: false },
      { id: "inexistente", enabled: true },
    ]);
    expect(sections[0]).toEqual({ id: "hero", enabled: true });
    expect(sections[1]).toEqual({ id: "rsvp", enabled: true });
    expect(sections.filter((s) => s.id === "rsvp")).toHaveLength(1);
    expect(sections.some((s) => s.id === ("inexistente" as never))).toBe(false);
  });

  it("las secciones nuevas del producto se añaden apagadas y se informan", () => {
    const { sections, added } = normalizeSections([
      { id: "hero", enabled: true },
      { id: "greeting", enabled: true },
    ]);
    expect(added).toContain("gifts");
    expect(added).not.toContain("greeting");
    expect(sections.find((s) => s.id === "gifts")?.enabled).toBe(false);
    expect(sections).toHaveLength(SECTION_IDS.length);
  });

  it("rechaza secciones desconocidas al encender/mover", () => {
    const partial = [{ id: "hero" as const, enabled: true }];
    expect(() => setSectionEnabled(partial, "party", true)).toThrow(SectionRuleError);
    expect(() => moveSection(partial, "party", 1)).toThrow(SectionRuleError);
  });
});
