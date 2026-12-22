"use client";

/**
 * Sube una foto o la canción. Publicada, el archivo va directamente del navegador al almacenamiento
 * en internet (sin el límite de tamaño del servidor) y después el servidor lo procesa; en local,
 * por el formulario de siempre.
 */
import { prepararSubidaAccion, subirAudioAccion, subirFotoAccion, terminarSubidaAccion } from "@/acciones/editor";

export async function subirArchivo(archivo: File, tipo: "foto" | "audio") {
  const p = await prepararSubidaAccion(tipo, archivo.size);
  if (!p.ok) return p;
  if (p.datos) {
    const r = await fetch(p.datos.url, { method: "PUT", body: archivo, headers: { "Content-Type": archivo.type || "application/octet-stream" } });
    if (!r.ok) return { ok: false as const, error: "No se ha podido subir (¿se ha cortado la conexión?). Vuelve a intentarlo." };
    return terminarSubidaAccion(p.datos.nombre, tipo, archivo.name, tipo === "audio");
  }
  const datos = new FormData();
  datos.set("archivo", archivo);
  if (tipo === "audio") {
    datos.set("derechos", "si");
    return subirAudioAccion(datos);
  }
  return subirFotoAccion(datos);
}
