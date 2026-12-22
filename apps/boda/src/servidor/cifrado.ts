import { createCipheriv, createDecipheriv, createHash, randomBytes } from "node:crypto";

/**
 * Cifrado de datos de salud (alergias, intolerancias, necesidades y comentarios): AES-256-GCM.
 * Si alguien obtuviera una copia de la base de datos, sin la clave no podría leerlos.
 */
function clave() {
  const b64 = process.env.BODA_CLAVE_CIFRADO ?? "";
  const k = Buffer.from(b64, "base64");
  if (k.length !== 32) throw new Error("BODA_CLAVE_CIFRADO debe ser una clave de 32 bytes en base64.");
  return k;
}

export function cifrar(texto: string | null | undefined): string | null {
  const t = (texto ?? "").trim();
  if (!t) return null;
  const iv = randomBytes(12);
  const c = createCipheriv("aes-256-gcm", clave(), iv);
  const datos = Buffer.concat([c.update(t, "utf8"), c.final()]);
  return ["v1", iv.toString("base64"), c.getAuthTag().toString("base64"), datos.toString("base64")].join(".");
}

export function descifrar(guardado: string | null | undefined): string {
  if (!guardado) return "";
  try {
    const [v, iv, tag, datos] = guardado.split(".");
    if (v !== "v1" || !iv || !tag || !datos) return "";
    const d = createDecipheriv("aes-256-gcm", clave(), Buffer.from(iv, "base64"));
    d.setAuthTag(Buffer.from(tag, "base64"));
    return Buffer.concat([d.update(Buffer.from(datos, "base64")), d.final()]).toString("utf8");
  } catch {
    return "";
  }
}

/** Huella no reversible (p. ej. de la IP, para limitar abusos sin guardarla) */
export const huella = (t: string) => createHash("sha256").update(`${process.env.BODA_SECRETO_SESION ?? ""}|${t}`).digest("base64url").slice(0, 32);
