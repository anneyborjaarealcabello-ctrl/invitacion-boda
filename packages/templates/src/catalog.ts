/**
 * Catálogo de plantillas.
 *
 * ⚠ CATÁLOGO PROVISIONAL DE DESARROLLO (D-6 abierta): 4 composiciones × 2 paletas.
 * No son diseños definitivos ni usan arte de terceros: composición tipográfica, tokens de color,
 * fuentes OFL de la lista cerrada y adornos SVG propios (ornaments.ts). Todas llevan
 * `isDevData: true` y el prefijo `dev-`; se sustituirán por el catálogo aprobado.
 *
 * Todas las plantillas consumen el mismo InvitationDoc (RF-03): elegir composición o paleta
 * nunca modifica el documento.
 */
import type { FontId } from "./fonts";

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

/** Filtros de color de la galería (F-022) con su muestra. */
export const COLOR_FILTERS = {
  dorado: "#C9A962",
  rojo: "#A3333D",
  rosa: "#D9A0AA",
  naranja: "#D98B4E",
  verde: "#7F9A6E",
  celeste: "#8EC3D4",
  "azul-noche": "#1C2540",
  lila: "#A897C4",
  crema: "#F1E6CF",
  negro: "#1E1C1B",
} as const;
export type ColorFilter = keyof typeof COLOR_FILTERS;

/** Nombres de los tokens de color; son también las claves válidas de `doc.theme.colors`. */
export const TOKEN_NAMES = ["background", "surface", "title", "text", "accent"] as const;
export type TokenName = (typeof TOKEN_NAMES)[number];
export type PaletteTokens = Record<TokenName, string>;

export interface Palette {
  id: string;
  name: { es: string; en: string };
  /** Color dominante para el filtro F-022. */
  color: ColorFilter;
  tokens: PaletteTokens;
}

/** Composición de la portada y del ritmo de secciones. */
export type Layout = "centered" | "framed" | "arch" | "split";
export type OrnamentId = "line" | "sprig" | "wave" | "star";

export interface TemplateManifest {
  id: string;
  name: { es: string; en: string };
  description: { es: string; en: string };
  categories: StyleCategory[];
  sortOrder: number;
  fonts: { title: FontId; body: FontId };
  layout: Layout;
  ornament: OrnamentId;
  palettes: [Palette, ...Palette[]];
  isDevData: boolean;
}

export const TEMPLATES: readonly TemplateManifest[] = [
  {
    id: "dev-aurora",
    name: { es: "Aurora (provisional)", en: "Aurora (provisional)" },
    description: { es: "Portada centrada con monograma y caligrafía.", en: "Centred cover with monogram and script." },
    categories: ["romanticas", "clasicas-florales"],
    sortOrder: 1,
    fonts: { title: "great-vibes", body: "cormorant-garamond" },
    layout: "centered",
    ornament: "sprig",
    palettes: [
      { id: "rosa", name: { es: "Rosa empolvado", en: "Dusty rose" }, color: "rosa", tokens: { background: "#FBF4F2", surface: "#FFFFFF", title: "#8A4B57", text: "#3F2E31", accent: "#C98B97" } },
      { id: "marfil", name: { es: "Marfil", en: "Ivory" }, color: "crema", tokens: { background: "#FAF6EC", surface: "#FFFFFF", title: "#7A6236", text: "#3A3226", accent: "#B79A5E" } },
    ],
    isDevData: true,
  },
  {
    id: "dev-litoral",
    name: { es: "Litoral (provisional)", en: "Litoral (provisional)" },
    description: { es: "Composición abierta con ondas y mucho aire.", en: "Open layout with waves and plenty of space." },
    categories: ["playa", "divertidas"],
    sortOrder: 2,
    fonts: { title: "playfair-display", body: "lato" },
    layout: "split",
    ornament: "wave",
    palettes: [
      { id: "mar", name: { es: "Mar", en: "Sea" }, color: "celeste", tokens: { background: "#F2F7F8", surface: "#FFFFFF", title: "#1F5C70", text: "#24343A", accent: "#5FA3B5" } },
      { id: "arena", name: { es: "Arena", en: "Sand" }, color: "naranja", tokens: { background: "#F8F3EA", surface: "#FFFFFF", title: "#7B5B3A", text: "#3B3127", accent: "#C9A27A" } },
    ],
    isDevData: true,
  },
  {
    id: "dev-salvia",
    name: { es: "Salvia (provisional)", en: "Sage (provisional)" },
    description: { es: "Arco sobre la portada y detalles vegetales.", en: "Arched cover with botanical details." },
    categories: ["boho-campo", "originales"],
    sortOrder: 3,
    fonts: { title: "cormorant-garamond", body: "nunito-sans" },
    layout: "arch",
    ornament: "sprig",
    palettes: [
      { id: "salvia", name: { es: "Salvia", en: "Sage" }, color: "verde", tokens: { background: "#F3F5EF", surface: "#FFFFFF", title: "#4C5E42", text: "#2F362B", accent: "#8FA37E" } },
      { id: "terracota", name: { es: "Terracota", en: "Terracotta" }, color: "naranja", tokens: { background: "#F8F1EC", surface: "#FFFFFF", title: "#8C4A32", text: "#3A2A23", accent: "#C7795A" } },
    ],
    isDevData: true,
  },
  {
    id: "dev-noche",
    name: { es: "Noche (provisional)", en: "Night (provisional)" },
    description: { es: "Marco doble, mayúsculas clásicas y estrellas.", en: "Double frame, classic capitals and stars." },
    categories: ["de-noche", "elegantes"],
    sortOrder: 4,
    fonts: { title: "cinzel", body: "eb-garamond" },
    layout: "framed",
    ornament: "star",
    palettes: [
      { id: "azul", name: { es: "Azul noche", en: "Midnight blue" }, color: "azul-noche", tokens: { background: "#141B2D", surface: "#1C2540", title: "#E3C88F", text: "#E8E6E1", accent: "#C9A962" } },
      { id: "negro", name: { es: "Negro y oro", en: "Black and gold" }, color: "negro", tokens: { background: "#131212", surface: "#1E1C1B", title: "#D9BC7C", text: "#EDE9E2", accent: "#B8995A" } },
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
export function rankTemplates(preferred?: StyleCategory | null, list: readonly TemplateManifest[] = TEMPLATES): TemplateManifest[] {
  return [...list].sort((a, b) => {
    const pa = preferred && a.categories.includes(preferred) ? 0 : 1;
    const pb = preferred && b.categories.includes(preferred) ? 0 : 1;
    return pa - pb || a.sortOrder - b.sortOrder;
  });
}

export interface StyleOption {
  template: TemplateManifest;
  palette: Palette;
}

/**
 * Opciones de la galería (una tarjeta por composición × paleta), filtradas por estilo (F-021)
 * y color (F-022) y ordenadas por la preferencia del wizard. `list` permite restringir a las
 * plantillas publicadas en BD (no ocultas ni privadas).
 */
export function galleryOptions(opts: {
  preferred?: StyleCategory | null;
  category?: StyleCategory | null;
  color?: ColorFilter | null;
  list?: readonly TemplateManifest[];
}): StyleOption[] {
  return rankTemplates(opts.preferred, opts.list)
    .filter((t) => !opts.category || t.categories.includes(opts.category))
    .flatMap((template) => template.palettes.map((palette) => ({ template, palette })))
    .filter((o) => !opts.color || o.palette.color === opts.color);
}
