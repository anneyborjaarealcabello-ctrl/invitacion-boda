/**
 * Sesión de edición por invitación (DISENO_TECNICO_FASE4 §9, §9.1 — decisión E-4).
 *
 * Se emite al presentar el `editKey` una sola vez; a partir de ahí la clave sale de JavaScript y
 * el navegador envía una cookie HttpOnly limitada a `/api/v1/invitations/<slug>`.
 *
 * - Valor: `base64url(payload).base64url(HMAC-SHA256)`, clave derivada con HKDF de AUTH_SECRET.
 * - Sin estado en la BD: `kh` (prefijo del hash de la clave) hace que cambiar la clave invalide
 *   todas las cookies de esa invitación; cambiar AUTH_SECRET invalida todas.
 * - Caducidad doble: 12 h de inactividad (renovación deslizante) y 7 días como máximo absoluto.
 *   Se comprueba aquí, sin confiar en que el navegador borre la cookie.
 */
import { createHmac, hkdfSync, timingSafeEqual } from "node:crypto";

export const EDIT_SESSION_IDLE_MS = 12 * 60 * 60 * 1000;
export const EDIT_SESSION_ABSOLUTE_MS = 7 * 24 * 60 * 60 * 1000;
/** Se reemite la cookie cuando le queda menos de este margen. */
export const EDIT_SESSION_RENEW_BELOW_MS = 6 * 60 * 60 * 1000;

const FORMAT_VERSION = 1;
const KH_LENGTH = 32; // 128 bits del hash de la clave

export interface EditSessionPayload {
  v: typeof FORMAT_VERSION;
  /** Id de la invitación */
  inv: string;
  /** Prefijo del SHA-256 de la clave de edición vigente */
  kh: string;
  /** Emisión y caducidad, en ms desde epoch */
  iat: number;
  exp: number;
}

function macKey(secret: string): Buffer {
  return Buffer.from(hkdfSync("sha256", secret, "", "edit-session-v1", 32));
}

function mac(body: string, secret: string): Buffer {
  return createHmac("sha256", macKey(secret)).update(body).digest();
}

export function keyHashPrefix(editKeyHash: string): string {
  return editKeyHash.slice(0, KH_LENGTH);
}

export function issueEditSession(invitationId: string, editKeyHash: string, now: number): EditSessionPayload {
  return { v: FORMAT_VERSION, inv: invitationId, kh: keyHashPrefix(editKeyHash), iat: now, exp: now + EDIT_SESSION_IDLE_MS };
}

export function signEditSession(payload: EditSessionPayload, secret: string): string {
  const body = Buffer.from(JSON.stringify(payload)).toString("base64url");
  return `${body}.${mac(body, secret).toString("base64url")}`;
}

/** Devuelve el contenido si la firma es válida y no ha caducado; si no, null. */
export function verifyEditSession(value: string | null | undefined, secret: string, now: number): EditSessionPayload | null {
  if (!value || value.length > 512) return null;
  const [body, sig, extra] = value.split(".");
  if (!body || !sig || extra !== undefined) return null;
  const expected = mac(body, secret);
  const given = Buffer.from(sig, "base64url");
  if (given.length !== expected.length || !timingSafeEqual(given, expected)) return null;
  let p: unknown;
  try {
    p = JSON.parse(Buffer.from(body, "base64url").toString("utf8"));
  } catch {
    return null;
  }
  if (!isPayload(p)) return null;
  if (now >= p.exp || now >= p.iat + EDIT_SESSION_ABSOLUTE_MS || p.iat > now + 60_000) return null;
  return p;
}

function isPayload(p: unknown): p is EditSessionPayload {
  if (typeof p !== "object" || p === null) return false;
  const o = p as Record<string, unknown>;
  return (
    o.v === FORMAT_VERSION &&
    typeof o.inv === "string" &&
    o.inv.length > 0 &&
    typeof o.kh === "string" &&
    o.kh.length === KH_LENGTH &&
    typeof o.iat === "number" &&
    typeof o.exp === "number"
  );
}

/** La sesión corresponde a esta invitación y a su clave vigente. */
export function sessionMatches(p: EditSessionPayload, invitation: { id: string; editKeyHash: string }): boolean {
  const a = Buffer.from(p.kh);
  const b = Buffer.from(keyHashPrefix(invitation.editKeyHash));
  return p.inv === invitation.id && a.length === b.length && timingSafeEqual(a, b);
}

/** Renovación deslizante: nueva caducidad si queda poco margen, sin superar el máximo absoluto. */
export function renewEditSession(p: EditSessionPayload, now: number): EditSessionPayload | null {
  if (p.exp - now >= EDIT_SESSION_RENEW_BELOW_MS) return null;
  const exp = Math.min(now + EDIT_SESSION_IDLE_MS, p.iat + EDIT_SESSION_ABSOLUTE_MS);
  return exp > p.exp ? { ...p, exp } : null;
}

// ── cookie ─────────────────────────────────────────────────────────────────

export interface CookieOptions {
  /** true cuando APP_URL es https: se usa el prefijo __Secure- */
  https: boolean;
}

export function editCookieName(opts: CookieOptions): string {
  return opts.https ? "__Secure-inv_edit" : "inv_edit";
}

/** Formato de los slugs generados (slug.ts): evita inyectar atributos en la cabecera Set-Cookie. */
const SLUG_RE = /^[a-z0-9](?:[a-z0-9-]{0,78}[a-z0-9])?$/;

export function isCookieSafeSlug(slug: string): boolean {
  return SLUG_RE.test(slug);
}

/** Limitada a la API de esa invitación (la regla de rutas no la envía a otro slug que empiece igual). */
export function editCookiePath(slug: string): string {
  if (!isCookieSafeSlug(slug)) throw new Error("slug no válido para la cookie de edición");
  return `/api/v1/invitations/${slug}`;
}

export function serializeEditCookie(slug: string, value: string, maxAgeMs: number, opts: CookieOptions): string {
  const maxAge = Math.max(0, Math.floor(maxAgeMs / 1000));
  // Secure también en http://localhost: los navegadores lo tratan como contexto seguro
  return `${editCookieName(opts)}=${value}; Path=${editCookiePath(slug)}; Max-Age=${maxAge}; HttpOnly; Secure; SameSite=Strict`;
}

export function clearEditCookie(slug: string, opts: CookieOptions): string {
  return serializeEditCookie(slug, "", 0, opts);
}

export function readEditCookie(req: Request, opts: CookieOptions): string | null {
  const header = req.headers.get("cookie");
  if (!header) return null;
  const name = editCookieName(opts);
  for (const part of header.split(";")) {
    const i = part.indexOf("=");
    if (i > 0 && part.slice(0, i).trim() === name) return part.slice(i + 1).trim() || null;
  }
  return null;
}
