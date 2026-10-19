/**
 * Tema efectivo de una invitación: tokens de la paleta + overrides del usuario (doc.theme).
 * Seguridad: solo se aceptan claves de token conocidas con valor #RRGGBB y fuentes de la lista
 * cerrada; cualquier otro valor se ignora (nunca llega al CSS).
 */
import { TOKEN_NAMES, getPalette, getTemplate, type PaletteTokens, type TemplateManifest } from "./catalog";
import { fontStack, isFontId, type FontId } from "./fonts";

const HEX = /^#[0-9a-fA-F]{6}$/;

export interface DocTheme {
  colors?: Record<string, string>;
  titleFont?: string;
  bodyFont?: string;
}

export interface ResolvedTheme {
  template: TemplateManifest;
  tokens: PaletteTokens;
  fonts: { title: FontId; body: FontId };
}

export function resolveTheme(templateId: string, paletteId: string, docTheme: DocTheme = {}): ResolvedTheme | null {
  const template = getTemplate(templateId);
  const palette = getPalette(templateId, paletteId);
  if (!template || !palette) return null;
  const tokens = { ...palette.tokens };
  for (const name of TOKEN_NAMES) {
    const v = docTheme.colors?.[name];
    if (typeof v === "string" && HEX.test(v)) tokens[name] = v;
  }
  return {
    template,
    tokens,
    fonts: {
      title: isFontId(docTheme.titleFont) ? docTheme.titleFont : template.fonts.title,
      body: isFontId(docTheme.bodyFont) ? docTheme.bodyFont : template.fonts.body,
    },
  };
}

/** Variables CSS del tema (los valores ya están validados). */
export function themeCssVars(theme: ResolvedTheme): Record<string, string> {
  return {
    "--inv-bg": theme.tokens.background,
    "--inv-surface": theme.tokens.surface,
    "--inv-title": theme.tokens.title,
    "--inv-text": theme.tokens.text,
    "--inv-accent": theme.tokens.accent,
    "--inv-font-title": fontStack(theme.fonts.title),
    "--inv-font-body": fontStack(theme.fonts.body),
  };
}

/** Contraste mínimo del texto (WCAG AA), el mismo que exigen las pruebas del catálogo. */
export const MIN_TEXT_CONTRAST = 4.5;

export interface ContrastIssue {
  token: "title" | "text";
  against: "background" | "surface";
  ratio: number;
}

/**
 * Pares de contraste que no cumplen AA con la paleta resultante (plantilla + ajustes del doc).
 * Vacío = legible. Lo usan el editor (antes de aplicar) y el servidor (al guardar), §11.
 */
export function contrastIssues(templateId: string, paletteId: string, docTheme: DocTheme = {}): ContrastIssue[] | null {
  const theme = resolveTheme(templateId, paletteId, docTheme);
  if (!theme) return null;
  const issues: ContrastIssue[] = [];
  for (const token of ["title", "text"] as const)
    for (const against of ["background", "surface"] as const) {
      const ratio = contrastRatio(theme.tokens[token], theme.tokens[against]);
      if (ratio < MIN_TEXT_CONTRAST) issues.push({ token, against, ratio });
    }
  return issues;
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
