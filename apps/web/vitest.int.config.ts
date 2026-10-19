import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

/** Pruebas de integración contra la BD de desarrollo (`pnpm db:start` en marcha). */
export default defineConfig({
  resolve: {
    alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) },
  },
  test: {
    environment: "node",
    include: ["src/**/*.int.test.ts"],
    fileParallelism: false,
  },
});
