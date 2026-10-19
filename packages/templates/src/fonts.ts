/**
 * Fuentes permitidas en las plantillas: lista cerrada (seguridad: nunca se usa un nombre de
 * fuente escrito por el usuario como CSS). Todas con licencia SIL OFL y servidas desde la propia
 * app (paquetes @fontsource), sin peticiones a terceros en tiempo de ejecución (privacidad).
 */
export const FONTS = {
  "great-vibes": { family: "Great Vibes", stack: '"Great Vibes", "Brush Script MT", cursive', kind: "script" },
  "cormorant-garamond": { family: "Cormorant Garamond", stack: '"Cormorant Garamond", Georgia, serif', kind: "serif" },
  "playfair-display": { family: "Playfair Display", stack: '"Playfair Display", Georgia, serif', kind: "serif" },
  lato: { family: "Lato", stack: 'Lato, "Helvetica Neue", Arial, sans-serif', kind: "sans" },
  "nunito-sans": { family: "Nunito Sans", stack: '"Nunito Sans", "Helvetica Neue", Arial, sans-serif', kind: "sans" },
  cinzel: { family: "Cinzel", stack: 'Cinzel, "Times New Roman", serif', kind: "serif" },
  "eb-garamond": { family: "EB Garamond", stack: '"EB Garamond", Georgia, serif', kind: "serif" },
} as const;

export type FontId = keyof typeof FONTS;

export function isFontId(value: unknown): value is FontId {
  return typeof value === "string" && Object.prototype.hasOwnProperty.call(FONTS, value);
}

export function fontStack(id: FontId): string {
  return FONTS[id].stack;
}
