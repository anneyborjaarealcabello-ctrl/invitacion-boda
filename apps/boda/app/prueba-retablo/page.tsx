// TEMPORAL (solo en desarrollo): previsualizar la colección Retablo con la invitación guardada. Se borra después.
import { notFound } from "next/navigation";
import { conEjemplo } from "@/contenido/ejemplo";
import { VistaPrevia } from "@/invitacion/vista-previa";
import { obtenerInvitacion } from "@/servidor/invitacion";

export const dynamic = "force-dynamic";

export default async function Page() {
  if (process.env.NODE_ENV === "production") notFound();
  const inv = await obtenerInvitacion();
  const c = conEjemplo(inv.contenido);
  return <VistaPrevia c={{ ...c, diseno: { ...c.diseno, tarjeta: "E" } }} estado={inv.estado} ejemplo />;
}
