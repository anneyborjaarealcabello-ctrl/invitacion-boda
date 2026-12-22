/**
 * Poner una contraseña nueva a una cuenta del editor (por si se olvida).
 * Se escribe en la ventana de PowerShell y no se muestra (salen asteriscos); no se guarda en ningún
 * sitio salvo cifrada (scrypt) en la base de datos. Cierra también las sesiones abiertas de esa cuenta.
 *
 *   cd apps/boda
 *   npx --no-install tsx scripts/cambiar-contrasena.ts
 */
import { randomBytes, scrypt as scryptCb } from "node:crypto";
import { promisify } from "node:util";
import { PrismaClient } from "../src/generated/prisma";

try {
  process.loadEnvFile(".env");
} catch {
  // variables ya puestas en el entorno
}

const scrypt = promisify(scryptCb) as (p: string, s: Buffer, l: number) => Promise<Buffer>;

/** Igual que hashContrasena (src/servidor/sesion.ts), sin depender de Next */
async function hash(c: string) {
  const sal = randomBytes(16);
  const h = await scrypt(c, sal, 64);
  return `scrypt.${sal.toString("base64")}.${h.toString("base64")}`;
}

/** Pide un texto sin mostrarlo en pantalla */
function preguntarOculto(pregunta: string): Promise<string> {
  return new Promise((ok) => {
    const entrada = process.stdin;
    process.stdout.write(pregunta);
    let texto = "";
    entrada.setRawMode?.(true);
    entrada.resume();
    entrada.setEncoding("utf8");
    const alPulsar = (tecla: string) => {
      for (const ch of tecla) {
        if (ch === "\r" || ch === "\n") {
          entrada.setRawMode?.(false);
          entrada.pause();
          entrada.off("data", alPulsar);
          process.stdout.write("\n");
          return ok(texto);
        }
        if (ch === "\u0003") process.exit(1); // Ctrl+C
        if (ch === "\u0008" || ch === "\u007f") {
          if (texto.length) {
            texto = texto.slice(0, -1);
            process.stdout.write("\b \b");
          }
        } else {
          texto += ch;
          process.stdout.write("*");
        }
      }
    };
    entrada.on("data", alPulsar);
  });
}

async function main() {
  const db = new PrismaClient();
  const cuentas = await db.admin.findMany({ orderBy: { creadoEn: "asc" } });
  if (!cuentas.length) throw new Error("No hay ninguna cuenta del editor.");
  const cuenta = cuentas[0]!;
  console.log(`\nContraseña nueva para la cuenta: ${cuenta.usuario}`);
  console.log("Mínimo 10 caracteres. Mientras escribes solo verás asteriscos.\n");
  for (;;) {
    const a = await preguntarOculto("Contraseña nueva: ");
    if (a.length < 10) {
      console.log("Tiene que tener al menos 10 caracteres. Prueba otra vez.\n");
      continue;
    }
    const b = await preguntarOculto("Repítela: ");
    if (a !== b) {
      console.log("No coinciden. Prueba otra vez.\n");
      continue;
    }
    await db.admin.update({ where: { id: cuenta.id }, data: { hash: await hash(a) } });
    await db.sesion.deleteMany({ where: { adminId: cuenta.id } });
    console.log("\n✔ Contraseña cambiada. Ya puedes entrar con ella (también en el ordenador tendrás que volver a entrar).");
    break;
  }
  await db.$disconnect();
  process.exit(0);
}

main().catch((e) => {
  console.error(e instanceof Error ? e.message : e);
  process.exit(1);
});
