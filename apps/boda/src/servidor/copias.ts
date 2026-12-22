import { createCipheriv, createDecipheriv, randomBytes } from "node:crypto";
import { borrar, guardar, listar } from "./almacen";
import { db } from "./db";

/**
 * Copias de seguridad: todo lo que no se puede volver a escribir (la invitación, los invitados, sus
 * respuestas, el historial y la lista de fotos), en un solo archivo.
 *  - Copia diaria automática, cifrada con la clave de la invitación, en el almacenamiento (se
 *    guardan las 30 últimas).
 *  - Copia manual desde el panel, cuando queráis, para guardarla vosotros.
 * No incluye contraseñas ni sesiones. Los datos de salud van cifrados igual que en la base de datos.
 */
const DIAS = 30;
const CABECERA = Buffer.from("BODA-COPIA-v1\n");

export async function datosCopia() {
  const [invitaciones, archivos, grupos, personas, respuestas, respuestasPersona, historial] = await Promise.all([
    db.invitacion.findMany(),
    db.archivo.findMany(),
    db.grupo.findMany(),
    db.persona.findMany(),
    db.respuesta.findMany(),
    db.respuestaPersona.findMany(),
    db.historial.findMany(),
  ]);
  return { aplicacion: "invitacion-borja-y-anne", version: 1, creada: new Date().toISOString(), invitaciones, archivos, grupos, personas, respuestas, respuestasPersona, historial };
}

export type Copia = Awaited<ReturnType<typeof datosCopia>>;

function clave() {
  const k = Buffer.from(process.env.BODA_CLAVE_CIFRADO ?? "", "base64");
  if (k.length !== 32) throw new Error("BODA_CLAVE_CIFRADO debe ser una clave de 32 bytes en base64.");
  return k;
}

/** Copia cifrada (AES-256-GCM): sin la clave de la invitación no se puede leer */
export function cifrarCopia(copia: Copia): Buffer {
  const iv = randomBytes(12);
  const c = createCipheriv("aes-256-gcm", clave(), iv);
  const datos = Buffer.concat([c.update(JSON.stringify(copia), "utf8"), c.final()]);
  return Buffer.concat([CABECERA, iv, c.getAuthTag(), datos]);
}

export function descifrarCopia(b: Buffer): Copia {
  if (!b.subarray(0, CABECERA.length).equals(CABECERA)) throw new Error("No es una copia de la invitación.");
  const r = b.subarray(CABECERA.length);
  const d = createDecipheriv("aes-256-gcm", clave(), r.subarray(0, 12));
  d.setAuthTag(r.subarray(12, 28));
  return JSON.parse(Buffer.concat([d.update(r.subarray(28)), d.final()]).toString("utf8"));
}

/** Copia del día en el almacenamiento y limpieza de las que tienen más de 30 días */
export async function guardarCopiaDiaria() {
  const dia = new Date().toISOString().slice(0, 10);
  const nombre = `copias/copia-${dia}.bin`;
  await guardar(nombre, cifrarCopia(await datosCopia()), "application/octet-stream");
  const todas = (await listar("copias/")).filter((n) => /^copias\/copia-\d{4}-\d{2}-\d{2}\.bin$/.test(n)).sort();
  const sobran = todas.slice(0, Math.max(0, todas.length - DIAS));
  await Promise.all(sobran.map((n) => borrar(n)));
  return { nombre, guardadas: todas.length - sobran.length, borradas: sobran.length };
}
