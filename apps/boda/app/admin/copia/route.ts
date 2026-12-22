import { cifrarCopia, datosCopia } from "@/servidor/copias";
import { adminActual } from "@/servidor/sesion";

export const dynamic = "force-dynamic";

/**
 * Copia de seguridad manual (solo los novios): todo lo de la invitación en un archivo cifrado para
 * guardarlo donde queráis. Se restaura con scripts/restaurar-copia.ts y la clave de la invitación.
 */
export async function GET() {
  if (!(await adminActual())) return new Response("No autorizado", { status: 401 });
  const datos = cifrarCopia(await datosCopia());
  const dia = new Date().toISOString().slice(0, 10);
  return new Response(new Uint8Array(datos), {
    headers: {
      "Content-Type": "application/octet-stream",
      "Content-Disposition": `attachment; filename="copia-invitacion-borja-y-anne-${dia}.bin"`,
      "Cache-Control": "no-store",
    },
  });
}
