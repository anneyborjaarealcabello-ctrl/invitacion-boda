import { PrismaClient } from "@prisma/client";

// Una sola instancia por proceso (evita agotar conexiones con el recargado en caliente de Next).
const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };

export const prisma =
  globalForPrisma.prisma ??
  new PrismaClient({ log: process.env.NODE_ENV === "development" ? ["warn", "error"] : ["error"] });

if (process.env.NODE_ENV !== "production") globalForPrisma.prisma = prisma;

export * from "@prisma/client";
export { syncTemplates, type TemplateMeta } from "./templates-sync";
