import type { Metadata } from "next";
import { conEjemplo } from "@/contenido/ejemplo";
import { VistaPrevia } from "@/invitacion/vista-previa";
import { obtenerInvitacion } from "@/servidor/invitacion";
import { exigirAdmin } from "@/servidor/sesion";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Vista previa · Borja & Anne", robots: { index: false, follow: false } };

/**
 * Vista previa real: la invitación tal como la verá un invitado, aunque esté en borrador.
 * Con `?ejemplo=1`, los apartados vacíos se rellenan con textos de ejemplo (solo para verlos; no se guarda nada).
 */
export default async function Page({ searchParams }: { searchParams: Promise<{ ejemplo?: string }> }) {
  await exigirAdmin();
  const inv = await obtenerInvitacion();
  const ejemplo = (await searchParams).ejemplo === "1";
  return <VistaPrevia c={ejemplo ? conEjemplo(inv.contenido) : inv.contenido} estado={inv.estado} ejemplo={ejemplo} />;
}
