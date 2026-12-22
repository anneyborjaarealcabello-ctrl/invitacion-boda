import { createHash, randomBytes, scrypt as scryptCb, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { db } from "./db";
import { crearLimite } from "./limite";

const scrypt = promisify(scryptCb) as (p: string, s: Buffer, l: number) => Promise<Buffer>;
const COOKIE = "boda_sesion";
const DURACION_MS = 30 * 24 * 60 * 60 * 1000; // 30 días: podéis volver cuando queráis

export async function hashContrasena(c: string) {
  const sal = randomBytes(16);
  const h = await scrypt(c, sal, 64);
  return `scrypt.${sal.toString("base64")}.${h.toString("base64")}`;
}

async function comprobarContrasena(c: string, guardado: string) {
  const [tipo, sal, h] = guardado.split(".");
  if (tipo !== "scrypt" || !sal || !h) return false;
  const calculado = await scrypt(c, Buffer.from(sal, "base64"), 64);
  const esperado = Buffer.from(h, "base64");
  return esperado.length === calculado.length && timingSafeEqual(esperado, calculado);
}

const huellaToken = (t: string) => createHash("sha256").update(t).digest("base64url");
const intentos = crearLimite({ maximo: 8, ventanaMs: 15 * 60 * 1000 });

export async function ipCliente() {
  const h = await headers();
  return (h.get("x-forwarded-for") ?? "").split(",")[0]?.trim() || h.get("x-real-ip") || "local";
}

/** ¿Hay ya alguien dado de alta? (si no, el editor ofrece crear la cuenta) */
export const hayAdmins = async () => (await db.admin.count()) > 0;

export async function crearSesion(adminId: string) {
  const token = randomBytes(32).toString("base64url");
  await db.sesion.create({ data: { id: huellaToken(token), adminId, expira: new Date(Date.now() + DURACION_MS) } });
  (await cookies()).set(COOKIE, token, { httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax", path: "/", maxAge: DURACION_MS / 1000 });
}

export async function entrar(usuario: string, contrasena: string): Promise<"ok" | "mal" | "bloqueado"> {
  const ip = await ipCliente();
  const claveUsuario = `u:${usuario.trim().toLowerCase()}`;
  if (intentos.superado(ip) || intentos.superado(claveUsuario)) return "bloqueado";
  const admin = await db.admin.findUnique({ where: { usuario: usuario.trim().toLowerCase() } });
  // se calcula igual aunque el usuario no exista (mismo tiempo de respuesta)
  const ok = await comprobarContrasena(contrasena, admin?.hash ?? "scrypt.AAAAAAAAAAAAAAAAAAAAAA==.AAAA");
  if (!admin || !ok) {
    // solo cuentan los intentos fallidos
    intentos.anotar(ip);
    intentos.anotar(claveUsuario);
    return "mal";
  }
  await crearSesion(admin.id);
  return "ok";
}

export async function salir() {
  const jar = await cookies();
  const t = jar.get(COOKIE)?.value;
  if (t) await db.sesion.deleteMany({ where: { id: huellaToken(t) } });
  jar.delete(COOKIE);
}

export async function adminActual() {
  const t = (await cookies()).get(COOKIE)?.value;
  if (!t) return null;
  const s = await db.sesion.findUnique({ where: { id: huellaToken(t) }, include: { admin: true } });
  if (!s || s.expira < new Date()) return null;
  return s.admin;
}

/** Para páginas y acciones del editor: sin sesión, a la pantalla de entrada */
export async function exigirAdmin() {
  const a = await adminActual();
  if (!a) redirect("/admin/entrar");
  return a;
}
