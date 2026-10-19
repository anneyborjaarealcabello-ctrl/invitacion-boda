import { test as base, type Browser, type BrowserContextOptions } from "@playwright/test";

/**
 * Cada prueba simula un cliente con IP propia (X-Forwarded-For de rango de documentación
 * 198.51.100.0/24). Los limitadores por IP de la app son reales y se respetan; sin esto, todas
 * las pruebas compartirían la IP "local" y agotarían el límite entre sí (INC-8 documenta que esa
 * cabecera solo es fiable detrás de un proxy de confianza).
 */
export function testClientIp(): string {
  return `198.51.100.${Math.floor(Math.random() * 254) + 1}`;
}

export async function newClientContext(browser: Browser, options: BrowserContextOptions = {}) {
  return browser.newContext({
    locale: "es-ES",
    ...options,
    extraHTTPHeaders: { "x-forwarded-for": testClientIp(), ...options.extraHTTPHeaders },
  });
}

export const test = base.extend({
  // (el segundo parámetro no se llama `use` para no confundir a la regla de hooks de React)
  context: async ({ context }, provide) => {
    await context.setExtraHTTPHeaders({ "x-forwarded-for": testClientIp() });
    await provide(context);
  },
});

export { expect } from "@playwright/test";
