import { Editor } from "@/editor/editor";
import { db } from "@/servidor/db";
import { obtenerInvitacion } from "@/servidor/invitacion";

export default async function Page() {
  const inv = await obtenerInvitacion();
  const biblioteca = await db.archivo.findMany({ where: { tipo: "FOTO" }, orderBy: { creadoEn: "desc" }, select: { id: true, clave: true, ancho: true, alto: true, nombreOriginal: true } });
  return <Editor inicial={inv.contenido} version={inv.version} biblioteca={biblioteca.map((f) => ({ ...f, ancho: f.ancho ?? 0, alto: f.alto ?? 0 }))} />;
}
