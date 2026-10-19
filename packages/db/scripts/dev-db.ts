/**
 * PostgreSQL 16 de DESARROLLO sin instalar nada en el sistema (decisión D-2):
 * binarios del paquete npm `embedded-postgres`, datos en `packages/db/.dev-pgdata/`,
 * escuchando solo en localhost. No usar en producción.
 *
 *   pnpm db:start   → inicializa (la primera vez), arranca y queda en primer plano; Ctrl+C para parar.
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

const dataDir = join(fileURLToPath(new URL("..", import.meta.url)), ".dev-pgdata");

const pg = new EmbeddedPostgres({
  databaseDir: dataDir,
  user,
  password,
  port,
  persistent: true,
  // Solo conexiones locales
  postgresFlags: ["-c", "listen_addresses=localhost"],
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
  const { rowCount } = await client.query("SELECT 1 FROM pg_database WHERE datname = $1", [database]);
  await client.end();
  if (!rowCount) {
    await pg.createDatabase(database);
    console.log(`Base de datos "${database}" creada.`);
  }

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
