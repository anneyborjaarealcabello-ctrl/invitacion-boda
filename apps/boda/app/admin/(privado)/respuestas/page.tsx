import { Respuestas } from "@/editor/respuestas";
import { obtenerInvitacion } from "@/servidor/invitacion";
import { informe } from "@/servidor/informe";

export default async function Page() {
  const inv = await obtenerInvitacion();
  const datos = await informe(inv.contenido);
  return <Respuestas datos={datos} abiertas={inv.confirmacionesAbiertas} />;
}
