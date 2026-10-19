import { defineConfig, devices } from "@playwright/test";

/**
 * E2E contra una build de producción servida en local con adaptadores de desarrollo
 * (APP_ENV=test: correo a .dev-mail/). Requisitos: `pnpm db:start`, migraciones y seed,
 * y `pnpm build` previo. Navegador: Microsoft Edge instalado (sin descargar binarios).
 */
const PORT = Number(process.env.E2E_PORT ?? 3100);

export default defineConfig({
  testDir: "./tests/e2e",
  fullyParallel: false,
  workers: 1,
  retries: 0,
  timeout: 60_000,
  expect: { timeout: 10_000 },
  reporter: [["list"]],
  use: {
    baseURL: `http://localhost:${PORT}`,
    channel: "msedge",
    trace: "retain-on-failure",
  },
  // Idioma fijo: next-intl detecta Accept-Language y, sin esto, Edge en inglés recibiría /en
  projects: [
    { name: "desktop", use: { ...devices["Desktop Edge"], channel: "msedge", locale: "es-ES" } },
    { name: "mobile", use: { ...devices["Pixel 7"], channel: "msedge", locale: "es-ES" } },
  ],
  webServer: {
    command: `pnpm exec next start -p ${PORT}`,
    url: `http://localhost:${PORT}/api/v1/health`,
    reuseExistingServer: false,
    timeout: 120_000,
    // APP_URL coincide con el servidor de pruebas: los enlaces (mágico y de edición) apuntan a él
    env: { APP_ENV: "test", APP_URL: `http://localhost:${PORT}`, AUTH_URL: `http://localhost:${PORT}` },
  },
});
