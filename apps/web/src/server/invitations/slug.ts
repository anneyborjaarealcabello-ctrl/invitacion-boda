/**
 * Slug público de la invitación: "lucia-y-tomas", con sufijo si ya existe.
 */
const MAX_LEN = 48;

export function slugify(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, MAX_LEN)
    .replace(/-+$/g, "");
}

const JOINER = { es: "y", en: "and" } as const;

export function baseSlug(names: [string, string], lang: keyof typeof JOINER): string {
  const [a, b] = [slugify(names[0]), slugify(names[1])];
  if (!a || !b) return "invitacion";
  return slugify(`${a} ${JOINER[lang]} ${b}`);
}

/**
 * Busca un slug libre: base, base-2, base-3… y, si hay demasiadas colisiones,
 * un sufijo aleatorio corto.
 */
export async function uniqueSlug(
  base: string,
  isTaken: (slug: string) => Promise<boolean>,
  random: () => string = () => Math.random().toString(36).slice(2, 7),
): Promise<string> {
  if (!(await isTaken(base))) return base;
  for (let n = 2; n <= 20; n++) {
    const candidate = `${base}-${n}`;
    if (!(await isTaken(candidate))) return candidate;
  }
  for (let i = 0; i < 5; i++) {
    const candidate = `${base}-${random()}`;
    if (!(await isTaken(candidate))) return candidate;
  }
  throw new Error("No se encontró un slug libre");
}
