/**
 * Enlaces de YouTube: se reconoce el identificador del vídeo (11 caracteres) en las formas
 * habituales. No se descarga ni se extrae nada: solo se usa el reproductor oficial.
 */
const ID = /^[A-Za-z0-9_-]{11}$/;

export function idYoutube(entrada: string): string | null {
  const t = entrada.trim();
  if (ID.test(t)) return t;
  let u: URL;
  try {
    u = new URL(t.startsWith("http") ? t : `https://${t}`);
  } catch {
    return null;
  }
  const host = u.hostname.replace(/^www\.|^m\.|^music\./, "");
  let id: string | null = null;
  if (host === "youtu.be") id = u.pathname.slice(1).split("/")[0] ?? null;
  else if (host === "youtube.com" || host === "youtube-nocookie.com") {
    if (u.pathname === "/watch") id = u.searchParams.get("v");
    else {
      const m = u.pathname.match(/^\/(embed|shorts|live|v)\/([^/?#]+)/);
      id = m?.[2] ?? null;
    }
  }
  return id && ID.test(id) ? id : null;
}
