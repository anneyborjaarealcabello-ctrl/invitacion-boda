"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { db } from "@/servidor/db";
import { crearSesion, entrar, hashContrasena, hayAdmins, salir } from "@/servidor/sesion";

export interface EstadoForm {
  error?: string;
}

export async function entrarAccion(_: EstadoForm, datos: FormData): Promise<EstadoForm> {
  const usuario = String(datos.get("usuario") ?? "");
  const contrasena = String(datos.get("contrasena") ?? "");
  const r = await entrar(usuario, contrasena);
  if (r === "bloqueado") return { error: "Demasiados intentos. Espera unos minutos y vuelve a probar." };
  if (r === "mal") return { error: "El usuario o la contraseña no son correctos." };
  redirect("/admin");
}

const AltaZ = z.object({
  usuario: z.string().trim().toLowerCase().min(2, "Escribe un nombre de usuario").max(60),
  contrasena: z.string().min(10, "La contraseña debe tener al menos 10 caracteres").max(200),
  repetir: z.string(),
  codigo: z.string().optional(),
});

/**
 * Primera vez: crear la cuenta de los novios. En producción exige el código de alta
 * (BODA_CODIGO_ALTA), para que nadie más pueda adelantarse. Después se pueden añadir más cuentas desde el editor.
 */
export async function altaAccion(_: EstadoForm, datos: FormData): Promise<EstadoForm> {
  if (await hayAdmins()) return { error: "La cuenta ya está creada. Entra con tu usuario y contraseña." };
  const r = AltaZ.safeParse(Object.fromEntries(datos));
  if (!r.success) return { error: r.error.issues[0]?.message ?? "Revisa los datos." };
  if (r.data.contrasena !== r.data.repetir) return { error: "Las dos contraseñas no coinciden." };
  const codigo = process.env.BODA_CODIGO_ALTA ?? "";
  if (process.env.NODE_ENV === "production" && (!codigo || r.data.codigo !== codigo)) return { error: "El código de alta no es correcto." };
  const admin = await db.admin.create({ data: { usuario: r.data.usuario, hash: await hashContrasena(r.data.contrasena) } });
  await crearSesion(admin.id);
  redirect("/admin");
}

export async function salirAccion() {
  await salir();
  redirect("/admin/entrar");
}
