import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Proximamente } from "@/invitacion/proximamente";
import { metadatosInvitacion } from "@/invitacion/metadatos";
import { InvitacionPublica } from "@/invitacion/publica";
import { obtenerInvitacion } from "@/servidor/invitacion";
import { grupoPorToken } from "@/servidor/respuestas";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const inv = await obtenerInvitacion();
  return inv.estado === "PUBLICADA" ? metadatosInvitacion(inv.contenido) : { title: "Próximamente", robots: { index: false, follow: false } };
}

/** Enlace personal de una familia o grupo: la invitación con su formulario */
export default async function Page({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const inv = await obtenerInvitacion();
  if (inv.estado !== "PUBLICADA") return <Proximamente />;
  const grupo = await grupoPorToken(token);
  if (!grupo) notFound();
  return <InvitacionPublica c={inv.contenido} grupo={grupo} cerrado={!inv.confirmacionesAbiertas} />;
}
