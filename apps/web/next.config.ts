import type { NextConfig } from "next";
import createNextIntlPlugin from "next-intl/plugin";

// Un único .env en la raíz del monorepo (también lo usa packages/db)
try {
  process.loadEnvFile("../../.env");
} catch {
  // sin .env: en CI/producción las variables vienen del entorno
}

const withNextIntl = createNextIntlPlugin("./src/i18n/request.ts");

const nextConfig: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  transpilePackages: ["@inv/template-engine", "@inv/templates", "@inv/db"],
  // forbidden() → 403 en páginas del panel (AT-23)
  experimental: { authInterrupts: true },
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

export default withNextIntl(nextConfig);
