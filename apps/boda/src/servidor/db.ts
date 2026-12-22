import { PrismaClient } from "@/generated/prisma";

// Una sola conexión por proceso (en desarrollo, la recarga en caliente no debe abrir más)
const global_ = globalThis as unknown as { __bodaDb?: PrismaClient };
export const db = global_.__bodaDb ?? new PrismaClient();
if (process.env.NODE_ENV !== "production") global_.__bodaDb = db;
