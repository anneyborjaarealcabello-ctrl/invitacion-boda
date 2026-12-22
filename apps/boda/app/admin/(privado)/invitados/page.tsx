import { Invitados } from "@/editor/invitados";
import { listarGrupos } from "@/servidor/grupos";

export default async function Page() {
  const grupos = await listarGrupos();
  return (
    <Invitados
      grupos={grupos.map((g) => ({
        id: g.id,
        nombre: g.nombre,
        maxAdultos: g.maxAdultos,
        maxNinos: g.maxNinos,
        telefono: g.telefono ?? "",
        notas: g.notas ?? "",
        respondido: !!g.respuesta,
        asistentes: g.respuesta?.personas.filter((p) => p.asiste).length ?? 0,
        personas: g.personas.filter((p) => !p.anadidaPorInvitado).map((p) => ({ id: p.id, nombre: p.nombre, nino: p.nino })),
        anadidas: g.personas.filter((p) => p.anadidaPorInvitado).map((p) => p.nombre),
      }))}
    />
  );
}
