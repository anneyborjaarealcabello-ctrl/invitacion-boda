/**
 * Datos de DESARROLLO. Todo lo que se crea aquí está identificado como tal:
 * plantillas y precios con `isDevData = true`; parejas con emails `dev-*@example.test`
 * (dominio reservado, nunca entrega correo real) e invitaciones con slug `dev-*`.
 * Los precios son los observados en la auditoría, a la espera de D-5; sin precio tachado.
 */
import { createHash, randomBytes } from "node:crypto";
import { PrismaClient } from "@prisma/client";
import { createInvitationDoc } from "@inv/template-engine";
import { TEMPLATES } from "@inv/templates";

const prisma = new PrismaClient();

// Metadatos de catálogo derivados de los manifiestos en código (fuente única)
const templates = TEMPLATES.map((t) => ({
  id: t.id,
  name: t.name.es,
  categories: [...t.categories],
  colors: [...t.colors],
  sortOrder: t.sortOrder,
}));

/** Parejas para probar el acceso, el aislamiento entre cuentas (AT-23) y INC-9. */
export const DEV_COUPLES = [
  { email: "dev-pareja-a@example.test", slug: "dev-lucia-y-tomas", names: ["Lucía", "Tomás"] as [string, string], date: "2027-09-18" },
  { email: "dev-pareja-b@example.test", slug: "dev-alma-y-ricardo", names: ["Alma", "Ricardo"] as [string, string], date: null },
  { email: "dev-pareja-c@example.test", slug: "dev-ana-y-luis", names: ["Ana", "Luis"] as [string, string], date: "2028-05-20" },
];

function unusableEditKeyHash() {
  // La clave en claro se descarta: estas invitaciones de desarrollo no se editan por enlace
  return createHash("sha256").update(randomBytes(16)).digest("hex");
}

async function main() {
  if (process.env.NODE_ENV === "production" || process.env.APP_ENV === "production") {
    throw new Error("El seed de desarrollo no se ejecuta en producción.");
  }
  for (const t of templates) {
    await prisma.template.upsert({
      where: { id: t.id },
      update: { ...t, isDevData: true },
      create: { ...t, isDevData: true },
    });
  }
  await prisma.priceList.deleteMany({ where: { isDevData: true } });
  await prisma.priceList.createMany({
    data: [
      { market: "EUROPE", product: "INVITATION", currency: "EUR", chargeCurrency: "EUR", amount: 76, isDevData: true },
      { market: "LATAM", product: "INVITATION", currency: "USD", chargeCurrency: "USD", amount: 67, isDevData: true },
    ],
  });

  for (const c of DEV_COUPLES) {
    const couple = await prisma.couple.upsert({
      where: { email: c.email },
      update: {},
      create: { email: c.email, lang: "es" },
    });
    const doc = createInvitationDoc({ names: c.names, date: c.date, time: c.date ? "18:00" : null });
    await prisma.invitation.upsert({
      where: { slug: c.slug },
      update: { coupleId: couple.id },
      create: {
        slug: c.slug,
        editKeyHash: unusableEditKeyHash(),
        coupleId: couple.id,
        templateId: "dev-aurora",
        paletteId: "rosa",
        market: "EUROPE",
        doc,
        eventDate: c.date ? new Date(`${c.date}T00:00:00Z`) : null,
      },
    });
  }
  console.log(`Seed de desarrollo: ${templates.length} plantillas, 2 precios, ${DEV_COUPLES.length} parejas dev.`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
