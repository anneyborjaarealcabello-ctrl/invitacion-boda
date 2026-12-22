import { mimeDe } from "@/servidor/archivos";
import { respuestaArchivo } from "@/servidor/almacen";

/**
 * Fotos y canción guardadas. Nombres aleatorios: no se pueden adivinar. En local las sirve el propio
 * servidor; publicada, redirige al almacenamiento en internet (ver servidor/almacen.ts).
 */
export async function GET(peticion: Request, { params }: { params: Promise<{ nombre: string }> }) {
  const { nombre } = await params;
  const r = await respuestaArchivo(nombre, peticion.headers.get("range"), mimeDe(nombre));
  return r ?? new Response("No encontrado", { status: 404 });
}
