/**
 * Prepara y comprueba el almacenamiento en internet (una sola vez, con las claves ya creadas):
 *   npx tsx scripts/preparar-almacenamiento.ts https://direccion-de-la-invitacion
 *  1. Permite al navegador subir y leer archivos solo desde esa dirección (CORS).
 *  2. Prueba guardar, leer, listar y borrar un archivo de prueba.
 * Usa las variables BODA_S3_* del archivo .env o del entorno. No toca nada más.
 */
import { join } from "node:path";

try {
  process.loadEnvFile(join(__dirname, "..", ".env"));
} catch {
  // sin .env: se usan las variables del entorno
}

async function main() {
  const origen = process.argv[2];
  if (!origen?.startsWith("https://")) throw new Error("Indica la dirección de la invitación, empezando por https://");
  const s3 = await import("../src/servidor/s3");
  const c = { endpoint: process.env.BODA_S3_ENDPOINT ?? "", region: process.env.BODA_S3_REGION ?? "", cubo: process.env.BODA_S3_CUBO ?? "", claveId: process.env.BODA_S3_CLAVE_ID ?? "", claveSecreta: process.env.BODA_S3_CLAVE_SECRETA ?? "" };
  for (const [k, v] of Object.entries(c)) if (!v) throw new Error(`Falta ${k} (variables BODA_S3_*)`);
  await s3.configurarCorsS3(c, [origen.replace(/\/+$/, ""), "http://localhost:3002"]);
  console.log("1. Permisos del navegador: listos");
  const nombre = "copias/copia-2000-01-01.bin";
  await s3.subirS3(c, nombre, Buffer.from("prueba"), "application/octet-stream");
  const leido = await s3.leerS3(c, nombre);
  const ok = leido && (await leido.text()) === "prueba";
  const lista = await s3.listarS3(c, "copias/");
  await s3.borrarS3(c, nombre);
  if (!ok || !lista.includes(nombre)) throw new Error("La prueba de guardar y leer no ha salido bien.");
  console.log("2. Guardar, leer, listar y borrar: funciona");
}

main().catch((e) => {
  console.error(e instanceof Error ? e.message : e);
  process.exit(1);
});
