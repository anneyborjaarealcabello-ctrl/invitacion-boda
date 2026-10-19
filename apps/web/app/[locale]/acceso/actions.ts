"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";
import { localePath } from "@/i18n/navigation";
import { routing } from "@/i18n/routing";
import { signIn } from "@/server/auth/auth";
import { allowMagicLinkRequest } from "@/server/auth/limits";
import { MAGIC_LINK_PROVIDER_ID } from "@/server/auth/magic-link";

export interface RequestLinkState {
  error?: "email" | "RATE_LIMITED" | "INTERNAL";
  email?: string;
}

const emailSchema = z.string().trim().toLowerCase().max(254).email();

export async function requestMagicLink(
  _prev: RequestLinkState,
  formData: FormData,
): Promise<RequestLinkState> {
  const rawLocale = String(formData.get("locale") ?? "");
  const locale = (routing.locales as readonly string[]).includes(rawLocale) ? rawLocale : routing.defaultLocale;
  const rawEmail = String(formData.get("email") ?? "");

  const parsed = emailSchema.safeParse(rawEmail);
  if (!parsed.success) return { error: "email", email: rawEmail };

  const h = await headers();
  const ip = h.get("x-forwarded-for")?.split(",")[0]?.trim() || h.get("x-real-ip") || "local";
  if (!allowMagicLinkRequest(ip, parsed.data)) return { error: "RATE_LIMITED", email: rawEmail };

  try {
    await signIn(MAGIC_LINK_PROVIDER_ID, {
      email: parsed.data,
      redirect: false,
      redirectTo: localePath(locale, "/panel"),
    });
  } catch (err) {
    console.error(JSON.stringify({ level: "error", msg: "magic_link_request_failed", error: String(err) }));
    return { error: "INTERNAL", email: rawEmail };
  }
  // Misma respuesta exista o no la cuenta (sin enumeración)
  redirect(localePath(locale, "/acceso/revisa-tu-correo"));
}
