import { serverEnv } from "@/lib/env";
import { getStorage, isStorageKey } from "@/server/storage/storage";

export const dynamic = "force-dynamic";

/**
 * Archivos del almacenamiento LOCAL (desarrollo y pruebas, DISENO_TECNICO_FASE4 §10.3).
 * En producción el almacenamiento local no existe (getStorage lanza): responde 404.
 * Solo claves con el formato exacto generado por el servidor (sin recorridos de ruta).
 */
export async function GET(_req: Request, ctx: { params: Promise<{ key: string }> }) {
  const { key } = await ctx.params;
  if (!isStorageKey(key)) return new Response(null, { status: 404 });
  let data: Buffer | null = null;
  try {
    data = await getStorage(serverEnv().APP_ENV).read(key);
  } catch {
    return new Response(null, { status: 404 });
  }
  if (!data) return new Response(null, { status: 404 });
  return new Response(new Uint8Array(data), {
    headers: {
      "Content-Type": "image/webp",
      "Content-Disposition": "inline",
      "X-Content-Type-Options": "nosniff",
      "X-Robots-Tag": "noindex",
      "Cache-Control": "public, max-age=31536000, immutable",
    },
  });
}
