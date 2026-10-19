/**
 * Campos de texto que admiten formato por campo (F-042): negrita, cursiva, tamaño y alineación.
 * Son las únicas claves válidas de `doc.textStyles`; el servidor rechaza las demás y el
 * renderizador solo aplica estilo a estas. Cada una es un bloque completo en la vista
 * (los dos nombres se formatean juntos: "couple.names").
 */
export const FORMATTABLE_FIELDS = [
  "couple.names",
  "hero.tagline",
  "hero.dateText",
  "hero.place",
  "greeting.title",
  "greeting.text",
  "ceremony.title",
  "ceremony.venue",
  "ceremony.note",
  "party.title",
  "party.venue",
  "party.note",
  "schedule.title",
] as const;

export type FormattableField = (typeof FORMATTABLE_FIELDS)[number];

export function isFormattableField(path: string): path is FormattableField {
  return (FORMATTABLE_FIELDS as readonly string[]).includes(path);
}
