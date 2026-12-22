import { cache } from "react";
import { contenidoInicial, leerContenido, type Contenido } from "@/contenido/modelo";
import { Prisma } from "@/generated/prisma";
import { db } from "./db";

async function leerOCrear() {
  const fila = await db.invitacion.findUnique({ where: { id: "boda" } });
  if (fila) return fila;
  try {
    return await db.invitacion.create({ data: { id: "boda", contenido: contenidoInicial() } });
  } catch (e) {
    // dos peticiones a la vez la primera vez: la otra ya la ha creado
    if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2002") return db.invitacion.findUniqueOrThrow({ where: { id: "boda" } });
    throw e;
  }
}

/** La invitación (se crea la primera vez con los nombres y la fecha reales). Una lectura por petición. */
export const obtenerInvitacion = cache(async () => {
  const fila = await leerOCrear();
  return { ...fila, contenido: leerContenido(fila.contenido) };
});

export type InvitacionLeida = Awaited<ReturnType<typeof obtenerInvitacion>>;

/**
 * Guarda el contenido si nadie lo ha cambiado desde que se abrió (versión). Así, si estáis los dos
 * editando a la vez, no se pisan los cambios sin avisar.
 */
export async function guardarContenido(contenido: Contenido, version: number): Promise<{ ok: true; version: number } | { ok: false; motivo: "conflicto" }> {
  const r = await db.invitacion.updateMany({ where: { id: "boda", version }, data: { contenido, version: { increment: 1 } } });
  if (r.count === 0) return { ok: false, motivo: "conflicto" };
  return { ok: true, version: version + 1 };
}
