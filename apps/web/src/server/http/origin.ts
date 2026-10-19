/**
 * Protección CSRF para peticiones que cambian estado (DISENO_TECNICO_FASE4 §9.5).
 *
 * - Si llega cabecera `Origin`, debe ser la de APP_URL (siempre).
 * - Si la credencial es "ambiental" (cookie de edición o sesión del panel, que el navegador
 *   adjunta solo), `Origin` es obligatorio. Con `Authorization: EditKey` no lo es: una cabecera
 *   propia no puede enviarse desde otro sitio sin CORS, así que no es vulnerable a CSRF.
 * Se suma a `SameSite=Strict` de las cookies.
 */
import { AppError } from "@/lib/errors";

export function assertSameOrigin(req: Request, appUrl: string, opts: { required: boolean }): void {
  const origin = req.headers.get("origin");
  if (origin === null) {
    if (opts.required) throw new AppError("FORBIDDEN");
    return;
  }
  if (origin !== new URL(appUrl).origin) throw new AppError("FORBIDDEN");
}
