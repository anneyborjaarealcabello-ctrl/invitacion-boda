/**
 * Accesibilidad automática (axe-core, WCAG 2.1 A/AA) de las pantallas principales y de las hojas
 * de la Fase 5 · Etapa A. Escritorio y móvil. No sustituye la revisión manual con lector de pantalla.
 */
import AxeBuilder from "@axe-core/playwright";
import type { Page } from "@playwright/test";
import { expect, test } from "./fixtures";

const TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"];

async function audit(page: Page, label: string) {
  const r = await new AxeBuilder({ page }).withTags(TAGS).analyze();
  const summary = r.violations.map((v) => `${label} · ${v.id} (${v.impact}): ${v.nodes.map((n) => n.target.join(" ")).slice(0, 3).join(" | ")}`);
  expect(summary).toEqual([]);
}

async function createDraft(page: Page) {
  const res = await page.request.post("/api/v1/invitations", {
    data: {
      templateId: "dev-aurora",
      paletteId: "rosa",
      doc: {
        lang: "es",
        couple: { names: ["Lucía", "Tomás"] },
        event: { date: "2027-09-18", time: "18:00", timezone: "Europe/Madrid" },
        sections: ["hero", "greeting", "countdown", "ceremony", "party", "schedule", "gallery", "gifts", "calendar", "rsvp"].map((id) => ({ id, enabled: true })),
        ceremony: { venue: "Capilla", address: "Calle Mayor 1" },
        gifts: { accounts: [{ id: "a1", holder: "Lucía", iban: "ES91 2100 0418 4502 0005 1332", alias: "" }] },
      },
      contact: { email: `e2e-a11y-${Date.now()}-${Math.random().toString(36).slice(2, 7)}@example.test` },
      consents: { privacy: true },
    },
  });
  expect(res.status()).toBe(201);
  const b = (await res.json()) as { slug: string; editKey: string };
  return `/editar/${b.slug}#k=${b.editKey}`;
}

const isDesktop = (page: Page) => (page.viewportSize()?.width ?? 0) >= 1024;

test.describe("accesibilidad (axe)", () => {
  test("inicio y galería de diseños", async ({ page }) => {
    await page.goto("/");
    await audit(page, "inicio");
    await page.goto("/crear");
    await expect(page.locator("main")).toBeVisible();
    await audit(page, "crear");
  });

  test("editor: panel de secciones y hojas de la Etapa A", async ({ page }) => {
    await page.goto(await createDraft(page));
    await expect(page.getByTestId("editor-preview")).toBeVisible();
    if (!isDesktop(page)) await page.getByTestId("nav-sections").click();
    await audit(page, "panel");
    for (const id of ["event", "countdown", "gallery", "gifts", "calendar", "rsvp", "music", "footer"]) {
      const scope = isDesktop(page) ? page : page.getByRole("dialog");
      if (!isDesktop(page) && !(await page.getByRole("dialog").getByTestId("sections-panel").isVisible().catch(() => false))) {
        await page.getByTestId("nav-sections").click();
      }
      await scope.getByTestId(`open-${id}`).click();
      await expect(page.getByTestId("editor-sheet")).toBeVisible();
      await audit(page, `hoja ${id}`);
      await page.getByTestId("editor-sheet").getByRole("button", { name: "Cancelar" }).click();
      await expect(page.getByTestId("editor-sheet")).toHaveCount(0);
    }
  });
});
