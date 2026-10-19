/**
 * Clave privada de edición de un borrador (BL-3, TECHNICAL_ARCHITECTURE §C.5).
 *
 * - 128 bits aleatorios, codificados en base64url (22 caracteres).
 * - En la BD solo se guarda el SHA-256; la clave en claro solo viaja en el link de edición.
 * - La comparación es en tiempo constante.
 */
import { createHash, randomBytes, timingSafeEqual } from "node:crypto";

const KEY_BYTES = 16;
const KEY_RE = /^[A-Za-z0-9_-]{22}$/;

export function generateEditKey(): string {
  return randomBytes(KEY_BYTES).toString("base64url");
}

export function isWellFormedEditKey(key: string): boolean {
  return KEY_RE.test(key);
}

export function hashEditKey(key: string): string {
  return createHash("sha256").update(key, "utf8").digest("hex");
}

export function verifyEditKey(key: string, storedHash: string): boolean {
  if (!isWellFormedEditKey(key) || !/^[0-9a-f]{64}$/.test(storedHash)) return false;
  const a = Buffer.from(hashEditKey(key), "hex");
  const b = Buffer.from(storedHash, "hex");
  return a.length === b.length && timingSafeEqual(a, b);
}

/** Lee `Authorization: EditKey <clave>`; devuelve null si falta o está mal formada. */
export function editKeyFromRequest(req: Request): string | null {
  const header = req.headers.get("authorization");
  if (!header) return null;
  const match = /^EditKey\s+(\S+)$/.exec(header.trim());
  const key = match?.[1];
  return key && isWellFormedEditKey(key) ? key : null;
}
