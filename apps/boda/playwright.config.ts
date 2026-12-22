import { readFileSync } from "node:fs";
import { join } from "node:path";
import { defineConfig, devices } from "@playwright/test";

/**
 * Pruebas de la invitación de Borja y Anne contra una compilación de producción y una base de
 * datos SOLO de pruebas (boda_pruebas) y una carpeta de archivos aparte: nunca tocan los datos reales.
 * Antes: NEXT_DIST_DIR=.next-e2e BODA_E2E=1 … next build (ver tests/README).
 */
const env = Object.fromEntries(
  readFileSync(join(__dirname, ".env"), "utf8")
    .split(/\r?\n/)
    .filter((l) => /^[A-Z_]+=/.test(l))
    .map((l) => [l.slice(0, l.indexOf("=")), l.slice(l.indexOf("=") + 1).replace(/^"|"$/g, "")]),
) as Record<string, string>;

const PUERTO = 3112;
export const ENV_PRUEBAS = {
  BODA_E2E: "1",
  NEXT_DIST_DIR: ".next-e2e",
  BODA_DATABASE_URL: (env.BODA_DATABASE_URL ?? "").replace(/\/boda\?/, "/boda_pruebas?"),
  BODA_SECRETO_SESION: env.BODA_SECRETO_SESION ?? "",
  BODA_CLAVE_CIFRADO: env.BODA_CLAVE_CIFRADO ?? "",
  BODA_URL: `http://localhost:${PUERTO}`,
  BODA_CARPETA_ARCHIVOS: join(__dirname, ".datos", "archivos-pruebas"),
  BODA_CODIGO_ALTA: "codigo-de-alta-de-pruebas",
  BODA_PRUEBA_USUARIO: env.BODA_PRUEBA_USUARIO ?? "prueba",
  BODA_PRUEBA_CONTRASENA: env.BODA_PRUEBA_CONTRASENA ?? "",
};
Object.assign(process.env, ENV_PRUEBAS);

export default defineConfig({
  testDir: "./tests",
  timeout: 120_000,
  expect: { timeout: 15_000 },
  fullyParallel: false,
  workers: 1,
  reporter: [["list"]],
  globalSetup: "./tests/preparar.ts",
  use: { baseURL: `http://localhost:${PUERTO}`, trace: "retain-on-failure", channel: "msedge" },
  projects: [
    { name: "escritorio", use: { ...devices["Desktop Edge"], channel: "msedge", viewport: { width: 1366, height: 860 } } },
    { name: "movil", use: { ...devices["Pixel 7"], channel: "msedge" } },
  ],
  webServer: {
    command: `npx --no-install next start -p ${PUERTO}`,
    url: `http://localhost:${PUERTO}/admin/entrar`,
    reuseExistingServer: false,
    timeout: 180_000,
    env: ENV_PRUEBAS,
  },
});
