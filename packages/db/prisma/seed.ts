/**
 * Datos de DESARROLLO. Todo lo que se crea aquí lleva `isDevData = true`
 * y no debe usarse en producción. Los precios son los observados en la auditoría,
 * a la espera de la decisión D-5; sin precio tachado.
 */
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

const templates = [
  { id: "dev-aurora", name: "Aurora (dev)", categories: ["romanticas"], colors: ["rosa"], sortOrder: 1 },
  { id: "dev-litoral", name: "Litoral (dev)", categories: ["playa"], colors: ["celeste"], sortOrder: 2 },
  { id: "dev-salvia", name: "Salvia (dev)", categories: ["boho-campo"], colors: ["verde"], sortOrder: 3 },
  { id: "dev-noche", name: "Noche (dev)", categories: ["de-noche", "elegantes"], colors: ["azul-noche"], sortOrder: 4 },
];

async function main() {
  if (process.env.NODE_ENV === "production") {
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
  console.log(`Seed de desarrollo: ${templates.length} plantillas, 2 precios.`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
