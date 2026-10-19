/**
 * Catálogo de plantillas.
 *
 * ⚠ CATÁLOGO PROVISIONAL DE DESARROLLO (D-6 abierta): 4 composiciones × 2 paletas.
 * No son diseños definitivos ni usan arte propietario: solo definen tokens (colores y fuentes
 * OFL de Google Fonts) para poder construir y probar el flujo. Todas llevan `isDevData: true`
 * y el prefijo `dev-`; se sustituirán por el catálogo aprobado.
 *
 * Todas las plantillas consumen el mismo InvitationDoc (RF-03): elegir composición o paleta
 * nunca modifica el documento.
 */

export const STYLE_CATEGORIES = [
  "romanticas",
  "elegantes",
  "playa",
  "boho-campo",
  "clasicas-florales",
  "de-noche",
  "divertidas",
  "originales",
] as const;
export type StyleCategory = (typeof STYLE_CATEGORIES)[number];

export interface PaletteTokens {
  background: string;
  surface: string;
  title: string;
  text: string;
  accent: string;
}

export interface Palette {
  id: string;
  name: { es: string; en: string };
  tokens: PaletteTokens;
}

export interface TemplateManifest {
  id: string;
  name: { es: string; en: string };
  categories: StyleCategory[];
  /** Filtros de color del catálogo (F-022). */
  colors: string[];
  sortOrder: number;
  fonts: { title: string; body: string };
  palettes: [Palette, ...Palette[]];
  isDevData: boolean;
}

export const TEMPLATES: readonly TemplateManifest[] = [
  {
    id: "dev-aurora",
    name: { es: "Aurora (provisional)", en: "Aurora (provisional)" },
    categories: ["romanticas"],
    colors: ["rosa"],
    sortOrder: 1,
    fonts: { title: "Great Vibes", body: "Cormorant Garamond" },
    palettes: [
      { id: "rosa", name: { es: "Rosa empolvado", en: "Dusty rose" }, tokens: { background: "#FBF4F2", surface: "#FFFFFF", title: "#8A4B57", text: "#3F2E31", accent: "#C98B97" } },
      { id: "marfil", name: { es: "Marfil", en: "Ivory" }, tokens: { background: "#FAF6EC", surface: "#FFFFFF", title: "#7A6236", text: "#3A3226", accent: "#B79A5E" } },
    ],
    isDevData: true,
  },
  {
    id: "dev-litoral",
    name: { es: "Litoral (provisional)", en: "Litoral (provisional)" },
    categories: ["playa"],
    colors: ["celeste"],
    sortOrder: 2,
    fonts: { title: "Playfair Display", body: "Lato" },
    palettes: [
      { id: "mar", name: { es: "Mar", en: "Sea" }, tokens: { background: "#F2F7F8", surface: "#FFFFFF", title: "#1F5C70", text: "#24343A", accent: "#5FA3B5" } },
      { id: "arena", name: { es: "Arena", en: "Sand" }, tokens: { background: "#F8F3EA", surface: "#FFFFFF", title: "#7B5B3A", text: "#3B3127", accent: "#C9A27A" } },
    ],
    isDevData: true,
  },
  {
    id: "dev-salvia",
    name: { es: "Salvia (provisional)", en: "Sage (provisional)" },
    categories: ["boho-campo"],
    colors: ["verde"],
    sortOrder: 3,
    fonts: { title: "Cormorant Garamond", body: "Nunito Sans" },
    palettes: [
      { id: "salvia", name: { es: "Salvia", en: "Sage" }, tokens: { background: "#F3F5EF", surface: "#FFFFFF", title: "#4C5E42", text: "#2F362B", accent: "#8FA37E" } },
      { id: "terracota", name: { es: "Terracota", en: "Terracotta" }, tokens: { background: "#F8F1EC", surface: "#FFFFFF", title: "#8C4A32", text: "#3A2A23", accent: "#C7795A" } },
    ],
    isDevData: true,
  },
  {
    id: "dev-noche",
    name: { es: "Noche (provisional)", en: "Night (provisional)" },
    categories: ["de-noche", "elegantes"],
    colors: ["azul-noche"],
    sortOrder: 4,
    fonts: { title: "Cinzel", body: "EB Garamond" },
    palettes: [
      { id: "azul", name: { es: "Azul noche", en: "Midnight blue" }, tokens: { background: "#141B2D", surface: "#1C2540", title: "#E3C88F", text: "#E8E6E1", accent: "#C9A962" } },
      { id: "negro", name: { es: "Negro y oro", en: "Black and gold" }, tokens: { background: "#131212", surface: "#1E1C1B", title: "#D9BC7C", text: "#EDE9E2", accent: "#B8995A" } },
    ],
    isDevData: true,
  },
];

export function getTemplate(id: string): TemplateManifest | undefined {
  return TEMPLATES.find((t) => t.id === id);
}

export function getPalette(templateId: string, paletteId: string): Palette | undefined {
  return getTemplate(templateId)?.palettes.find((p) => p.id === paletteId);
}

export function isValidStyle(templateId: string, paletteId: string): boolean {
  return getPalette(templateId, paletteId) !== undefined;
}

export function defaultStyle(): { templateId: string; paletteId: string } {
  const first = [...TEMPLATES].sort((a, b) => a.sortOrder - b.sortOrder)[0] as TemplateManifest;
  return { templateId: first.id, paletteId: first.palettes[0].id };
}

/**
 * Orden de propuestas según el estilo preferido del wizard (F-013/F-014):
 * primero las que tienen esa categoría, luego el resto, cada grupo por sortOrder.
 */
export function rankTemplates(preferred?: StyleCategory | null): TemplateManifest[] {
  return [...TEMPLATES].sort((a, b) => {
    const pa = preferred && a.categories.includes(preferred) ? 0 : 1;
    const pb = preferred && b.categories.includes(preferred) ? 0 : 1;
    return pa - pb || a.sortOrder - b.sortOrder;
  });
}

/** Contraste WCAG entre dos colores hex (#RRGGBB) — para validar paletas (UI_UX_SPEC §8). */
export function contrastRatio(a: string, b: string): number {
  const lum = (hex: string) => {
    const [r, g, bl] = [1, 3, 5].map((i) => {
      const c = parseInt(hex.slice(i, i + 2), 16) / 255;
      return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
    }) as [number, number, number];
    return 0.2126 * r + 0.7152 * g + 0.0722 * bl;
  };
  const [l1, l2] = [lum(a), lum(b)].sort((x, y) => y - x) as [number, number];
  return (l1 + 0.05) / (l2 + 0.05);
}
