import { defineConfig } from "vitest/config";

// Pruebas unitarias (src/**/*.test.ts). Las de navegador (tests/) son de Playwright: `pnpm test:e2e`.
export default defineConfig({
  test: { include: ["src/**/*.test.ts"] },
  resolve: { alias: { "@": new URL("./src", import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, "$1") } },
});
