import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    include: ["src/**/*.test.ts"],
    coverage: {
      provider: "v8",
      include: ["src/**/*.ts"],
      exclude: ["src/**/*.test.ts", "src/index.ts"],
      // RNF-10: ≥ 70 % en template-engine
      thresholds: { lines: 70, functions: 70, branches: 70, statements: 70 },
    },
  },
});
