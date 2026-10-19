/**
 * Configuración de Auth.js v5 (D-9: acceso al panel por enlace mágico, sin contraseñas).
 *
 * - Sesiones en base de datos (tabla Session): revocables y sin datos personales en la cookie.
 * - Cookies httpOnly, SameSite=Lax y `__Secure-` en https (valores por defecto de Auth.js).
 * - Tokens de verificación hasheados, de un solo uso y con caducidad de 15 min (Auth.js + proveedor).
 * - Solo las parejas registradas pueden iniciar sesión; el resto no recibe correo y ve la misma
 *   pantalla (sin enumeración de cuentas).
 */
import { PrismaAdapter } from "@auth/prisma-adapter";
import { prisma } from "@inv/db";
import NextAuth from "next-auth";
import { serverEnv } from "@/lib/env";
import { isCoupleEmail, linkCoupleToUser } from "../couples/couples";
import { createMailer } from "../mail/mailer";
import { magicLinkProvider } from "./magic-link";

export const SESSION_MAX_AGE_SECONDS = 30 * 24 * 60 * 60;

// Auth.js construye las URLs (enlace mágico, redirecciones) con AUTH_URL si existe; si no, con
// las cabeceras Host/X-Forwarded-Host de la petición, que un cliente puede falsear detrás de
// ciertos proxys. Se fija siempre al origen público configurado (APP_URL).
if (!process.env.AUTH_URL && process.env.APP_URL) process.env.AUTH_URL = process.env.APP_URL;

export const { handlers, auth, signIn, signOut } = NextAuth({
  adapter: PrismaAdapter(prisma),
  session: { strategy: "database", maxAge: SESSION_MAX_AGE_SECONDS, updateAge: 24 * 60 * 60 },
  // La app siempre se sirve detrás de un host conocido (APP_URL); necesario fuera de Vercel
  trustHost: true,
  providers: [
    magicLinkProvider(() => {
      const env = serverEnv();
      return {
        mailer: createMailer(env),
        isCoupleEmail: (email) => isCoupleEmail(prisma, email),
        appOrigin: env.APP_URL,
      };
    }),
  ],
  pages: {
    signIn: "/acceso",
    verifyRequest: "/acceso/revisa-tu-correo",
    error: "/acceso/error",
  },
  callbacks: {
    async signIn({ user, email }) {
      // Solicitud del enlace: siempre "aceptada" (el filtrado está en el envío) → sin enumeración
      if (email?.verificationRequest) return true;
      // Uso del enlace: defensa en profundidad, solo emails de parejas
      return Boolean(user.email) && (await isCoupleEmail(prisma, user.email as string));
    },
  },
  events: {
    async signIn({ user }) {
      if (user.id && user.email) await linkCoupleToUser(prisma, user.id, user.email);
    },
  },
});
