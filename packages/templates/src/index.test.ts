import { describe, expect, it } from "vitest";
import {
  STYLE_CATEGORIES,
  TEMPLATES,
  contrastRatio,
  defaultStyle,
  getPalette,
  isValidStyle,
  rankTemplates,
} from "./index";

describe("catálogo provisional (D-6)", () => {
  it("4 composiciones × 2 paletas, todas marcadas como desarrollo", () => {
    expect(TEMPLATES).toHaveLength(4);
    for (const t of TEMPLATES) {
      expect(t.palettes).toHaveLength(2);
      expect(t.isDevData).toBe(true);
      expect(t.id.startsWith("dev-")).toBe(true);
    }
  });

  it("ids únicos y categorías válidas", () => {
    expect(new Set(TEMPLATES.map((t) => t.id)).size).toBe(TEMPLATES.length);
    for (const t of TEMPLATES) {
      expect(new Set(t.palettes.map((p) => p.id)).size).toBe(t.palettes.length);
      for (const c of t.categories) expect(STYLE_CATEGORIES).toContain(c);
    }
  });

  it("todos los tokens son #RRGGBB", () => {
    for (const t of TEMPLATES)
      for (const p of t.palettes)
        for (const v of Object.values(p.tokens)) expect(v).toMatch(/^#[0-9A-Fa-f]{6}$/);
  });

  it("contraste AA (≥ 4,5) de texto y títulos sobre el fondo (UI_UX_SPEC §8)", () => {
    for (const t of TEMPLATES)
      for (const p of t.palettes) {
        expect(contrastRatio(p.tokens.text, p.tokens.background), `${t.id}/${p.id} texto`).toBeGreaterThanOrEqual(4.5);
        expect(contrastRatio(p.tokens.title, p.tokens.background), `${t.id}/${p.id} título`).toBeGreaterThanOrEqual(4.5);
      }
  });

  it("valida combinaciones composición + paleta", () => {
    expect(isValidStyle("dev-aurora", "rosa")).toBe(true);
    expect(isValidStyle("dev-aurora", "mar")).toBe(false);
    expect(isValidStyle("no-existe", "rosa")).toBe(false);
    expect(getPalette("dev-noche", "azul")?.name.es).toBe("Azul noche");
  });

  it("estilo por defecto válido", () => {
    const s = defaultStyle();
    expect(isValidStyle(s.templateId, s.paletteId)).toBe(true);
  });

  it("ordena primero las del estilo preferido", () => {
    expect(rankTemplates("playa")[0]?.id).toBe("dev-litoral");
    expect(rankTemplates("elegantes")[0]?.id).toBe("dev-noche");
    expect(rankTemplates(null).map((t) => t.id)).toEqual(["dev-aurora", "dev-litoral", "dev-salvia", "dev-noche"]);
  });

  it("contraste: blanco/negro = 21", () => {
    expect(contrastRatio("#FFFFFF", "#000000")).toBeCloseTo(21, 5);
  });
});
