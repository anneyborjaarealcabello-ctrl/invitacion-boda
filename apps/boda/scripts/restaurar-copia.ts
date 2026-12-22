/**
 * Restaurar una copia de seguridad de la invitación (solo en caso de necesidad).
 *
 *   npx tsx scripts/restaurar-copia.ts <copia.bin>              → solo comprueba y resume la copia
 *   npx tsx scripts/restaurar-copia.ts <copia.bin> --restaurar  → SUSTITUYE los datos de la base
 *
 * Usa la base de datos de BODA_DATABASE_URL y la clave BODA_CLAVE_CIFRADO (las del archivo .env o
 * del entorno). No toca las cuentas de acceso ni las fotos (que siguen en el almacenamiento).
 */
import { readFileSync } from "node:fs";
import { join } from "node:path";

if (!process.env.BODA_DATABASE_URL) {
  try {
    process.loadEnvFile(join(__dirname, "..", ".env"));
  } catch {
    // sin .env: se usan las variables del entorno
  }
}

async function main() {
  const [archivo, orden] = process.argv.slice(2);
  if (!archivo) throw new Error("Indica el archivo de la copia.");
  const { descifrarCopia } = await import("../src/servidor/copias");
  const copia = descifrarCopia(readFileSync(archivo));
  console.log(`Copia del ${copia.creada}: ${copia.grupos.length} grupos, ${copia.personas.length} personas, ${copia.respuestas.length} respuestas, ${copia.archivos.length} archivos.`);
  if (orden !== "--restaurar") {
    console.log("Comprobada. Para sustituir los datos actuales por los de la copia, añade --restaurar.");
    return;
  }
  const { db } = await import("../src/servidor/db");
  await db.$transaction(async (tx) => {
    await tx.historial.deleteMany();
    await tx.respuestaPersona.deleteMany();
    await tx.respuesta.deleteMany();
    await tx.persona.deleteMany();
    await tx.grupo.deleteMany();
    await tx.archivo.deleteMany();
    await tx.invitacion.deleteMany();
    await tx.invitacion.createMany({ data: copia.invitaciones as never });
    await tx.archivo.createMany({ data: copia.archivos as never });
    await tx.grupo.createMany({ data: copia.grupos as never });
    await tx.persona.createMany({ data: copia.personas as never });
    await tx.respuesta.createMany({ data: copia.respuestas as never });
    await tx.respuestaPersona.createMany({ data: copia.respuestasPersona as never });
    await tx.historial.createMany({ data: copia.historial as never });
  });
  console.log("Restaurada.");
  await db.$disconnect();
}

main().catch((e) => {
  console.error(e instanceof Error ? e.message : e);
  process.exit(1);
});
