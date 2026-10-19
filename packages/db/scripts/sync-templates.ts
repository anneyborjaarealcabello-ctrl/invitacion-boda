/**
 * `pnpm --filter @inv/db templates:sync` — sincroniza la tabla Template con el catálogo en código.
 * Apto para cualquier entorno (no crea datos de prueba). Ver src/templates-sync.ts.
 */
import { PrismaClient } from "@prisma/client";
import { syncTemplates } from "../src/templates-sync";
import { catalogMeta } from "./catalog-meta";

const prisma = new PrismaClient();

syncTemplates(prisma, catalogMeta())
  .then((r) => console.log(`Plantillas: ${r.created.length} creadas, ${r.updated.length} actualizadas, ${r.unchanged.length} sin cambios.`))
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
