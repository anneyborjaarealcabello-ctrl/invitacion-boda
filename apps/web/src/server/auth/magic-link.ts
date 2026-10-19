/**
 * Enlace mágico de acceso al panel (D-9, BL-3, F-140).
 *
 * - El token lo genera y guarda Auth.js (hasheado con AUTH_SECRET, de un solo uso, con caducidad).
 * - Solo se envía correo si el email pertenece a una pareja registrada; para cualquier otro email
 *   el resultado visible es idéntico ("revisa tu correo"), así no se revela qué cuentas existen.
 */
import type { EmailConfig } from "next-auth/providers/email";
import en from "@/messages/en.json";
import es from "@/messages/es.json";
import { escapeHtml } from "@inv/template-engine";
import type { Mailer } from "../mail/mailer";

export const MAGIC_LINK_PROVIDER_ID = "magic-link";
export const MAGIC_LINK_MAX_AGE_SECONDS = 15 * 60;

type Locale = "es" | "en";
const MESSAGES = { es: es.emails.magicLink, en: en.emails.magicLink };

/** El idioma del correo sale del callbackUrl (/en/panel → en); por defecto es. */
export function localeFromMagicLinkUrl(url: string): Locale {
  try {
    const callback = new URL(url).searchParams.get("callbackUrl");
    if (!callback) return "es";
    const path = new URL(callback, "http://x.invalid").pathname;
    return path === "/en" || path.startsWith("/en/") ? "en" : "es";
  } catch {
    return "es";
  }
}

export function buildMagicLinkEmail(params: { url: string; locale: Locale; minutes: number }) {
  const m = MESSAGES[params.locale];
  const expires = m.expires.replace("{minutes}", String(params.minutes));
  const text = [m.intro, "", params.url, "", expires, m.ignore].join("\n");
  const html = [
    `<p>${escapeHtml(m.intro)}</p>`,
    `<p><a href="${escapeHtml(params.url)}">${escapeHtml(m.button)}</a></p>`,
    `<p>${escapeHtml(expires)}</p>`,
    `<p>${escapeHtml(m.ignore)}</p>`,
  ].join("\n");
  return { subject: m.subject, text, html };
}

const EMAIL_RE = /^[^\s@,;<>"]+@[^\s@,;<>"]+\.[^\s@,;<>"]+$/;

export function normalizeMagicLinkIdentifier(identifier: string): string {
  const email = identifier.trim().toLowerCase();
  if (email.length > 254 || !EMAIL_RE.test(email)) throw new Error("invalid_email");
  return email;
}

export interface MagicLinkDeps {
  isCoupleEmail: (email: string) => Promise<boolean>;
  mailer: Mailer;
  /** Origen público de la app (APP_URL). El enlace solo se envía si apunta a él. */
  appOrigin: string;
}

export function sameOrigin(url: string, origin: string): boolean {
  try {
    return new URL(url).origin === new URL(origin).origin;
  } catch {
    return false;
  }
}

export async function deliverMagicLink(
  params: { email: string; url: string },
  deps: MagicLinkDeps,
): Promise<"sent" | "skipped" | "rejected"> {
  // Defensa ante inyección de Host/X-Forwarded-Host: un enlace hacia otro dominio entregaría
  // el token a un tercero. No se envía y se registra (sin el email ni el token).
  if (!sameOrigin(params.url, deps.appOrigin)) {
    console.error(JSON.stringify({ level: "error", msg: "magic_link_foreign_origin", origin: safeOrigin(params.url) }));
    return "rejected";
  }
  if (!(await deps.isCoupleEmail(params.email))) return "skipped";
  const locale = localeFromMagicLinkUrl(params.url);
  const email = buildMagicLinkEmail({ url: params.url, locale, minutes: MAGIC_LINK_MAX_AGE_SECONDS / 60 });
  await deps.mailer.send({ to: params.email, template: "magic_link", ...email });
  return "sent";
}

function safeOrigin(url: string): string {
  try {
    return new URL(url).origin;
  } catch {
    return "invalid";
  }
}

export function magicLinkProvider(getDeps: () => MagicLinkDeps): EmailConfig {
  return {
    id: MAGIC_LINK_PROVIDER_ID,
    type: "email",
    name: "Email",
    maxAge: MAGIC_LINK_MAX_AGE_SECONDS,
    // También protege el endpoint POST /api/auth/signin/magic-link si se llama sin el formulario
    normalizeIdentifier: normalizeMagicLinkIdentifier,
    async sendVerificationRequest({ identifier, url }) {
      await deliverMagicLink({ email: identifier, url }, getDeps());
    },
    options: {},
  };
}
