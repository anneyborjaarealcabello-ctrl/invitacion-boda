/**
 * Música de la invitación: registro de **proveedores autorizados** (F5-2).
 *
 * El documento guarda `{ source, url, playOnOpen }`. Cada proveedor sabe validar su enlace y extraer
 * la referencia que usará el reproductor de la página pública (Fase 8). Añadir un proveedor nuevo
 * (p. ej. una biblioteca con licencia) = añadir una entrada aquí; el esquema no cambia de forma.
 *
 * No se promete reproducción automática: `playOnOpen` significa "intentar reproducir al abrir la
 * invitación", tras el gesto del invitado y dentro de las restricciones del navegador (F-121).
 */

export interface MusicProvider {
  /** Dominios aceptados (sin www.) */
  hosts: readonly string[];
  /** Referencia del recurso a partir de un enlace válido, o null si el enlace no es de este proveedor */
  parse(url: URL): string | null;
}

const YOUTUBE_ID = /^[A-Za-z0-9_-]{11}$/;

const youtube: MusicProvider = {
  hosts: ["youtube.com", "m.youtube.com", "music.youtube.com", "youtu.be"],
  parse(url) {
    const host = url.hostname.replace(/^www\./, "");
    let id: string | null = null;
    if (host === "youtu.be") id = url.pathname.slice(1).split("/")[0] ?? null;
    else if (url.pathname === "/watch") id = url.searchParams.get("v");
    else {
      const m = /^\/(?:embed|shorts|live)\/([^/?#]+)/.exec(url.pathname);
      id = m?.[1] ?? null;
    }
    return id && YOUTUBE_ID.test(id) ? id : null;
  },
};

/** Proveedores autorizados. "none" = sin música. */
export const MUSIC_PROVIDERS = { youtube } as const satisfies Record<string, MusicProvider>;
export type MusicProviderId = keyof typeof MUSIC_PROVIDERS;
export const MUSIC_SOURCES = ["none", ...(Object.keys(MUSIC_PROVIDERS) as MusicProviderId[])] as [
  "none",
  ...MusicProviderId[],
];
export type MusicSource = "none" | MusicProviderId;

/** Referencia del recurso si `url` es un enlace https válido del proveedor; si no, null. */
export function musicRef(source: MusicSource, url: string): string | null {
  if (source === "none") return null;
  const provider: MusicProvider | undefined = MUSIC_PROVIDERS[source];
  if (!provider) return null;
  let parsed: URL;
  try {
    parsed = new URL(url.trim());
  } catch {
    return null;
  }
  if (parsed.protocol !== "https:") return null;
  if (!provider.hosts.includes(parsed.hostname.replace(/^www\./, ""))) return null;
  return provider.parse(parsed);
}

/**
 * Lee la forma anterior del bloque de música (`youtubeUrl`, `autoplay`, Fases 1–4) y la convierte
 * a la actual (`url`, `playOnOpen`) sin perder datos.
 */
export function upgradeMusic(raw: unknown): unknown {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return raw;
  const r = raw as Record<string, unknown>;
  const out: Record<string, unknown> = { ...r };
  if (out.url === undefined && typeof r.youtubeUrl === "string") out.url = r.youtubeUrl;
  if (out.playOnOpen === undefined && typeof r.autoplay === "boolean") out.playOnOpen = r.autoplay;
  delete out.youtubeUrl;
  delete out.autoplay;
  return out;
}
