import { execSync } from "node:child_process";
import { mkdirSync, rmSync } from "node:fs";
import { join } from "node:path";
import sharp from "sharp";
import { PrismaClient } from "../src/generated/prisma";

/** Base de datos de pruebas y carpeta de archivos de pruebas, vacías (antes de cada proyecto) */
export async function vaciar() {
  const url = process.env.BODA_DATABASE_URL ?? "";
  if (!/\/boda_pruebas\?/.test(url)) throw new Error("Solo se vacía la base boda_pruebas.");
  const db = new PrismaClient({ datasources: { db: { url } } });
  await db.$executeRawUnsafe('TRUNCATE "Historial", "RespuestaPersona", "Respuesta", "Persona", "Grupo", "Archivo", "Sesion", "Admin", "Invitacion" CASCADE');
  await db.$disconnect();
  const carpeta = process.env.BODA_CARPETA_ARCHIVOS!;
  rmSync(carpeta, { recursive: true, force: true });
  mkdirSync(carpeta, { recursive: true });
}

/**
 * Antes de cada ronda de pruebas: la base de datos de PRUEBAS al día y vacía, la carpeta de
 * archivos de pruebas vacía y dos archivos de muestra (una foto y un audio generados aquí).
 */
export default async function preparar() {
  const url = process.env.BODA_DATABASE_URL ?? "";
  if (!/\/boda_pruebas\?/.test(url)) throw new Error("Las pruebas solo se ejecutan contra la base boda_pruebas.");
  execSync("npx --no-install prisma migrate deploy", { cwd: join(__dirname, ".."), env: { ...process.env }, stdio: "inherit" });
  await vaciar();

  const muestras = join(__dirname, ".muestras");
  mkdirSync(muestras, { recursive: true });
  // foto de prueba: degradado de 2000×1400 (no es una foto de nadie)
  const w = 2000;
  const h = 1400;
  const px = Buffer.alloc(w * h * 3);
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 3;
      px[i] = 180 + Math.round((x / w) * 60);
      px[i + 1] = 140 + Math.round((y / h) * 60);
      px[i + 2] = 120;
    }
  await sharp(px, { raw: { width: w, height: h, channels: 3 } }).jpeg({ quality: 85 }).toFile(join(muestras, "foto.jpg"));
  // audio de prueba: 1 s de tono suave en WAV
  const fr = 22050;
  const n = fr;
  const wav = Buffer.alloc(44 + n * 2);
  wav.write("RIFF", 0);
  wav.writeUInt32LE(36 + n * 2, 4);
  wav.write("WAVE", 8);
  wav.write("fmt ", 12);
  wav.writeUInt32LE(16, 16);
  wav.writeUInt16LE(1, 20);
  wav.writeUInt16LE(1, 22);
  wav.writeUInt32LE(fr, 24);
  wav.writeUInt32LE(fr * 2, 28);
  wav.writeUInt16LE(2, 32);
  wav.writeUInt16LE(16, 34);
  wav.write("data", 36);
  wav.writeUInt32LE(n * 2, 40);
  for (let i = 0; i < n; i++) wav.writeInt16LE(Math.round(Math.sin((2 * Math.PI * 440 * i) / fr) * 3000), 44 + i * 2);
  const { writeFileSync } = await import("node:fs");
  writeFileSync(join(muestras, "cancion.wav"), wav);
}

/** Activa o desactiva el «enlace único» (cada invitado escribe su nombre) en la base de PRUEBAS */
export async function enlaceUnico(activo: boolean) {
  const url = process.env.BODA_DATABASE_URL ?? "";
  if (!/\/boda_pruebas\?/.test(url)) throw new Error("Solo en la base boda_pruebas.");
  const db = new PrismaClient({ datasources: { db: { url } } });
  const inv = await db.invitacion.findUniqueOrThrow({ where: { id: "boda" } });
  const c = inv.contenido as { rsvp: Record<string, unknown> };
  await db.invitacion.update({ where: { id: "boda" }, data: { contenido: { ...c, rsvp: { ...c.rsvp, abierto: activo } }, version: { increment: 1 } } });
  await db.$disconnect();
}
