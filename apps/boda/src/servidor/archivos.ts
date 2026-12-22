import { randomBytes } from "node:crypto";
import sharp from "sharp";
import { borrar, guardar, leer as leerAlmacen } from "./almacen";
import { db } from "./db";

export const FOTO_MAX_BYTES = 20 * 1024 * 1024;
export const AUDIO_MAX_BYTES = 15 * 1024 * 1024;
const TAMANOS = [400, 800, 1600] as const;

const nuevaClave = () => randomBytes(16).toString("base64url");

/**
 * Foto subida → tres versiones WebP (400, 800 y 1600 px de lado mayor), girada según la cámara y
 * SIN datos EXIF (ni GPS ni modelo del móvil). El original no se guarda.
 */
export async function procesarFoto(archivo: File) {
  return procesarFotoDatos(Buffer.from(await archivo.arrayBuffer()), archivo.name);
}

async function procesarFotoDatos(datos: Buffer, nombreOriginal: string) {
  if (datos.length > FOTO_MAX_BYTES) throw new Error("La foto pesa más de 20 MB.");
  let meta: sharp.Metadata;
  try {
    meta = await sharp(datos).metadata();
  } catch {
    throw new Error("No reconocemos el formato. Usa una foto JPG, PNG o WebP.");
  }
  if (!meta.format || !["jpeg", "png", "webp", "heif", "avif"].includes(meta.format)) throw new Error("No reconocemos el formato. Usa una foto JPG, PNG o WebP.");
  const clave = nuevaClave();
  let ancho = 0;
  let alto = 0;
  try {
    for (const t of TAMANOS) {
      const { data, info } = await sharp(datos).rotate().resize({ width: t, height: t, fit: "inside", withoutEnlargement: true }).webp({ quality: t === 400 ? 72 : 80 }).toBuffer({ resolveWithObject: true });
      await guardar(`${clave}-${t}.webp`, data, "image/webp");
      if (t === 1600) {
        ancho = info.width;
        alto = info.height;
      }
    }
  } catch {
    await Promise.all(TAMANOS.map((t) => borrar(`${clave}-${t}.webp`)));
    throw new Error("No hemos podido procesar esa foto. Prueba con otra o guárdala como JPG.");
  }
  const fila = await db.archivo.create({ data: { tipo: "FOTO", clave, mime: "image/webp", bytes: datos.length, ancho, alto, nombreOriginal: nombreOriginal.slice(0, 200) } });
  return { id: fila.id, clave, ancho, alto, nombre: fila.nombreOriginal };
}

const AUDIOS: { ext: string; mime: string; firma: (b: Buffer) => boolean }[] = [
  { ext: "mp3", mime: "audio/mpeg", firma: (b) => b.subarray(0, 3).toString("latin1") === "ID3" || (b[0] === 0xff && (b[1]! & 0xe0) === 0xe0) },
  { ext: "m4a", mime: "audio/mp4", firma: (b) => b.subarray(4, 8).toString("latin1") === "ftyp" },
  { ext: "ogg", mime: "audio/ogg", firma: (b) => b.subarray(0, 4).toString("latin1") === "OggS" },
  { ext: "wav", mime: "audio/wav", firma: (b) => b.subarray(0, 4).toString("latin1") === "RIFF" && b.subarray(8, 12).toString("latin1") === "WAVE" },
  { ext: "aac", mime: "audio/aac", firma: (b) => b[0] === 0xff && (b[1]! & 0xf6) === 0xf0 },
];

/** Canción propia: se comprueba que de verdad es audio (por su contenido, no solo por el nombre) */
export async function procesarAudio(archivo: File) {
  return procesarAudioDatos(Buffer.from(await archivo.arrayBuffer()), archivo.name);
}

async function procesarAudioDatos(datos: Buffer, nombreOriginal: string) {
  if (datos.length > AUDIO_MAX_BYTES) throw new Error("La canción pesa más de 15 MB. Prueba con un MP3 o M4A más ligero.");
  const tipo = AUDIOS.find((a) => a.firma(datos));
  if (!tipo) throw new Error("No reconocemos el formato. Usa un archivo MP3, M4A, AAC, OGG o WAV.");
  const clave = nuevaClave();
  await guardar(`${clave}.${tipo.ext}`, datos, tipo.mime);
  const fila = await db.archivo.create({ data: { tipo: "AUDIO", clave: `${clave}.${tipo.ext}`, mime: tipo.mime, bytes: datos.length, nombreOriginal: nombreOriginal.slice(0, 200) } });
  return { id: fila.id, clave: fila.clave, mime: tipo.mime, nombre: fila.nombreOriginal };
}

/** Nombre temporal para una subida directa desde el navegador */
export const nombreSubida = () => `subidas/${randomBytes(18).toString("base64url")}`;

/**
 * Termina una subida directa: lee lo subido, lo comprueba y procesa igual que si hubiera llegado por
 * el formulario (fotos en tres tamaños sin EXIF; audio comprobado por su contenido) y borra el temporal.
 */
export async function procesarSubida(nombre: string, tipo: "foto" | "audio", nombreOriginal: string) {
  if (!/^subidas\/[A-Za-z0-9_-]{16,40}$/.test(nombre)) throw new Error("Subida no válida.");
  const datos = await leerAlmacen(nombre);
  if (!datos) throw new Error("No ha llegado el archivo. Vuelve a intentarlo.");
  try {
    return tipo === "foto" ? await procesarFotoDatos(datos, nombreOriginal) : await procesarAudioDatos(datos, nombreOriginal);
  } finally {
    await borrar(nombre);
  }
}

export async function borrarArchivo(id: string) {
  const a = await db.archivo.findUnique({ where: { id } });
  if (!a) return;
  if (a.tipo === "FOTO") await Promise.all(TAMANOS.map((t) => borrar(`${a.clave}-${t}.webp`)));
  else await borrar(a.clave);
  await db.archivo.delete({ where: { id } });
}

/** Mime de un archivo guardado, por su extensión */
export function mimeDe(nombre: string) {
  if (nombre.endsWith(".webp")) return "image/webp";
  return AUDIOS.find((a) => nombre.endsWith(`.${a.ext}`))?.mime ?? "application/octet-stream";
}
