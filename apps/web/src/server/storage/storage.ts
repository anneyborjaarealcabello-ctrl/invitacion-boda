/**
 * Almacenamiento de archivos (ARQUITECTURA_Y_PLAN §3.1 `StorageProvider`; DISENO_TECNICO_FASE4 §10.3).
 *
 * Fase 4: solo adaptador LOCAL (desarrollo y pruebas), en `apps/web/.dev-storage/` (ignorado por
 * git) y servido por `/uploads/<clave>`. Se niega a funcionar con APP_ENV=production: el
 * proveedor S3-compatible llega con la puerta de producción (Fase 12a, D-10).
 */
import { mkdir, readFile, rm, writeFile } from "node:fs/promises";
import { join } from "node:path";

export interface StorageProvider {
  put(key: string, data: Buffer, contentType: string): Promise<void>;
  delete(key: string): Promise<void>;
  /** URL pública con la que el documento referencia el archivo */
  publicUrl(key: string): string;
}

/** Claves generadas por el servidor: 128 bits aleatorios en base64url + extensión. Nada más. */
export const STORAGE_KEY_RE = /^[A-Za-z0-9_-]{22}\.webp$/;

export function isStorageKey(key: string): boolean {
  return STORAGE_KEY_RE.test(key);
}

export function localStorageDir(): string {
  return join(process.cwd(), ".dev-storage", "uploads");
}

export function createLocalStorage(dir = localStorageDir()): StorageProvider & { read(key: string): Promise<Buffer | null> } {
  const path = (key: string) => {
    // Defensa en profundidad frente a recorridos de ruta: solo claves con el formato exacto
    if (!isStorageKey(key)) throw new Error("clave de almacenamiento no válida");
    return join(dir, key);
  };
  return {
    async put(key, data) {
      await mkdir(dir, { recursive: true });
      await writeFile(path(key), data, { flag: "wx" }); // nunca sobrescribe
    },
    async delete(key) {
      await rm(path(key), { force: true });
    },
    publicUrl(key) {
      path(key);
      return `/uploads/${key}`;
    },
    async read(key) {
      if (!isStorageKey(key)) return null;
      try {
        return await readFile(join(dir, key));
      } catch {
        return null;
      }
    },
  };
}

export function getStorage(appEnv: string): ReturnType<typeof createLocalStorage> {
  if (appEnv === "production") {
    throw new Error("El almacenamiento local no puede usarse en producción (pendiente: proveedor S3-compatible, Fase 12a / D-10)");
  }
  return createLocalStorage();
}
