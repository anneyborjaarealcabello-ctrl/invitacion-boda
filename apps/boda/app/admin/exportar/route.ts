import { obtenerInvitacion } from "@/servidor/invitacion";
import { informe } from "@/servidor/informe";
import { adminActual } from "@/servidor/sesion";
import { libroExcel, type Hoja } from "@/servidor/xlsx";

export const dynamic = "force-dynamic";

const ESTADO = { si: "Asistirá", no: "No asistirá", pendiente: "Pendiente" } as const;

/** Excel actualizado con 8 hojas, generado al momento desde la base de datos */
export async function GET() {
  if (!(await adminActual())) return new Response("No autorizado", { status: 401 });
  const inv = await obtenerInvitacion();
  const { resumen: r, personas, grupos } = await informe(inv.contenido);
  const preguntas = [...new Set(grupos.flatMap((g) => Object.keys(g.extra)))];

  const hojas: Hoja[] = [
    {
      nombre: "Resumen",
      anchos: [38, 14],
      filas: [
        ["Dato", "Valor"],
        ["Grupos invitados", r.grupos],
        ["Plazas previstas", r.previstos],
        ["Personas confirmadas", r.confirmados],
        ["Adultos confirmados", r.adultos],
        ["Niños confirmados", r.ninos],
        ["No asistirán", r.noAsisten],
        ["Personas pendientes de responder", r.pendientes],
        ["Grupos pendientes de responder", r.gruposPendientes],
        ["Menús infantiles", r.infantiles],
        ["Menús especiales", r.especiales],
        ["Personas con alergias o intolerancias", r.conAlergias],
        ["Personas con otras necesidades", r.conNecesidades],
        ["Plazas de autobús (ida)", r.busIda],
        ["Plazas de autobús (vuelta)", r.busVuelta],
        ...r.menus.map(([m, n]) => [`Menú: ${m}`, n] as [string, number]),
        ["Generado", new Date().toLocaleString("es-ES", { timeZone: "Europe/Madrid" })],
      ],
    },
    {
      nombre: "Invitados",
      anchos: [28, 30, 10, 14, 14],
      filas: [["Grupo", "Persona", "Niño/a", "Estado", "Añadido por el grupo"], ...personas.map((p) => [p.grupo, p.nombre, p.nino ? "Sí" : "", ESTADO[p.estado], p.anadida ? "Sí" : ""])],
    },
    {
      nombre: "Confirmaciones",
      anchos: [28, 12, 12, 22, ...preguntas.map(() => 24)],
      filas: [["Grupo", "Asistentes", "Ediciones", "Última respuesta", ...preguntas], ...grupos.filter((g) => g.respondido).map((g) => [g.nombre, g.asistentes, g.ediciones, new Date(g.actualizada).toLocaleString("es-ES", { timeZone: "Europe/Madrid" }), ...preguntas.map((q) => g.extra[q] ?? "")])],
    },
    {
      nombre: "Catering y alergias",
      anchos: [28, 30, 10, 18, 30, 30, 30],
      filas: [["Grupo", "Persona", "Niño/a", "Menú", "Alergias", "Intolerancias", "Otras necesidades"], ...personas.filter((p) => p.estado === "si").map((p) => [p.grupo, p.nombre, p.nino ? "Sí" : "", p.menu, p.alergias, p.intolerancias, p.necesidades])],
    },
    {
      nombre: "Menús infantiles y especiales",
      anchos: [28, 30, 18, 30],
      filas: [["Grupo", "Persona", "Menú", "Alergias o intolerancias"], ...personas.filter((p) => p.estado === "si" && p.menu && p.menu !== (inv.contenido.rsvp.menus[0] ?? "")).map((p) => [p.grupo, p.nombre, p.menu, [p.alergias, p.intolerancias].filter(Boolean).join(" · ")])],
    },
    {
      nombre: "Transporte",
      anchos: [28, 12, 26, 12, 26],
      filas: [
        ["Grupo", "Plazas ida", "Parada ida", "Plazas vuelta", "Parada vuelta"],
        ...grupos.filter((g) => g.busIda || g.busVuelta).map((g) => [g.nombre, g.busIda, g.paradaIda, g.busVuelta, g.paradaVuelta]),
        [],
        ["Por parada (ida)", "Plazas"],
        ...r.paradasIda,
        [],
        ["Por parada (vuelta)", "Plazas"],
        ...r.paradasVuelta,
      ],
    },
    {
      nombre: "Pendientes",
      anchos: [28, 40, 18, 12],
      filas: [["Grupo", "Personas", "Teléfono", "Enviado"], ...grupos.filter((g) => !g.respondido).map((g) => [g.nombre, personas.filter((p) => p.grupoId === g.id).map((p) => p.nombre).join(", "), g.telefono, g.enviado ? "Sí" : "No"])],
    },
    {
      nombre: "Comentarios",
      anchos: [28, 60, 30, 30],
      filas: [["Grupo", "Comentarios", "Canción", "Notas privadas"], ...grupos.filter((g) => g.comentarios || g.cancion || g.notas).map((g) => [g.nombre, g.comentarios, g.cancion, g.notas])],
    },
  ];

  const fecha = new Date().toISOString().slice(0, 10);
  return new Response(new Uint8Array(libroExcel(hojas)), {
    headers: {
      "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": `attachment; filename="boda-borja-y-anne-${fecha}.xlsx"`,
      "Cache-Control": "no-store",
    },
  });
}
