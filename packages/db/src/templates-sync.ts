/**
 * Sincroniza la tabla Template con los manifiestos del catálogo en código (fuente única del
 * diseño). Idempotente: se puede ejecutar en cada despliegue.
 * Nunca modifica `hidden` ni `isPrivate` (decisiones operativas que viven en la BD) y nunca
 * borra plantillas (pueden tener invitaciones).
 */
import type { PrismaClient } from "@prisma/client";

export interface TemplateMeta {
  id: string;
  name: string;
  categories: string[];
  colors: string[];
  sortOrder: number;
  isDevData: boolean;
}

export async function syncTemplates(
  db: Pick<PrismaClient, "template">,
  manifests: readonly TemplateMeta[],
): Promise<{ created: string[]; updated: string[]; unchanged: string[] }> {
  const result = { created: [] as string[], updated: [] as string[], unchanged: [] as string[] };
  for (const m of manifests) {
    const data = {
      name: m.name,
      categories: [...m.categories],
      colors: [...m.colors],
      sortOrder: m.sortOrder,
      isDevData: m.isDevData,
    };
    const current = await db.template.findUnique({ where: { id: m.id } });
    if (!current) {
      await db.template.create({ data: { id: m.id, ...data } });
      result.created.push(m.id);
      continue;
    }
    const same =
      current.name === data.name &&
      current.sortOrder === data.sortOrder &&
      current.isDevData === data.isDevData &&
      JSON.stringify(current.categories) === JSON.stringify(data.categories) &&
      JSON.stringify(current.colors) === JSON.stringify(data.colors);
    if (same) {
      result.unchanged.push(m.id);
    } else {
      await db.template.update({ where: { id: m.id }, data });
      result.updated.push(m.id);
    }
  }
  return result;
}
