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
    /**
     * Entorno lógico de la app, independiente de NODE_ENV (que solo indica modo de compilación):
     * permite ejecutar una build de producción en local (e2e) con adaptadores de desarrollo.
     */
    APP_ENV: z.enum(["development", "test", "staging", "production"]).default("development"),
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
    // Política de privacidad publicada (F-165). Sin ella no se enlaza ninguna "política":
    // la casilla de consentimiento describe solo la finalidad concreta. Obligatoria en producción.
    PRIVACY_POLICY_URL: optional.refine((v) => v === undefined || /^https?:\/\/\S+$/.test(v), "url"),
    PRIVACY_POLICY_VERSION: optional,
    RESEND_API_KEY: optional,
    STRIPE_SECRET_KEY: optional,
    STRIPE_WEBHOOK_SECRET: optional,
  })
  .superRefine((env, ctx) => {
    // AUTH_SECRET siempre: firma sesiones y hashea tokens de enlace mágico
    if (!env.AUTH_SECRET) ctx.addIssue({ code: "custom", path: ["AUTH_SECRET"], message: "required" });
    // En producción el resto de secretos y servicios reales son obligatorios
    if (env.APP_ENV !== "production") return;
    for (const key of ["DATA_ENCRYPTION_KEY", "RESEND_API_KEY", "PRIVACY_POLICY_URL", "PRIVACY_POLICY_VERSION"] as const) {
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
