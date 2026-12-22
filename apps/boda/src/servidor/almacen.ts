import { mkdir, readdir, readFile, rm, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { borrarS3, leerS3, listarS3, subirS3, urlSubidaS3, type ConfigS3 } from "./s3";

/**
 * Almacenamiento de fotos, música y copias de seguridad, con dos modos (BODA_ALMACENAMIENTO):
 *  - «local» (desarrollo y pruebas): carpeta apps/boda/.datos/archivos del propio ordenador;
 *  - «s3» (publicada): un servicio de almacenamiento en internet compatible con S3 (Backblaze B2,
 *    Cloudflare R2…), para que nada dependa del ordenador de los novios.
 * El resto de la aplicación solo usa estas funciones: cambiar de modo no cambia nada más.
 *
 * Nombres: archivos de la invitación en la raíz (aleatorios, imposibles de adivinar); subidas en
 * curso en «subidas/»; copias de seguridad en «copias/» (cifradas).
 */
const CARPETA = process.env.BODA_CARPETA_ARCHIVOS || join(process.cwd(), ".datos", "archivos");
const ARCHIVO = /^[A-Za-z0-9_-]{8,80}\.(webp|mp3|m4a|aac|ogg|wav)$/;
const SUBIDA = /^subidas\/[A-Za-z0-9_-]{16,40}$/;
const COPIA = /^copias\/copia-\d{4}-\d{2}-\d{2}\.bin$/;

export const nombreValido = (n: string) => ARCHIVO.test(n);
const nombrePermitido = (n: string) => ARCHIVO.test(n) || SUBIDA.test(n) || COPIA.test(n);

export function modoAlmacen(): "local" | "s3" {
  return process.env.BODA_ALMACENAMIENTO === "s3" ? "s3" : "local";
}

function configS3(): ConfigS3 {
  const c = { endpoint: process.env.BODA_S3_ENDPOINT ?? "", region: process.env.BODA_S3_REGION ?? "", cubo: process.env.BODA_S3_CUBO ?? "", claveId: process.env.BODA_S3_CLAVE_ID ?? "", claveSecreta: process.env.BODA_S3_CLAVE_SECRETA ?? "" };
  const falta = Object.entries(c).find(([, v]) => !v);
  if (falta) throw new Error(`Falta configurar el almacenamiento (${falta[0]})`);
  return c;
}

/** Dirección pública del cubo (si lo hay): los invitados descargan fotos y música directamente de ahí */
const urlPublica = () => (process.env.BODA_S3_URL_PUBLICA ?? "").replace(/\/+$/, "");

export async function guardar(nombre: string, datos: Buffer, tipo = "application/octet-stream") {
  if (!nombrePermitido(nombre)) throw new Error("Nombre de archivo no válido");
  if (modoAlmacen() === "s3") return subirS3(configS3(), nombre, datos, tipo);
  const ruta = join(CARPETA, ...nombre.split("/"));
  await mkdir(dirname(ruta), { recursive: true });
  await writeFile(ruta, datos);
}

export async function leer(nombre: string): Promise<Buffer | null> {
  if (!nombrePermitido(nombre)) return null;
  if (modoAlmacen() === "s3") {
    const r = await leerS3(configS3(), nombre);
    return r ? Buffer.from(await r.arrayBuffer()) : null;
  }
  try {
    return await readFile(join(CARPETA, ...nombre.split("/")));
  } catch {
    return null;
  }
}

export async function borrar(nombre: string) {
  if (!nombrePermitido(nombre)) return;
  if (modoAlmacen() === "s3") return borrarS3(configS3(), nombre);
  await rm(join(CARPETA, ...nombre.split("/")), { force: true });
}

/** Nombres guardados con un prefijo (p. ej. «copias/») */
export async function listar(prefijo: string): Promise<string[]> {
  if (modoAlmacen() === "s3") return listarS3(configS3(), prefijo);
  try {
    const carpeta = prefijo.replace(/\/$/, "");
    return (await readdir(join(CARPETA, carpeta))).map((n) => `${carpeta}/${n}`);
  } catch {
    return [];
  }
}

/**
 * Subida directa desde el navegador al almacenamiento (solo en modo «s3»): así las fotos del móvil
 * y la canción no pasan por el servidor, que en el alojamiento gratuito solo admite ~4,5 MB por
 * petición. En modo local devuelve null y se sube como siempre.
 */
export function urlSubida(nombre: string): string | null {
  if (!SUBIDA.test(nombre) || modoAlmacen() !== "s3") return null;
  return urlSubidaS3(configS3(), nombre);
}

/**
 * Respuesta para /archivos/<nombre>: en internet, una redirección a la dirección pública del cubo
 * (rápida y sin pasar por el servidor); si no hay dirección pública, el servidor la sirve él mismo
 * (con descarga por partes para el audio en iPhone). `null` si no existe.
 */
export async function respuestaArchivo(nombre: string, rango: string | null, tipo: string): Promise<Response | null> {
  if (!nombreValido(nombre)) return null;
  const cabeceras: Record<string, string> = { "Content-Type": tipo, "Cache-Control": "public, max-age=31536000, immutable", "Accept-Ranges": "bytes" };
  if (modoAlmacen() === "s3") {
    const publica = urlPublica();
    if (publica) return Response.redirect(`${publica}/${nombre}`, 308);
    const r = await leerS3(configS3(), nombre, rango && tipo.startsWith("audio/") ? rango : undefined);
    if (!r) return null;
    for (const c of ["content-length", "content-range"]) {
      const v = r.headers.get(c);
      if (v) cabeceras[c] = v;
    }
    return new Response(r.body, { status: r.status, headers: cabeceras });
  }
  const datos = await leer(nombre);
  if (!datos) return null;
  // el audio se pide por partes en iPhone (Range): sin esto, Safari no lo reproduce
  if (rango && tipo.startsWith("audio/")) {
    const m = rango.match(/bytes=(\d*)-(\d*)/);
    const inicio = m?.[1] ? Number(m[1]) : 0;
    const fin = m?.[2] ? Math.min(Number(m[2]), datos.length - 1) : datos.length - 1;
    if (inicio >= datos.length || inicio > fin) return new Response(null, { status: 416, headers: { "Content-Range": `bytes */${datos.length}` } });
    return new Response(new Uint8Array(datos.subarray(inicio, fin + 1)), { status: 206, headers: { ...cabeceras, "Content-Range": `bytes ${inicio}-${fin}/${datos.length}`, "Content-Length": String(fin - inicio + 1) } });
  }
  return new Response(new Uint8Array(datos), { headers: { ...cabeceras, "Content-Length": String(datos.length) } });
}

/** Dirección pública de un archivo */
export const urlArchivo = (nombre: string) => `/archivos/${nombre}`;
