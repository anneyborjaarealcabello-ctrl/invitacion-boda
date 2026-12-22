import type { NextConfig } from "next";

// Variables de esta aplicación: apps/boda/.env (nunca se versiona). En producción vienen del entorno.
// En las pruebas automáticas las variables vienen ya puestas (base de datos de pruebas)
if (process.env.BODA_E2E !== "1") {
  try {
    process.loadEnvFile(".env");
  } catch {
    // sin .env
  }
}

const nextConfig: NextConfig = {
  distDir: process.env.NEXT_DIST_DIR || ".next",
  reactStrictMode: true,
  poweredByHeader: false,
  // solo en desarrollo: permite abrir la vista previa desde el móvil en la wifi de casa (http://192.168.x.x:3002)
  allowedDevOrigins: ["192.168.*.*"],
  transpilePackages: ["@inv/template-engine"],
  // las subidas (fotos y canción) pasan por acciones del servidor
  experimental: { serverActions: { bodySizeLimit: "25mb" } },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "X-Frame-Options", value: "SAMEORIGIN" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
        ],
      },
      // ni el editor ni los enlaces personales deben aparecer en buscadores
      { source: "/(admin|i)/:path*", headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow" }] },
    ];
  },
};

export default nextConfig;
