"use server";

import { revalidatePath } from "next/cache";
import { db } from "@/servidor/db";
import { obtenerInvitacion } from "@/servidor/invitacion";
import { exigirAdmin } from "@/servidor/sesion";

/** Publicar o volver a borrador. Los enlaces y las respuestas no cambian. */
export async function publicarAccion(publicar: boolean) {
  await exigirAdmin();
  await obtenerInvitacion();
  await db.invitacion.update({ where: { id: "boda" }, data: { estado: publicar ? "PUBLICADA" : "BORRADOR", publicadaEn: publicar ? new Date() : undefined } });
  revalidatePath("/", "layout");
}

/** Abrir o cerrar las confirmaciones sin cerrar la invitación */
export async function confirmacionesAccion(abiertas: boolean) {
  await exigirAdmin();
  await obtenerInvitacion();
  await db.invitacion.update({ where: { id: "boda" }, data: { confirmacionesAbiertas: abiertas } });
  revalidatePath("/", "layout");
}
