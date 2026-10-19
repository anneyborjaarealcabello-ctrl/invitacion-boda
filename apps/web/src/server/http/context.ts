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

// RF-15: creación de borradores (20/h por IP) y lecturas/escrituras con editKey (120/10 min por IP)
const createLimiter = createRateLimiter({ limit: 20, windowMs: 60 * 60 * 1000 });
const editLimiter = createRateLimiter({ limit: 120, windowMs: 10 * 60 * 1000 });

export function enforceRateLimit(kind: "create" | "edit", req: Request): void {
  const limiter = kind === "create" ? createLimiter : editLimiter;
  if (!limiter.hit(clientIp(req))) throw new AppError("RATE_LIMITED");
}

// Cada borrador envía un correo al email indicado: límite por destinatario (5/h) para que el
// endpoint no sirva para inundar un buzón ajeno, aunque se roten IPs o X-Forwarded-For.
const createByEmail = createRateLimiter({ limit: 5, windowMs: 60 * 60 * 1000 });

export function enforceRecipientLimit(email: string): void {
  const key = createHash("sha256").update(email.trim().toLowerCase()).digest("hex");
  if (!createByEmail.hit(key)) throw new AppError("RATE_LIMITED");
}
