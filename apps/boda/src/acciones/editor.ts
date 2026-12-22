"use server";

import { revalidatePath } from "next/cache";
import { ContenidoZ, type RefFoto } from "@/contenido/modelo";
import { idYoutube } from "@/contenido/youtube";
import { urlSubida } from "@/servidor/almacen";
import { AUDIO_MAX_BYTES, FOTO_MAX_BYTES, borrarArchivo, nombreSubida, procesarAudio, procesarFoto, procesarSubida } from "@/servidor/archivos";
import { db } from "@/servidor/db";
import { guardarContenido } from "@/servidor/invitacion";
import { exigirAdmin } from "@/servidor/sesion";

export type Resultado<T = undefined> = { ok: true; datos: T } | { ok: false; error: string };

/** Guarda todo el contenido (lo llama el guardado automático del editor) */
export async function guardarAccion(contenido: unknown, version: number): Promise<Resultado<{ version: number }> | { ok: false; error: "conflicto" }> {
  await exigirAdmin();
  const r = ContenidoZ.safeParse(contenido);
  if (!r.success) return { ok: false, error: `Hay un dato que no es válido: ${r.error.issues[0]?.path.join(" › ") ?? ""}` };
  const g = await guardarContenido(r.data, version);
  if (!g.ok) return { ok: false, error: "conflicto" };
  revalidatePath("/", "layout");
  return { ok: true, datos: { version: g.version } };
}

export async function subirFotoAccion(datos: FormData): Promise<Resultado<RefFoto & { id: string }>> {
  await exigirAdmin();
  const f = datos.get("archivo");
  if (!(f instanceof File) || f.size === 0) return { ok: false, error: "Elige una foto." };
  try {
    const r = await procesarFoto(f);
    return { ok: true, datos: { id: r.id, clave: r.clave, ancho: r.ancho, alto: r.alto, x: 50, y: 50, zoom: 1, alt: "", pie: "" } };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "No se ha podido subir la foto." };
  }
}

export async function subirAudioAccion(datos: FormData): Promise<Resultado<{ id: string; clave: string; mime: string; nombre: string }>> {
  await exigirAdmin();
  if (datos.get("derechos") !== "si") return { ok: false, error: "Confirma que tenéis los derechos para usar esta canción." };
  const f = datos.get("archivo");
  if (!(f instanceof File) || f.size === 0) return { ok: false, error: "Elige un archivo de audio." };
  try {
    return { ok: true, datos: await procesarAudio(f) };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "No se ha podido subir la canción." };
  }
}

/**
 * Prepara una subida: publicada, devuelve una dirección para que el navegador suba el archivo
 * directamente al almacenamiento en internet; en local, null (se sube por el formulario de siempre).
 */
export async function prepararSubidaAccion(tipo: "foto" | "audio", bytes: number): Promise<Resultado<{ nombre: string; url: string } | null>> {
  await exigirAdmin();
  if (bytes > (tipo === "foto" ? FOTO_MAX_BYTES : AUDIO_MAX_BYTES)) return { ok: false, error: tipo === "foto" ? "La foto pesa más de 20 MB." : "La canción pesa más de 15 MB. Prueba con un MP3 o M4A más ligero." };
  const nombre = nombreSubida();
  const url = urlSubida(nombre);
  return { ok: true, datos: url ? { nombre, url } : null };
}

/** Termina una subida directa (ver prepararSubidaAccion) */
export async function terminarSubidaAccion(nombre: string, tipo: "foto" | "audio", nombreOriginal: string, derechos = false): Promise<Resultado<RefFoto & { id: string; mime?: string; nombre?: string }>> {
  await exigirAdmin();
  if (tipo === "audio" && !derechos) return { ok: false, error: "Confirma que tenéis los derechos para usar esta canción." };
  try {
    const r = await procesarSubida(nombre, tipo, nombreOriginal);
    if ("ancho" in r) return { ok: true, datos: { id: r.id, clave: r.clave, ancho: r.ancho, alto: r.alto, x: 50, y: 50, zoom: 1, alt: "", pie: "" } };
    return { ok: true, datos: { id: r.id, clave: r.clave, ancho: 1, alto: 1, x: 50, y: 50, zoom: 1, alt: "", pie: "", mime: r.mime, nombre: r.nombre } };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : "No se ha podido subir." };
  }
}

export async function borrarArchivoAccion(id: string): Promise<Resultado> {
  await exigirAdmin();
  await borrarArchivo(id);
  return { ok: true, datos: undefined };
}

export async function bibliotecaAccion() {
  await exigirAdmin();
  return db.archivo.findMany({ where: { tipo: "FOTO" }, orderBy: { creadoEn: "desc" }, select: { id: true, clave: true, ancho: true, alto: true, nombreOriginal: true } });
}

/**
 * Comprueba un enlace de YouTube con el servicio público oEmbed de YouTube (sin claves ni
 * cuentas): si el vídeo existe y permite insertarse, devuelve su título.
 */
export async function comprobarYoutubeAccion(enlace: string): Promise<Resultado<{ id: string; titulo: string; url: string }>> {
  await exigirAdmin();
  const id = idYoutube(enlace);
  if (!id) return { ok: false, error: "No parece un enlace de YouTube. Cópialo desde «Compartir» en YouTube." };
  const url = `https://www.youtube.com/watch?v=${id}`;
  try {
    const r = await fetch(`https://www.youtube.com/oembed?format=json&url=${encodeURIComponent(url)}`, { cache: "no-store", signal: AbortSignal.timeout(8000) });
    if (r.status === 401 || r.status === 403) return { ok: false, error: "Este vídeo no permite reproducirse fuera de YouTube. Elige otro." };
    if (r.status === 404 || r.status === 400) return { ok: false, error: "Ese vídeo no existe o es privado." };
    if (!r.ok) return { ok: true, datos: { id, titulo: "", url } };
    const j = (await r.json()) as { title?: string };
    return { ok: true, datos: { id, titulo: (j.title ?? "").slice(0, 200), url } };
  } catch {
    // sin conexión con YouTube: se guarda igual; la vista previa dirá si se puede reproducir
    return { ok: true, datos: { id, titulo: "", url } };
  }
}
