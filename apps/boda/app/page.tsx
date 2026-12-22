import type { Metadata } from "next";
import { Proximamente } from "@/invitacion/proximamente";
import { metadatosInvitacion } from "@/invitacion/metadatos";
import { InvitacionPublica } from "@/invitacion/publica";
import { obtenerInvitacion } from "@/servidor/invitacion";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const inv = await obtenerInvitacion();
  return inv.estado === "PUBLICADA" ? metadatosInvitacion(inv.contenido) : { title: "Próximamente", robots: { index: false, follow: false } };
}

/** Enlace general: con «enlace único» activado, cada invitado confirma aquí escribiendo su nombre; si no, cada familia lo hace desde su enlace personal */
export default async function Page() {
  const inv = await obtenerInvitacion();
  if (inv.estado !== "PUBLICADA") return <Proximamente />;
  return <InvitacionPublica c={inv.contenido} cerrado={!inv.confirmacionesAbiertas} />;
}
