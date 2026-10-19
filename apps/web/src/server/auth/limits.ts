import { createHash } from "node:crypto";
import { createRateLimiter } from "../security/rate-limit";

const FIFTEEN_MIN = 15 * 60 * 1000;

// RF-15: límites de solicitud de enlace mágico
const byIp = createRateLimiter({ limit: 10, windowMs: FIFTEEN_MIN });
const byEmail = createRateLimiter({ limit: 3, windowMs: FIFTEEN_MIN });

/** true si se permite pedir otro enlace. El email se usa hasheado como clave (no se guarda en claro). */
export function allowMagicLinkRequest(ip: string, email: string): boolean {
  const emailKey = createHash("sha256").update(email).digest("hex");
  // Ambas comprobaciones se evalúan para que cuenten los dos intentos
  const ipOk = byIp.hit(ip);
  const emailOk = byEmail.hit(emailKey);
  return ipOk && emailOk;
}
