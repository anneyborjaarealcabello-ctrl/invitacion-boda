/**
 * Variables de entorno del servidor, validadas con Zod.
 * Se validan al primer uso (no al importar) para que la compilación no dependa de secretos.
 * Los servicios externos son opcionales hasta su fase (D-10): si faltan, se usan adaptadores locales.
 */
import { z } from "zod";

const optional = z
  .string()
  .optional()
  .transform((v) => (v && v.trim() !== "" ? v : undefined));

export const serverEnvSchema = z
  .object({
    NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
    DATABASE_URL: z
      .string()
      .min(1, "required")
      .refine((v) => /^postgres(ql)?:\/\//.test(v), "postgres_url"),
    APP_URL: z.string().url("url").default("http://localhost:3000"),
    AUTH_SECRET: optional,
    DATA_ENCRYPTION_KEY: optional.refine(
      (v) => v === undefined || Buffer.from(v, "base64").length === 32,
      "32_bytes_base64",
    ),
    RESEND_API_KEY: optional,
    STRIPE_SECRET_KEY: optional,
    STRIPE_WEBHOOK_SECRET: optional,
  })
  .superRefine((env, ctx) => {
    // En producción los secretos de seguridad son obligatorios
    if (env.NODE_ENV !== "production") return;
    for (const key of ["AUTH_SECRET", "DATA_ENCRYPTION_KEY"] as const) {
      if (!env[key]) ctx.addIssue({ code: "custom", path: [key], message: "required_in_production" });
    }
    if (!env.APP_URL.startsWith("https://")) {
      ctx.addIssue({ code: "custom", path: ["APP_URL"], message: "https_in_production" });
    }
  });

export type ServerEnv = z.infer<typeof serverEnvSchema>;

export function parseServerEnv(source: Record<string, string | undefined>): ServerEnv {
  const parsed = serverEnvSchema.safeParse(source);
  if (!parsed.success) {
    const detail = parsed.error.issues.map((i) => `${i.path.join(".")}: ${i.message}`).join("; ");
    // Solo nombres de variables y códigos; nunca valores
    throw new Error(`Configuración de entorno inválida — ${detail}`);
  }
  return parsed.data;
}

let cached: ServerEnv | undefined;

export function serverEnv(): ServerEnv {
  cached ??= parseServerEnv(process.env);
  return cached;
}
