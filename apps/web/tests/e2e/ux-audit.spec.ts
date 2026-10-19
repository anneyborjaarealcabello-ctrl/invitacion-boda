/**
 * Correcciones de UX de la auditoría competitiva (docs/AUDITORIA_COMPETITIVA_FASE3.md, P1-1…P1-4).
 * Se comprueban en los tamaños críticos 375×667 (móvil pequeño) y 1280×720 (portátil).
 * "Visible" = dentro de la ventana y no tapado por otro elemento (p. ej. la barra fija inferior).
 */
import type { Locator, Page } from "@playwright/test";
import { expect, test } from "./fixtures";

const SMALL = { width: 375, height: 667 };
const LAPTOP = { width: 1280, height: 720 };

/** El centro del elemento está en la ventana y es el propio elemento (o un descendiente) quien recibe el clic. */
async function expectReachableWithoutScroll(page: Page, locator: Locator, opts: { pageAtTop?: boolean } = { pageAtTop: true }) {
  await expect(locator).toBeVisible();
  const ok = await locator.evaluate((el) => {
    const r = el.getBoundingClientRect();
    const x = r.left + r.width / 2;
    const y = r.top + r.height / 2;
    if (y < 0 || y > window.innerHeight || x < 0 || x > window.innerWidth) return false;
    const hit = document.elementFromPoint(x, y);
    return hit !== null && (hit === el || el.contains(hit));
  });
  expect(ok, "visible y no tapado sin desplazar").toBe(true);
  if (opts.pageAtTop) expect(await page.evaluate(() => window.scrollY)).toBe(0);
}

async function toReveal(page: Page) {
  await page.goto("/crear");
  await page.evaluate(() => localStorage.clear());
  await page.reload();
  await page.getByLabel("Nombre 1").fill("Lucía");
  await page.getByLabel("Nombre 2").fill("Tomás");
  await page.getByRole("button", { name: "Continuar" }).click();
  await page.getByLabel("Fecha de la boda").fill("2027-09-18");
  await page.getByRole("button", { name: "Continuar" }).click();
  await page.getByRole("button", { name: "Continuar" }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Diseñada para ustedes");
  await page.evaluate(() => window.scrollTo(0, 0));
}

for (const size of [SMALL, LAPTOP]) {
  test.describe(`UX de la auditoría · ${size.width}×${size.height}`, () => {
    test.use({ viewport: size });

    test("P1-1: la acción principal de la propuesta se ve sin desplazarse", async ({ page }) => {
      await toReveal(page);
      await expectReachableWithoutScroll(page, page.getByRole("button", { name: "Me gusta este diseño" }));
    });

    test("P1-2: 'Elegir este diseño' se ve en el diálogo sin desplazarse", async ({ page }) => {
      await toReveal(page);
      await page.getByRole("button", { name: /^Ver los \d+ diseños$/ }).click();
      await page.getByTestId("card-dev-noche-azul").click();
      const dialog = page.getByRole("dialog");
      await expect(dialog).toBeVisible();
      // El diálogo es modal y fijo: lo relevante es que él mismo no necesite desplazarse
      await expectReachableWithoutScroll(page, dialog.getByRole("button", { name: "Elegir este diseño" }), { pageAtTop: false });
      expect(await dialog.evaluate((d) => d.scrollTop)).toBe(0);
      // y la paleta, también accesible sin desplazar el diálogo
      await expect(dialog.getByRole("radio", { name: "Negro y oro" })).toBeInViewport();
    });

    test("P1-3: cada tarjeta ocupa el ancho de su columna", async ({ page }) => {
      await toReveal(page);
      await page.getByRole("button", { name: /^Ver los \d+ diseños$/ }).click();
      const items = page.locator('ul > li:has([data-testid^="card-"])');
      await expect(items).toHaveCount(8);
      for (const li of await items.all()) {
        const [cell, card] = await Promise.all([li.boundingBox(), li.locator('[data-testid^="card-"]').boundingBox()]);
        expect(Math.abs((cell?.width ?? 0) - (card?.width ?? -10))).toBeLessThanOrEqual(1);
      }
    });

    test("P1-4: con los filtros, al menos una fila de diseños es visible en la primera pantalla", async ({ page }) => {
      await toReveal(page);
      await page.getByRole("button", { name: /^Ver los \d+ diseños$/ }).click();
      await page.evaluate(() => window.scrollTo(0, 0));
      // Al menos la mitad de la miniatura de la primera fila se ve por encima de la barra fija
      // (antes de la corrección: 0 % en 375×667). `toBeInViewport` no basta: acepta 1 píxel.
      const visiblePct = await page.locator('[data-testid^="card-"] > div').first().evaluate((thumb) => {
        const t = thumb.getBoundingClientRect();
        const barTop = document.querySelector("#wizard-next")?.parentElement?.getBoundingClientRect().top ?? innerHeight;
        return (100 * Math.max(0, Math.min(t.bottom, barTop) - Math.max(t.top, 0))) / t.height;
      });
      expect(visiblePct).toBeGreaterThanOrEqual(50);
      // Sin desplazamiento horizontal de la página (los filtros se desplazan dentro de su fila)
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
      // Todos los filtros siguen siendo alcanzables: el último chip de estilo se puede activar
      const last = page.getByRole("button", { name: "Originales", exact: true });
      await last.scrollIntoViewIfNeeded();
      await last.click();
      await expect(last).toHaveAttribute("aria-pressed", "true");
    });
  });
}
