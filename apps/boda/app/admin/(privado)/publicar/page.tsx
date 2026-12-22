import { Publicar } from "@/editor/publicar";
import { listarGrupos } from "@/servidor/grupos";
import { obtenerInvitacion } from "@/servidor/invitacion";

export default async function Page() {
  const [inv, grupos] = await Promise.all([obtenerInvitacion(), listarGrupos()]);
  const base = (process.env.BODA_URL || "http://localhost:3002").replace(/\/$/, "");
  return (
    <Publicar
      base={base}
      estado={inv.estado}
      abiertas={inv.confirmacionesAbiertas}
      novios={`${inv.contenido.novios.nombreA} y ${inv.contenido.novios.nombreB}`}
      grupos={grupos.map((g) => ({ id: g.id, nombre: g.nombre, token: g.token, telefono: g.telefono ?? "", enviado: !!g.enviadoEn, respondido: !!g.respuesta }))}
    />
  );
}
