/**
 * PostgreSQL 16 de DESARROLLO sin instalar nada en el sistema (decisión D-2):
 * binarios del paquete npm `embedded-postgres`, datos en `packages/db/.dev-pgdata/`,
 * escuchando solo en localhost. No usar en producción.
 *
 *   pnpm db:start   → inicializa (la primera vez), arranca y queda en primer plano; Ctrl+C para parar.
 *   pnpm --filter @inv/db start:utf8 → además, si la base existente no está en UTF-8, la renombra
 *                     como copia de seguridad (no borra nada) y crea una nueva en UTF-8 (vacía:
 *                     después hay que migrar y sembrar, como hace iniciar.sh).
 *
 * Codificación (INC-24): en Windows, initdb usa la del sistema (WIN1252 en español) y entonces no
 * se pueden guardar emojis ni letras fuera del alfabeto de Europa occidental (p. ej. «Ł»). Las bases
 * nuevas se crean siempre en UTF-8, como la de producción.
 *
 * Usuario, contraseña, puerto y base salen de DATABASE_URL (.env de la raíz).
 */
import { existsSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import EmbeddedPostgres from "embedded-postgres";

if (process.env.NODE_ENV === "production") {
  throw new Error("La base de datos embebida es solo para desarrollo.");
}

const rawUrl = process.env.DATABASE_URL;
if (!rawUrl) throw new Error("Falta DATABASE_URL (copia .env.example como .env).");
const url = new URL(rawUrl);
if (!["localhost", "127.0.0.1"].includes(url.hostname)) {
  throw new Error("DATABASE_URL no apunta a localhost; la BD embebida solo sirve en local.");
}

const user = decodeURIComponent(url.username);
const password = decodeURIComponent(url.password);
const port = Number(url.port || 5432);
const database = url.pathname.replace(/^\//, "");

const convertToUtf8 = process.argv.includes("--convertir-utf8");

const dataDir = join(fileURLToPath(new URL("..", import.meta.url)), ".dev-pgdata");

const pg = new EmbeddedPostgres({
  databaseDir: dataDir,
  user,
  password,
  port,
  persistent: true,
  // Solo conexiones locales
  postgresFlags: ["-c", "listen_addresses=localhost"],
  // Clústeres nuevos en UTF-8 sea cual sea el idioma de Windows
  initdbFlags: ["--encoding=UTF8", "--locale=C"],
  onLog: () => {},
  onError: (e: unknown) => console.error("[postgres]", e),
});

async function main() {
  if (!existsSync(join(dataDir, "PG_VERSION"))) {
    console.log("Inicializando el clúster de desarrollo…");
    await pg.initialise();
  }
  await pg.start();

  const client = pg.getPgClient();
  await client.connect();
  const quoted = client.escapeIdentifier(database);
  const createUtf8 = () => client.query(`CREATE DATABASE ${quoted} TEMPLATE template0 ENCODING 'UTF8' LC_COLLATE 'C' LC_CTYPE 'C'`);
  const found = await client.query<{ enc: string }>("SELECT pg_encoding_to_char(encoding) AS enc FROM pg_database WHERE datname = $1", [database]);
  const encoding = found.rows[0]?.enc;
  if (!encoding) {
    await createUtf8();
    console.log(`Base de datos "${database}" creada (UTF-8).`);
  } else if (encoding !== "UTF8" && convertToUtf8) {
    const stamp = new Date().toISOString().slice(0, 19).replace(/\D/g, "");
    const backup = `${database}_${encoding.toLowerCase()}_${stamp}`;
    await client.query(`ALTER DATABASE ${quoted} RENAME TO ${client.escapeIdentifier(backup)}`);
    await createUtf8();
    console.log(`La base anterior (${encoding}) se conserva como "${backup}". Se ha creado "${database}" en UTF-8, vacía: falta migrar y sembrar.`);
  } else if (encoding !== "UTF8") {
    console.warn(
      `AVISO: la base "${database}" está en ${encoding}, no en UTF-8. No se podrán guardar emojis ni algunas letras (INC-24).
` +
        "Solución (conserva la base actual como copia): pnpm --filter @inv/db start:utf8",
    );
  }
  await client.end();

  console.log(`PostgreSQL de desarrollo listo en localhost:${port} (base "${database}"). Ctrl+C para parar.`);

  const stop = async () => {
    await pg.stop();
    process.exit(0);
  };
  process.on("SIGINT", stop);
  process.on("SIGTERM", stop);
}

main().catch(async (e) => {
  console.error(e);
  await pg.stop().catch(() => {});
  process.exit(1);
});
