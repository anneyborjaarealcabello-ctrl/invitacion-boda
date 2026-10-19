// Auditoría de accesibilidad (axe-core, WCAG 2.1 A/AA) de cada paso del wizard, incluidos los
// que Lighthouse no alcanza (propuesta, galería, vista completa, guardar). axe-core es el motor
// que Lighthouse ya incluye; no se instala nada adicional.
// Uso: node scripts/a11y-flow.mjs http://localhost:3200
import { createRequire } from "node:module";
import { chromium, devices } from "@playwright/test";

const require = createRequire(import.meta.url);
const axePath = require.resolve("axe-core/axe.min.js", { paths: [require.resolve("lighthouse/package.json")] });
const base = process.argv[2] ?? "http://localhost:3200";
const browser = await chromium.launch({ channel: "msedge" });
let total = 0;

async function audit(page, label) {
  await page.addScriptTag({ path: axePath });
  const result = await page.evaluate(async () =>
    window.axe.run(document, { runOnly: { type: "tag", values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"] } }),
  );
  total += result.violations.length;
  console.log(`${result.violations.length === 0 ? "✓" : "✗"} ${label}: ${result.violations.length} infracciones, ${result.passes.length} reglas superadas`);
  for (const v of result.violations) {
    console.log(`   - [${v.impact}] ${v.id}: ${v.help} (${v.nodes.length} nodos)`);
    for (const n of v.nodes.slice(0, 3)) console.log(`       ${n.target.join(" ")} — ${n.failureSummary?.split("\n")[1] ?? ""}`);
  }
}

for (const [name, ctx] of [
  ["escritorio", devices["Desktop Edge"]],
  ["móvil", devices["Pixel 7"]],
]) {
  console.log(`\n## ${name}`);
  const context = await browser.newContext({ ...ctx, locale: "es-ES" });
  const page = await context.newPage();
  await page.goto(`${base}/crear`);
  await page.evaluate(() => localStorage.clear());
  await page.reload();
  await page.getByLabel("Nombre 1").waitFor();
  await audit(page, "nombres");
  await page.getByLabel("Nombre 1").fill("Lucía");
  await page.getByLabel("Nombre 2").fill("Tomás");
  await page.getByRole("button", { name: "Continuar" }).click();
  await page.getByLabel("Fecha de la boda").fill("2027-09-18");
  await audit(page, "fecha");
  await page.getByRole("button", { name: "Continuar" }).click();
  await page.getByRole("button", { name: "Románticas", exact: true }).click();
  await audit(page, "estilo");
  await page.getByRole("button", { name: "Continuar" }).click();
  await page.getByRole("region", { name: "Vista previa de la propuesta" }).waitFor();
  await audit(page, "propuesta");
  await page.getByRole("button", { name: /^Ver los \d+ diseños$/ }).click();
  await page.locator('[data-testid^="card-"]').nth(7).waitFor();
  await audit(page, "galería");
  await page.getByRole("button", { name: /Cambiar/ }).click();
  await audit(page, "galería · editor de nombres");
  await page.getByRole("button", { name: "Listo" }).click();
  await page.getByTestId("card-dev-noche-azul").click();
  await page.getByRole("dialog").waitFor();
  await audit(page, "vista completa (diálogo)");
  await page.getByRole("button", { name: "Elegir este diseño" }).click();
  await page.getByLabel("Email", { exact: true }).waitFor();
  await audit(page, "guardar");
  await context.close();
}
await browser.close();
console.log(`\nTotal de infracciones: ${total}`);
process.exitCode = total === 0 ? 0 : 1;
