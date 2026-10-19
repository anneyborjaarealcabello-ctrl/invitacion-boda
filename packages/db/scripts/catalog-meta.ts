import { TEMPLATES } from "@inv/templates";
import type { TemplateMeta } from "../src/templates-sync";

/** Metadatos de la tabla Template derivados de los manifiestos en código (fuente única). */
export function catalogMeta(): TemplateMeta[] {
  return TEMPLATES.map((t) => ({
    id: t.id,
    name: t.name.es,
    categories: [...t.categories],
    colors: [...new Set(t.palettes.map((p) => p.color))],
    sortOrder: t.sortOrder,
    isDevData: t.isDevData,
  }));
}
