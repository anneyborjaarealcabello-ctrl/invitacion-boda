import { createHash } from "node:crypto";
import { serverEnv } from "@/lib/env";
import { AppError } from "@/lib/errors";
import { createMailer } from "../mail/mailer";
import type { RequestContext } from "../invitations/invitations";
import { createRateLimiter } from "../security/rate-limit";

export function clientIp(req: Request): string {
  return req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || req.headers.get("x-real-ip") || "local";
}

export function requestContext(req: Request): RequestContext {
  const env = serverEnv();
  return {
    now: new Date(),
    appUrl: env.APP_URL,
    ip: clientIp(req),
    country: req.headers.get("x-vercel-ip-country") ?? req.headers.get("cf-ipcountry"),
    hashSecret: env.AUTH_SECRET as string,
    mailer: createMailer(env),
    privacyPolicyVersion: env.PRIVACY_POLICY_VERSION ?? null,
  };
}

// RF-15. Con el autoguardado del editor (DISENO_TECNICO_FASE4 §8.4) se separan lecturas y
// escrituras, y las escrituras se limitan también por invitación (varias personas tras una IP).
const LIMITERS = {
  create: createRateLimiter({ limit: 20, windowMs: 60 * 60 * 1000 }),
  read: createRateLimiter({ limit: 240, windowMs: 10 * 60 * 1000 }),
  write: createRateLimiter({ limit: 120, windowMs: 10 * 60 * 1000 }),
  // Emisión de sesiones de edición: el mismo cupo que la verificación de email
  editSession: createRateLimiter({ limit: 20, windowMs: 10 * 60 * 1000 }),
  // Subidas de fotos (DISENO_TECNICO_FASE4 §10.1)
  upload: createRateLimiter({ limit: 30, windowMs: 10 * 60 * 1000 }),
} as const;

export type RateLimitKind = keyof typeof LIMITERS;

export function enforceRateLimit(kind: RateLimitKind, req: Request): void {
  if (!LIMITERS[kind].hit(clientIp(req))) throw new AppError("RATE_LIMITED");
}

const writesByInvitation = createRateLimiter({ limit: 120, windowMs: 10 * 60 * 1000 });

export function enforceInvitationWriteLimit(invitationId: string): void {
  if (!writesByInvitation.hit(invitationId)) throw new AppError("RATE_LIMITED");
}

const uploadsByInvitation = createRateLimiter({ limit: 30, windowMs: 10 * 60 * 1000 });

export function enforceInvitationUploadLimit(invitationId: string): void {
  if (!uploadsByInvitation.hit(invitationId)) throw new AppError("RATE_LIMITED");
}

// Cada borrador envía un correo al email indicado: límite por destinatario (5/h) para que el
// endpoint no sirva para inundar un buzón ajeno, aunque se roten IPs o X-Forwarded-For.
const createByEmail = createRateLimiter({ limit: 5, windowMs: 60 * 60 * 1000 });

export function enforceRecipientLimit(email: string): void {
  const key = createHash("sha256").update(email.trim().toLowerCase()).digest("hex");
  if (!createByEmail.hit(key)) throw new AppError("RATE_LIMITED");
}
