import { describe, expect, it } from "vitest";
import {
  COLOR_FILTERS,
  FONTS,
  STYLE_CATEGORIES,
  TEMPLATES,
  TOKEN_NAMES,
  contrastRatio,
  defaultStyle,
  galleryOptions,
  getPalette,
  isFontId,
  isValidStyle,
  rankTemplates,
  resolveTheme,
  themeCssVars,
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

  it("ids únicos; categorías, colores y fuentes de las listas cerradas", () => {
    expect(new Set(TEMPLATES.map((t) => t.id)).size).toBe(TEMPLATES.length);
    for (const t of TEMPLATES) {
      expect(new Set(t.palettes.map((p) => p.id)).size).toBe(t.palettes.length);
      for (const c of t.categories) expect(STYLE_CATEGORIES).toContain(c);
      for (const p of t.palettes) expect(Object.keys(COLOR_FILTERS)).toContain(p.color);
      expect(isFontId(t.fonts.title) && isFontId(t.fonts.body)).toBe(true);
      expect(t.description.es && t.description.en).toBeTruthy();
    }
  });

  it("todos los tokens son #RRGGBB y están completos", () => {
    for (const t of TEMPLATES)
      for (const p of t.palettes) {
        expect(Object.keys(p.tokens).sort()).toEqual([...TOKEN_NAMES].sort());
        for (const v of Object.values(p.tokens)) expect(v).toMatch(/^#[0-9A-Fa-f]{6}$/);
      }
  });

  it("contraste AA (≥ 4,5) de texto y títulos sobre fondo y superficie (UI_UX_SPEC §8)", () => {
    for (const t of TEMPLATES)
      for (const p of t.palettes)
        for (const bg of [p.tokens.background, p.tokens.surface]) {
          expect(contrastRatio(p.tokens.text, bg), `${t.id}/${p.id} texto`).toBeGreaterThanOrEqual(4.5);
          expect(contrastRatio(p.tokens.title, bg), `${t.id}/${p.id} título`).toBeGreaterThanOrEqual(4.5);
        }
  });

  it("valida combinaciones composición + paleta", () => {
    expect(isValidStyle("dev-aurora", "rosa")).toBe(true);
    expect(isValidStyle("dev-aurora", "mar")).toBe(false);
    expect(isValidStyle("no-existe", "rosa")).toBe(false);
    expect(getPalette("dev-noche", "azul")?.name.es).toBe("Azul noche");
    const s = defaultStyle();
    expect(isValidStyle(s.templateId, s.paletteId)).toBe(true);
  });

  it("ordena primero las del estilo preferido", () => {
    expect(rankTemplates("playa")[0]?.id).toBe("dev-litoral");
    expect(rankTemplates("elegantes")[0]?.id).toBe("dev-noche");
    expect(rankTemplates(null).map((t) => t.id)).toEqual(["dev-aurora", "dev-litoral", "dev-salvia", "dev-noche"]);
  });
});

describe("opciones de galería (F-020, F-021, F-022)", () => {
  it("una tarjeta por composición × paleta", () => {
    expect(galleryOptions({})).toHaveLength(8);
  });
  it("filtra por estilo y por color, y combina ambos", () => {
    expect(galleryOptions({ category: "playa" }).map((o) => o.template.id)).toEqual(["dev-litoral", "dev-litoral"]);
    expect(galleryOptions({ color: "naranja" }).map((o) => `${o.template.id}/${o.palette.id}`)).toEqual([
      "dev-litoral/arena",
      "dev-salvia/terracota",
    ]);
    expect(galleryOptions({ category: "boho-campo", color: "naranja" })).toHaveLength(1);
    expect(galleryOptions({ category: "divertidas", color: "negro" })).toEqual([]);
  });
  it("respeta la preferencia para el orden y una lista restringida", () => {
    expect(galleryOptions({ preferred: "de-noche" })[0]?.template.id).toBe("dev-noche");
    const only = TEMPLATES.filter((t) => t.id === "dev-salvia");
    expect(galleryOptions({ list: only })).toHaveLength(2);
  });
});

describe("tema efectivo", () => {
  it("aplica la paleta y las fuentes de la composición", () => {
    const t = resolveTheme("dev-noche", "azul")!;
    expect(t.tokens.background).toBe("#141B2D");
    expect(t.fonts).toEqual({ title: "cinzel", body: "eb-garamond" });
    expect(themeCssVars(t)["--inv-font-title"]).toBe(FONTS.cinzel.stack);
  });

  it("acepta overrides válidos del documento y descarta los inválidos", () => {
    const t = resolveTheme("dev-aurora", "rosa", {
      colors: { title: "#1F3A5F", text: "red", accent: "#123", "--inv-bg": "#000000", background: "#FFFFFF;}" },
      titleFont: "lato",
      bodyFont: "Comic Sans; } body { display:none",
    })!;
    expect(t.tokens.title).toBe("#1F3A5F");
    expect(t.tokens.text).toBe("#3F2E31");
    expect(t.tokens.accent).toBe("#C98B97");
    expect(t.tokens.background).toBe("#FBF4F2");
    expect(t.fonts).toEqual({ title: "lato", body: "cormorant-garamond" });
    expect(Object.values(themeCssVars(t)).join("")).not.toMatch(/display:none|Comic/);
  });

  it("estilo inexistente ⇒ null", () => {
    expect(resolveTheme("dev-aurora", "mar")).toBeNull();
  });

  it("contraste: blanco/negro = 21", () => {
    expect(contrastRatio("#FFFFFF", "#000000")).toBeCloseTo(21, 5);
  });
});
