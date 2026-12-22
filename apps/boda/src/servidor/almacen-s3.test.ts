import { createServer, type Server } from "node:http";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

/**
 * El modo «s3» de punta a punta contra un almacenamiento de imitación local (en memoria): guardar,
 * leer, leer por partes, listar, borrar y la subida directa con URL prefirmada. Comprueba también
 * que todas las peticiones del servidor van firmadas.
 */
const objetos = new Map<string, { datos: Buffer; tipo: string }>();
const sinFirma: string[] = [];
let servidor: Server;
let puerto = 0;

beforeAll(async () => {
  servidor = createServer((req, res) => {
    const url = new URL(req.url ?? "/", "http://x");
    const firmada = !!req.headers.authorization || url.searchParams.has("X-Amz-Signature");
    if (!firmada) sinFirma.push(`${req.method} ${url.pathname}`);
    const nombre = decodeURIComponent(url.pathname.replace(/^\/cubo\/?/, ""));
    const trozos: Buffer[] = [];
    req.on("data", (t) => trozos.push(t));
    req.on("end", () => {
      if (req.method === "PUT") {
        objetos.set(nombre, { datos: Buffer.concat(trozos), tipo: String(req.headers["content-type"] ?? "") });
        return res.writeHead(200).end();
      }
      if (req.method === "DELETE") {
        objetos.delete(nombre);
        return res.writeHead(204).end();
      }
      if (req.method === "GET" && url.searchParams.get("list-type") === "2") {
        const prefijo = url.searchParams.get("prefix") ?? "";
        const claves = [...objetos.keys()].filter((k) => k.startsWith(prefijo));
        return res.writeHead(200, { "content-type": "application/xml" }).end(`<ListBucketResult>${claves.map((k) => `<Contents><Key>${k}</Key></Contents>`).join("")}</ListBucketResult>`);
      }
      const o = objetos.get(nombre);
      if (!o) return res.writeHead(404).end();
      const m = String(req.headers.range ?? "").match(/bytes=(\d+)-(\d+)/);
      if (m) {
        const [a, b] = [Number(m[1]), Number(m[2])];
        return res.writeHead(206, { "content-range": `bytes ${a}-${b}/${o.datos.length}`, "content-length": String(b - a + 1) }).end(o.datos.subarray(a, b + 1));
      }
      res.writeHead(200, { "content-type": o.tipo, "content-length": String(o.datos.length) }).end(o.datos);
    });
  });
  await new Promise<void>((ok) => servidor.listen(0, ok));
  puerto = (servidor.address() as { port: number }).port;
  Object.assign(process.env, {
    BODA_ALMACENAMIENTO: "s3",
    BODA_S3_ENDPOINT: `http://127.0.0.1:${puerto}`,
    BODA_S3_REGION: "eu-central-003",
    BODA_S3_CUBO: "cubo",
    BODA_S3_CLAVE_ID: "id-de-prueba",
    BODA_S3_CLAVE_SECRETA: "secreto-de-prueba",
    BODA_S3_URL_PUBLICA: "",
  });
});

afterAll(() => servidor.close());

describe("almacenamiento en internet (compatible con S3)", () => {
  it("guarda, lee, lista y borra", async () => {
    const a = await import("./almacen");
    await a.guardar("AbCdEfGh1234-800.webp", Buffer.from("foto"), "image/webp");
    expect((await a.leer("AbCdEfGh1234-800.webp"))?.toString()).toBe("foto");
    await a.guardar("copias/copia-2026-10-22.bin", Buffer.from("copia"));
    expect(await a.listar("copias/")).toEqual(["copias/copia-2026-10-22.bin"]);
    await a.borrar("copias/copia-2026-10-22.bin");
    expect(await a.listar("copias/")).toEqual([]);
    expect(await a.leer("NoExiste12345-800.webp")).toBeNull();
  });

  it("sirve el audio por partes (iPhone) y sin dirección pública lo hace el servidor", async () => {
    const a = await import("./almacen");
    await a.guardar("CancionPrueba01.mp3", Buffer.from("0123456789"), "audio/mpeg");
    const r = await a.respuestaArchivo("CancionPrueba01.mp3", "bytes=2-5", "audio/mpeg");
    expect(r?.status).toBe(206);
    expect(await r?.text()).toBe("2345");
  });

  it("con dirección pública, redirige a ella", async () => {
    process.env.BODA_S3_URL_PUBLICA = "https://archivos.ejemplo.test/cubo";
    const a = await import("./almacen");
    const r = await a.respuestaArchivo("CancionPrueba01.mp3", null, "audio/mpeg");
    expect(r?.status).toBe(308);
    expect(r?.headers.get("location")).toBe("https://archivos.ejemplo.test/cubo/CancionPrueba01.mp3");
    process.env.BODA_S3_URL_PUBLICA = "";
  });

  it("el navegador sube directamente con la URL prefirmada y el servidor lo lee después", async () => {
    const a = await import("./almacen");
    const url = a.urlSubida("subidas/AbCdEfGhIjKlMnOpQr");
    expect(url).toContain("X-Amz-Signature=");
    const r = await fetch(url!, { method: "PUT", body: "foto grande del móvil", headers: { "Content-Type": "image/jpeg" } });
    expect(r.ok).toBe(true);
    expect((await a.leer("subidas/AbCdEfGhIjKlMnOpQr"))?.toString()).toBe("foto grande del móvil");
    expect(a.urlSubida("../fuera-de-sitio")).toBeNull();
  });

  it("todas las peticiones van firmadas", () => {
    expect(sinFirma).toEqual([]);
  });
});
