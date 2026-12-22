import { timingSafeEqual } from "node:crypto";
import { guardarCopiaDiaria } from "@/servidor/copias";

export const dynamic = "force-dynamic";

/**
 * Copia de seguridad diaria. La llama cada madrugada el programador de tareas del alojamiento
 * (vercel.json → crons), que envía «Authorization: Bearer <CRON_SECRET>». Sin ese secreto, nada.
 */
export async function GET(peticion: Request) {
  const secreto = process.env.CRON_SECRET ?? "";
  const llega = peticion.headers.get("authorization") ?? "";
  const esperado = `Bearer ${secreto}`;
  const ok = secreto.length >= 16 && llega.length === esperado.length && timingSafeEqual(Buffer.from(llega), Buffer.from(esperado));
  if (!ok) return new Response("No autorizado", { status: 401 });
  try {
    const r = await guardarCopiaDiaria();
    return Response.json({ ok: true, ...r });
  } catch (e) {
    return Response.json({ ok: false, error: e instanceof Error ? e.message : "Error" }, { status: 500 });
  }
}
