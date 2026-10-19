import { routing } from "./routing";

export type Locale = (typeof routing.locales)[number];

/** Ruta con prefijo de idioma según `localePrefix: "as-needed"` (es sin prefijo). */
export function localePath(locale: string, path: string): string {
  const clean = path.startsWith("/") ? path : `/${path}`;
  return locale === routing.defaultLocale ? clean : `/${locale}${clean === "/" ? "" : clean}`;
}
