import createMiddleware from "next-intl/middleware";
import { routing } from "./src/i18n/routing";

export default createMiddleware(routing);

export const config = {
  // Sin i18n en: API, invitación pública (/i), vista previa, internos de Next y ficheros estáticos
  matcher: ["/((?!api|i/|preview/|_next|_vercel|.*\\..*).*)"],
};
