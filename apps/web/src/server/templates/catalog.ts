/**
 * Catálogo publicado (F-020, endpoint #1). El diseño vive en código (@inv/templates); la BD
 * decide qué se publica: una plantilla solo se ofrece si existe en ambos y no está oculta ni es
 * privada (diseños a medida, post-MVP).
 */
import type { PrismaClient } from "@inv/db";
import {
  COLOR_FILTERS,
  STYLE_CATEGORIES,
  TEMPLATES,
  galleryOptions,
  type TemplateManifest,
} from "@inv/templates";
import { z } from "zod";
import { AppError } from "@/lib/errors";

type Db = Pick<PrismaClient, "template">;

export async function listPublishedTemplates(db: Db): Promise<TemplateManifest[]> {
  const rows = await db.template.findMany({
    where: { hidden: false, isPrivate: false },
    select: { id: true, sortOrder: true },
    orderBy: { sortOrder: "asc" },
  });
  const order = new Map(rows.map((r) => [r.id, r.sortOrder]));
  return TEMPLATES.filter((t) => order.has(t.id)).sort((a, b) => (order.get(a.id) ?? 0) - (order.get(b.id) ?? 0));
}

/** Solo se pueden elegir plantillas publicadas (no ocultas, no privadas, presentes en BD). */
export async function assertSelectableTemplate(db: Db, templateId: string): Promise<void> {
  const row = await db.template.findUnique({ where: { id: templateId }, select: { hidden: true, isPrivate: true } });
  if (!row || row.hidden || row.isPrivate) {
    throw new AppError("VALIDATION", undefined, { templateId: "invalid_style" });
  }
}

export const templatesQuerySchema = z.object({
  lang: z.enum(["es", "en"]).default("es"),
  category: z.enum(STYLE_CATEGORIES).optional(),
  color: z.enum(Object.keys(COLOR_FILTERS) as [keyof typeof COLOR_FILTERS, ...(keyof typeof COLOR_FILTERS)[]]).optional(),
});

/** Representación pública: solo datos de presentación, localizados. */
export function toPublicTemplates(list: TemplateManifest[], query: z.infer<typeof templatesQuerySchema>) {
  const options = galleryOptions({ list, category: query.category ?? null, color: query.color ?? null });
  const byTemplate = new Map<string, { template: TemplateManifest; paletteIds: string[] }>();
  for (const o of options) {
    const entry = byTemplate.get(o.template.id) ?? { template: o.template, paletteIds: [] };
    entry.paletteIds.push(o.palette.id);
    byTemplate.set(o.template.id, entry);
  }
  return [...byTemplate.values()].map(({ template: t, paletteIds }) => ({
    id: t.id,
    name: t.name[query.lang],
    description: t.description[query.lang],
    categories: t.categories,
    layout: t.layout,
    fonts: t.fonts,
    isDevData: t.isDevData,
    palettes: t.palettes
      .filter((p) => paletteIds.includes(p.id))
      .map((p) => ({ id: p.id, name: p.name[query.lang], color: p.color, tokens: p.tokens })),
  }));
}
