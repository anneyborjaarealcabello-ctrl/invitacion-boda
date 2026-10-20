import { resolve } from "node:path";
import type { NextConfig } from "next";

// Un único .env en la raíz del monorepo (también lo usa packages/db)
try {
  process.loadEnvFile("../../.env");
} catch {
  // sin .env: en CI/producción las variables vienen del entorno
}

/**
 * next-intl: alias `next-intl/config` → configuración de peticiones. Es lo único que el plugin
 * oficial (`next-intl/plugin`) hacía en este proyecto (sin funciones experimentales, sin basePath
 * ni trailingSlash). Se declara aquí porque el plugin de next-intl ≥ 4.5 importa `@swc/core` al
 * cargarse (para su extractor experimental de mensajes) y Smart App Control bloquea ese binario
 * en Windows (INC-23). Si algún día se usan funciones experimentales de next-intl, volver al plugin.
 */
const I18N_REQUEST_CONFIG = "./src/i18n/request.ts";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  transpilePackages: ["@inv/template-engine", "@inv/templates", "@inv/db"],
  // forbidden() → 403 en páginas del panel (AT-23)
  experimental: { authInterrupts: true },
  // Turbopack exige rutas relativas en los alias
  turbopack: { resolveAlias: { "next-intl/config": I18N_REQUEST_CONFIG } },
  // Webpack exige rutas absolutas
  webpack(config: { context?: string; resolve?: { alias?: Record<string, unknown> } }) {
    config.resolve ??= {};
    config.resolve.alias ??= {};
    config.resolve.alias["next-intl/config"] = resolve(config.context ?? process.cwd(), I18N_REQUEST_CONFIG);
    return config;
  },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "X-Frame-Options", value: "SAMEORIGIN" },
        ],
      },
    ];
  },
};

export default nextConfig;
