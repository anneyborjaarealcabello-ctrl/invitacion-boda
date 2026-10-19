import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

export default defineConfig({
  resolve: {
    alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) },
  },
  test: {
    environment: "node",
    include: ["src/**/*.test.ts", "app/**/*.test.ts"],
    // Las de integración (*.int.test.ts) necesitan PostgreSQL: `pnpm test:int`
    exclude: ["**/*.int.test.ts", "**/node_modules/**", "tests/e2e/**"],
  },
});
