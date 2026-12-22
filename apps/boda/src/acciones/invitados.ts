"use server";

import { revalidatePath } from "next/cache";
import { db } from "@/servidor/db";
import { GrupoZ, guardarGrupo, leerLista, nuevoToken, type GrupoEntrada } from "@/servidor/grupos";
import { exigirAdmin } from "@/servidor/sesion";

type R = { ok: true } | { ok: false; error: string };

export async function guardarGrupoAccion(id: string | null, entrada: GrupoEntrada): Promise<R> {
  await exigirAdmin();
  const r = GrupoZ.safeParse(entrada);
  if (!r.success) return { ok: false, error: r.error.issues[0]?.message ?? "Revisa los datos del grupo." };
  if (r.data.personas.length === 0) return { ok: false, error: "Añade al menos una persona." };
  await guardarGrupo(id, r.data);
  revalidatePath("/admin", "layout");
  return { ok: true };
}

export async function importarListaAccion(texto: string): Promise<{ ok: true; creados: number } | { ok: false; error: string }> {
  await exigirAdmin();
  const grupos = leerLista(texto);
  if (grupos.length === 0) return { ok: false, error: "No hemos encontrado ningún grupo. Escribe uno por línea: «Familia García: Luis, Marta, Pablo (niño)»." };
  if (grupos.length > 300) return { ok: false, error: "Como máximo 300 grupos de una vez." };
  for (const g of grupos) await guardarGrupo(null, g);
  revalidatePath("/admin", "layout");
  return { ok: true, creados: grupos.length };
}

export async function borrarGrupoAccion(id: string): Promise<R> {
  await exigirAdmin();
  await db.grupo.delete({ where: { id } });
  revalidatePath("/admin", "layout");
  return { ok: true };
}

/** Enlace nuevo para un grupo (el anterior deja de funcionar): si se ha compartido por error */
export async function nuevoEnlaceAccion(id: string): Promise<R> {
  await exigirAdmin();
  await db.grupo.update({ where: { id }, data: { token: nuevoToken(), enviadoEn: null } });
  await db.historial.create({ data: { grupoId: id, autor: "NOVIOS", resumen: "Enlace renovado (el anterior ya no funciona)" } });
  revalidatePath("/admin", "layout");
  return { ok: true };
}

export async function marcarEnviadoAccion(id: string, enviado: boolean): Promise<R> {
  await exigirAdmin();
  await db.grupo.update({ where: { id }, data: { enviadoEn: enviado ? new Date() : null } });
  revalidatePath("/admin", "layout");
  return { ok: true };
}
