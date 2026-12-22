import { createHash, createHmac } from "node:crypto";

/**
 * Cliente mínimo de almacenamiento compatible con S3 (Backblaze B2, Cloudflare R2, Amazon S3…),
 * sin dependencias: firma AWS Signature V4 hecha a mano con `node:crypto`. Direcciones «path-style»
 * (`<endpoint>/<cubo>/<nombre>`), que admiten todos esos servicios.
 *
 * Solo lo que la invitación necesita: subir, leer (también por partes, para el audio en iPhone),
 * borrar, listar y una dirección firmada para que el navegador suba un archivo directamente.
 */
export interface ConfigS3 {
  /** p. ej. https://s3.eu-central-003.backblazeb2.com */
  endpoint: string;
  region: string;
  cubo: string;
  claveId: string;
  claveSecreta: string;
}

const sha256 = (d: string | Buffer | Uint8Array) => createHash("sha256").update(d).digest("hex");
const hmac = (k: Buffer | string, d: string) => createHmac("sha256", k).update(d).digest();

/** Codificación de URI de AWS: todo salvo A–Z a–z 0–9 - _ . ~ (y «/» en la ruta) */
export const codificar = (t: string, barra = false) => {
  const c = encodeURIComponent(t).replace(/[!'()*]/g, (x) => `%${x.charCodeAt(0).toString(16).toUpperCase()}`);
  return barra ? c.replace(/%2F/g, "/") : c;
};

const fechas = (ahora: Date) => {
  const amz = ahora.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
  return { amz, dia: amz.slice(0, 8) };
};

function claveFirma(secreta: string, dia: string, region: string, servicio: string) {
  return hmac(hmac(hmac(hmac(`AWS4${secreta}`, dia), region), servicio), "aws4_request");
}

/**
 * Firma de una petición (Signature V4). Devuelve las cabeceras que hay que añadir. Exportada para
 * comprobarla con los ejemplos oficiales de AWS.
 */
export function firmar(op: {
  metodo: string;
  url: URL;
  cabeceras: Record<string, string>;
  cargaHash: string;
  region: string;
  servicio: string;
  claveId: string;
  claveSecreta: string;
  ahora: Date;
}) {
  const { amz, dia } = fechas(op.ahora);
  const cab: Record<string, string> = { ...op.cabeceras, host: op.url.host, "x-amz-date": amz };
  const nombres = Object.keys(cab)
    .map((n) => n.toLowerCase())
    .sort();
  const valor = (n: string) => String(Object.entries(cab).find(([k]) => k.toLowerCase() === n)?.[1] ?? "").trim().replace(/\s+/g, " ");
  const canonCab = nombres.map((n) => `${n}:${valor(n)}\n`).join("");
  const firmadas = nombres.join(";");
  const consulta = [...op.url.searchParams.entries()]
    .map(([k, v]) => [codificar(k), codificar(v)])
    .sort(([a, x], [b, y]) => (a! < b! ? -1 : a! > b! ? 1 : x! < y! ? -1 : 1))
    .map(([k, v]) => `${k}=${v}`)
    .join("&");
  const ruta = op.url.pathname
    .split("/")
    .map((t) => codificar(decodeURIComponent(t)))
    .join("/");
  const canonica = [op.metodo, ruta || "/", consulta, canonCab, firmadas, op.cargaHash].join("\n");
  const alcance = `${dia}/${op.region}/${op.servicio}/aws4_request`;
  const aFirmar = ["AWS4-HMAC-SHA256", amz, alcance, sha256(canonica)].join("\n");
  const firma = createHmac("sha256", claveFirma(op.claveSecreta, dia, op.region, op.servicio)).update(aFirmar).digest("hex");
  return {
    ...cab,
    authorization: `AWS4-HMAC-SHA256 Credential=${op.claveId}/${alcance}, SignedHeaders=${firmadas}, Signature=${firma}`,
  };
}

/** URL prefirmada (Signature V4 en la consulta): válida `segundos` para el método indicado */
export function urlFirmada(op: { metodo: string; url: URL; region: string; servicio: string; claveId: string; claveSecreta: string; ahora: Date; segundos: number; cargaHash?: string }) {
  const { amz, dia } = fechas(op.ahora);
  const alcance = `${dia}/${op.region}/${op.servicio}/aws4_request`;
  const url = new URL(op.url);
  url.searchParams.set("X-Amz-Algorithm", "AWS4-HMAC-SHA256");
  url.searchParams.set("X-Amz-Credential", `${op.claveId}/${alcance}`);
  url.searchParams.set("X-Amz-Date", amz);
  url.searchParams.set("X-Amz-Expires", String(op.segundos));
  url.searchParams.set("X-Amz-SignedHeaders", "host");
  const consulta = [...url.searchParams.entries()]
    .map(([k, v]) => [codificar(k), codificar(v)])
    .sort(([a], [b]) => (a! < b! ? -1 : 1))
    .map(([k, v]) => `${k}=${v}`)
    .join("&");
  const ruta = url.pathname
    .split("/")
    .map((t) => codificar(decodeURIComponent(t)))
    .join("/");
  const canonica = [op.metodo, ruta, consulta, `host:${url.host}\n`, "host", op.cargaHash ?? "UNSIGNED-PAYLOAD"].join("\n");
  const aFirmar = ["AWS4-HMAC-SHA256", amz, alcance, sha256(canonica)].join("\n");
  url.searchParams.set("X-Amz-Signature", createHmac("sha256", claveFirma(op.claveSecreta, dia, op.region, op.servicio)).update(aFirmar).digest("hex"));
  return url.toString();
}

// ── operaciones sobre el cubo ──

const urlDe = (c: ConfigS3, nombre = "") => new URL(`${c.endpoint.replace(/\/+$/, "")}/${codificar(c.cubo)}${nombre ? `/${codificar(nombre, true)}` : ""}`);

async function peticion(c: ConfigS3, metodo: string, url: URL, cuerpo?: Buffer, cabeceras: Record<string, string> = {}) {
  const cargaHash = sha256(cuerpo ?? "");
  const firmadas = firmar({ metodo, url, cabeceras: { ...cabeceras, "x-amz-content-sha256": cargaHash }, cargaHash, region: c.region, servicio: "s3", claveId: c.claveId, claveSecreta: c.claveSecreta, ahora: new Date() });
  // la cabecera host la pone fetch
  const enviar: Record<string, string> = { ...firmadas };
  delete enviar.host;
  return fetch(url, { method: metodo, headers: enviar, body: cuerpo ? new Uint8Array(cuerpo) : undefined, cache: "no-store" });
}

export async function subirS3(c: ConfigS3, nombre: string, datos: Buffer, tipo: string) {
  const r = await peticion(c, "PUT", urlDe(c, nombre), datos, { "content-type": tipo });
  if (!r.ok) throw new Error(`Almacenamiento: no se ha podido guardar (${r.status})`);
}

export async function leerS3(c: ConfigS3, nombre: string, rango?: string) {
  const r = await peticion(c, "GET", urlDe(c, nombre), undefined, rango ? { range: rango } : {});
  if (r.status === 404 || r.status === 403) return null;
  if (!r.ok) throw new Error(`Almacenamiento: no se ha podido leer (${r.status})`);
  return r;
}

export async function borrarS3(c: ConfigS3, nombre: string) {
  const r = await peticion(c, "DELETE", urlDe(c, nombre));
  if (!r.ok && r.status !== 404) throw new Error(`Almacenamiento: no se ha podido borrar (${r.status})`);
}

/** Nombres que empiezan por `prefijo` (hasta 1000; de sobra para las copias de seguridad) */
export async function listarS3(c: ConfigS3, prefijo: string) {
  const url = urlDe(c);
  url.searchParams.set("list-type", "2");
  url.searchParams.set("prefix", prefijo);
  const r = await peticion(c, "GET", url);
  if (!r.ok) throw new Error(`Almacenamiento: no se ha podido listar (${r.status})`);
  const xml = await r.text();
  return [...xml.matchAll(/<Key>([^<]+)<\/Key>/g)].map((m) => m[1]!.replace(/&amp;/g, "&"));
}

/** Dirección para que el navegador suba un archivo directamente (sin pasar por el servidor) */
export const urlSubidaS3 = (c: ConfigS3, nombre: string, segundos = 600) => urlFirmada({ metodo: "PUT", url: urlDe(c, nombre), region: c.region, servicio: "s3", claveId: c.claveId, claveSecreta: c.claveSecreta, ahora: new Date(), segundos });

/**
 * Permite que el navegador (solo desde la dirección de la invitación) suba archivos directamente y
 * lea fotos y música del cubo (CORS). Se configura una vez al preparar el almacenamiento.
 */
export async function configurarCorsS3(c: ConfigS3, origenes: string[]) {
  const reglas = `<CORSRule>${origenes.map((o) => `<AllowedOrigin>${o}</AllowedOrigin>`).join("")}<AllowedMethod>GET</AllowedMethod><AllowedMethod>HEAD</AllowedMethod><AllowedMethod>PUT</AllowedMethod><AllowedHeader>*</AllowedHeader><ExposeHeader>ETag</ExposeHeader><ExposeHeader>Content-Range</ExposeHeader><MaxAgeSeconds>3600</MaxAgeSeconds></CORSRule>`;
  const cuerpo = Buffer.from(`<?xml version="1.0" encoding="UTF-8"?><CORSConfiguration>${reglas}</CORSConfiguration>`);
  const url = urlDe(c);
  url.searchParams.set("cors", "");
  const r = await peticion(c, "PUT", url, cuerpo, { "content-md5": createHash("md5").update(cuerpo).digest("base64"), "content-type": "application/xml" });
  if (!r.ok) throw new Error(`No se han podido configurar los permisos del navegador (${r.status}): ${(await r.text()).slice(0, 300)}`);
}
