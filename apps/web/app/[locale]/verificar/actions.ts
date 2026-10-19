"use server";

import { prisma } from "@inv/db";
import { headers } from "next/headers";
import { AppError } from "@/lib/errors";
import { confirmEmailVerification } from "@/server/invitations/email-verification";
import { createRateLimiter } from "@/server/security/rate-limit";

export interface VerifyState {
  status: "idle" | "verified" | "invalid" | "rate_limited" | "error";
}

// RF-15: 20 intentos de confirmación por IP cada 10 min (un token de 256 bits no es adivinable,
// pero se limita igualmente el abuso del endpoint)
const limiter = createRateLimiter({ limit: 20, windowMs: 10 * 60 * 1000 });

export async function confirmEmail(_prev: VerifyState, formData: FormData): Promise<VerifyState> {
  const h = await headers();
  const ip = h.get("x-forwarded-for")?.split(",")[0]?.trim() || h.get("x-real-ip") || "local";
  if (!limiter.hit(ip)) return { status: "rate_limited" };

  const token = String(formData.get("token") ?? "");
  try {
    await confirmEmailVerification(prisma, token, new Date());
    return { status: "verified" };
  } catch (err) {
    if (err instanceof AppError && err.code === "NOT_FOUND") return { status: "invalid" };
    console.error(JSON.stringify({ level: "error", msg: "email_verification_failed", error: String(err) }));
    return { status: "error" };
  }
}
