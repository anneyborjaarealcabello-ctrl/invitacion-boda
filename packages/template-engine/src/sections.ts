/**
 * Registro de secciones y reglas de orden/activación (BL-1.2, BL-1.3).
 *
 * - `hero` (Portada) siempre es la primera y no se puede apagar ni mover. [V]
 * - El orden de la lista define el orden de render. [V]
 * - Las secciones que el producto añada después aparecen apagadas en borradores
 *   existentes y se marcan como "nuevas". [V]
 */

export const SECTION_IDS = [
  "hero",
  "greeting",
  "countdown",
  "ceremony",
  "party",
  "schedule",
  "gallery",
  "dresscode",
  "gifts",
  "calendar",
  "rsvp",
] as const;

export type SectionId = (typeof SECTION_IDS)[number];

export const FIXED_SECTION: SectionId = "hero";

/** Secciones encendidas en una invitación nueva (propuesta [P]). */
export const DEFAULT_ENABLED: ReadonlySet<SectionId> = new Set<SectionId>([
  "hero",
  "greeting",
  "countdown",
  "ceremony",
  "party",
  "schedule",
  "gallery",
  "gifts",
  "calendar",
  "rsvp",
]);

export interface SectionEntry {
  id: SectionId;
  enabled: boolean;
}

export function isSectionId(value: string): value is SectionId {
  return (SECTION_IDS as readonly string[]).includes(value);
}

export function defaultSections(): SectionEntry[] {
  return SECTION_IDS.map((id) => ({ id, enabled: DEFAULT_ENABLED.has(id) }));
}

/**
 * Normaliza una lista de secciones guardada:
 * descarta ids desconocidos y duplicados, fuerza `hero` primera y encendida,
 * y añade apagadas las secciones del registro que falten (devueltas en `added`).
 */
export function normalizeSections(input: ReadonlyArray<{ id: string; enabled: boolean }>): {
  sections: SectionEntry[];
  added: SectionId[];
} {
  const seen = new Set<SectionId>();
  const rest: SectionEntry[] = [];
  for (const entry of input) {
    if (!isSectionId(entry.id) || seen.has(entry.id)) continue;
    seen.add(entry.id);
    if (entry.id === FIXED_SECTION) continue;
    rest.push({ id: entry.id, enabled: Boolean(entry.enabled) });
  }
  const added: SectionId[] = [];
  for (const id of SECTION_IDS) {
    if (id === FIXED_SECTION || seen.has(id)) continue;
    rest.push({ id, enabled: false });
    added.push(id);
  }
  return { sections: [{ id: FIXED_SECTION, enabled: true }, ...rest], added };
}

export class SectionRuleError extends Error {
  constructor(public readonly code: "fixed_section" | "unknown_section" | "out_of_bounds") {
    super(code);
    this.name = "SectionRuleError";
  }
}

export function setSectionEnabled(
  sections: readonly SectionEntry[],
  id: SectionId,
  enabled: boolean,
): SectionEntry[] {
  if (id === FIXED_SECTION) throw new SectionRuleError("fixed_section");
  if (!sections.some((s) => s.id === id)) throw new SectionRuleError("unknown_section");
  return sections.map((s) => (s.id === id ? { ...s, enabled } : s));
}

/** Mueve una sección una posición arriba (-1) o abajo (+1). Nunca por encima de la portada. */
export function moveSection(
  sections: readonly SectionEntry[],
  id: SectionId,
  direction: -1 | 1,
): SectionEntry[] {
  if (id === FIXED_SECTION) throw new SectionRuleError("fixed_section");
  const index = sections.findIndex((s) => s.id === id);
  if (index === -1) throw new SectionRuleError("unknown_section");
  const target = index + direction;
  // posición 0 reservada para la portada
  if (target < 1 || target >= sections.length) throw new SectionRuleError("out_of_bounds");
  const next = [...sections];
  const [moved] = next.splice(index, 1);
  next.splice(target, 0, moved as SectionEntry);
  return next;
}

export function canMove(sections: readonly SectionEntry[], id: SectionId, direction: -1 | 1) {
  if (id === FIXED_SECTION) return false;
  const index = sections.findIndex((s) => s.id === id);
  const target = index + direction;
  return index !== -1 && target >= 1 && target < sections.length;
}

export function enabledSectionIds(sections: readonly SectionEntry[]): SectionId[] {
  return sections.filter((s) => s.enabled).map((s) => s.id);
}
