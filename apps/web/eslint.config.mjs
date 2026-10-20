import { createRequire } from "node:module";
import { dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { FlatCompat } from "@eslint/eslintrc";

const require = createRequire(import.meta.url);

// Los plugins (react-hooks, jsx-a11y, @typescript-eslint…) son dependencias de eslint-config-next:
// se resuelven desde su carpeta. Con pnpm 10 no se exponen en la raíz de node_modules, así que
// resolverlos desde apps/web solo funcionaba en instalaciones antiguas (falla en una instalación limpia).
const compat = new FlatCompat({
  baseDirectory: dirname(fileURLToPath(import.meta.url)),
  resolvePluginsRelativeTo: dirname(require.resolve("eslint-config-next/package.json")),
});

const config = [
  ...compat.extends("next/core-web-vitals", "next/typescript"),
  { ignores: [".next/**", "next-env.d.ts"] },
];

export default config;
