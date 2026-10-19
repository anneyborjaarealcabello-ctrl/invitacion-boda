/**
 * Procesado de imágenes subidas (DISENO_TECNICO_FASE4 §10.1, §10.4; decisión E-5).
 *
 * - Tipo por bytes mágicos (JPEG, PNG, WebP), nunca por extensión ni por el Content-Type del cliente.
 * - `sharp` nativo (verificado en el paso 4.0): límite de píxeles, orientación EXIF aplicada,
 *   máximo 1600 px de ancho, salida WebP. La salida NO conserva metadatos (EXIF/GPS/ICC/XMP).
 * - Un procesado a la vez por instancia y tiempo máximo por imagen: memoria y CPU acotadas.
 */
import sharp from "sharp";

export const MAX_UPLOAD_BYTES = 10 * 1024 * 1024;
export const MAX_INPUT_PIXELS = 40_000_000;
export const MAX_SIDE = 8000;
export const OUTPUT_MAX_WIDTH = 1600;
export const PROCESS_TIMEOUT_S = 10;

export type ImageKind = "jpeg" | "png" | "webp";

export function detectImageType(buf: Uint8Array): ImageKind | null {
  if (buf.length >= 3 && buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return "jpeg";
  if (buf.length >= 8 && [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a].every((b, i) => buf[i] === b)) return "png";
  if (
    buf.length >= 12 &&
    String.fromCharCode(...buf.subarray(0, 4)) === "RIFF" &&
    String.fromCharCode(...buf.subarray(8, 12)) === "WEBP"
  ) {
    return "webp";
  }
  return null;
}

export class ImageRejected extends Error {
  constructor(readonly reason: "type" | "dimensions" | "corrupt") {
    super(`imagen rechazada: ${reason}`);
  }
}

// Cola de un solo hueco: un procesado a la vez
let queue: Promise<unknown> = Promise.resolve();
function exclusive<T>(fn: () => Promise<T>): Promise<T> {
  const run = queue.then(fn, fn);
  queue = run.catch(() => undefined);
  return run;
}

export interface ProcessedImage {
  data: Buffer;
  width: number;
  height: number;
}

export function processImage(input: Buffer): Promise<ProcessedImage> {
  if (!detectImageType(input)) return Promise.reject(new ImageRejected("type"));
  return exclusive(async () => {
    let meta: sharp.Metadata;
    try {
      meta = await sharp(input, { limitInputPixels: MAX_INPUT_PIXELS }).metadata();
    } catch {
      throw new ImageRejected("corrupt");
    }
    if (!meta.width || !meta.height || meta.width > MAX_SIDE || meta.height > MAX_SIDE || meta.width * meta.height > MAX_INPUT_PIXELS) {
      throw new ImageRejected("dimensions");
    }
    try {
      const { data, info } = await sharp(input, { limitInputPixels: MAX_INPUT_PIXELS })
        .timeout({ seconds: PROCESS_TIMEOUT_S })
        .rotate() // aplica la orientación EXIF antes de descartar los metadatos
        .resize({ width: OUTPUT_MAX_WIDTH, withoutEnlargement: true })
        .webp({ quality: 80 })
        .toBuffer({ resolveWithObject: true });
      return { data, width: info.width, height: info.height };
    } catch {
      throw new ImageRejected("corrupt");
    }
  });
}
