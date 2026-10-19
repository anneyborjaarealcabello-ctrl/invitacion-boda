// Auditoría de accesibilidad (axe-core, WCAG 2.1 A/AA) del editor (Fase 4): editor cerrado, cada
// hoja abierta, confirmación de descarte, diálogo de conflicto y menú móvil. axe-core es el motor
// que ya incluye Lighthouse; no se instala nada adicional.
// Uso: node scripts/a11y-editor.mjs http://localhost:3200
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
  console.log(`${result.violations.length === 0 ? "OK" : "XX"} ${label}: ${result.violations.length} infracciones, ${result.passes.length} reglas superadas`);
  for (const v of result.violations) {
    console.log(`   - [${v.impact}] ${v.id}: ${v.help} (${v.nodes.length} nodos)`);
    for (const n of v.nodes.slice(0, 3)) console.log(`       ${n.target.join(" ")}`);
  }
}

async function createDraft(request, ip) {
  const res = await request.post(`${base}/api/v1/invitations`, {
    headers: { "x-forwarded-for": ip },
    data: {
      templateId: "dev-aurora",
      paletteId: "rosa",
      doc: {
        lang: "es",
        couple: { names: ["Lucía", "Tomás"] },
        event: { date: "2027-09-18", time: "18:00", timezone: "Europe/Madrid" },
        sections: ["hero", "greeting", "countdown", "ceremony", "party", "schedule"].map((id) => ({ id, enabled: true })),
      },
      contact: { email: `e2e-a11y-${Date.now()}-${Math.random().toString(36).slice(2, 6)}@example.test` },
      consents: { privacy: true },
    },
  });
  return res.json();
}

for (const [name, ctx] of [
  ["escritorio", devices["Desktop Edge"]],
  ["móvil", devices["Pixel 7"]],
]) {
  console.log(`\n## ${name}`);
  const ip = `198.51.100.${Math.floor(Math.random() * 200) + 20}`;
  const context = await browser.newContext({ ...ctx, locale: "es-ES", extraHTTPHeaders: { "x-forwarded-for": ip } });
  const page = await context.newPage();
  const d = await createDraft(context.request, ip);
  await page.goto(`${base}/editar/${d.slug}#k=${d.editKey}`);
  await page.getByTestId("editor-preview").waitFor();
  await audit(page, "editor");
  const desktop = (page.viewportSize()?.width ?? 0) >= 1024;
  const sheet = page.getByTestId("editor-sheet");

  for (const id of ["hero", "greeting", "ceremony", "party", "schedule", "design", "colors", "typography"]) {
    if (desktop) await page.getByTestId(`open-${id}`).click();
    else if (["design", "colors", "typography"].includes(id)) await page.getByTestId(`nav-${id}`).click();
    else {
      await page.getByTestId("nav-sections").click();
      if (id === "hero") await audit(page, "menú de secciones (móvil)");
      await page.getByRole("dialog").getByTestId(`open-${id}`).click();
    }
    await sheet.waitFor();
    await audit(page, `hoja ${id}`);
    if (id === "greeting") {
      await sheet.getByLabel("Texto del saludo", { exact: true }).fill("Hola");
      await sheet.getByRole("button", { name: "Cancelar" }).click();
      await sheet.getByText("¿Descartar los cambios de esta sección?").waitFor();
      await audit(page, "confirmación de descarte");
      await sheet.getByRole("button", { name: "Descartar" }).click();
      continue;
    }
    if (id === "colors") {
      await sheet.locator('[data-field-input="theme.colors.title"]').fill("#fbf4f2");
      await sheet.getByRole("alert").waitFor();
      await audit(page, "colores con contraste insuficiente");
    }
    await sheet.getByRole("button", { name: "Cancelar" }).click();
    const discard = sheet.getByRole("button", { name: "Descartar" });
    if (await discard.isVisible().catch(() => false)) await discard.click();
    await sheet.waitFor({ state: "detached" });
  }

  // Estado de conflicto y su diálogo: otro "dispositivo" guarda primero
  const other = await browser.newContext({ ...ctx, locale: "es-ES", extraHTTPHeaders: { "x-forwarded-for": ip } });
  const p2 = await other.newPage();
  await p2.goto(`${base}/editar/${d.slug}#k=${d.editKey}`);
  await p2.getByTestId("editor-preview").waitFor();
  const cur = await (await p2.request.get(`${base}/api/v1/invitations/${d.slug}`)).json();
  await p2.request.put(`${base}/api/v1/invitations/${d.slug}`, {
    headers: { Origin: new URL(base).origin },
    data: { templateId: cur.templateId, paletteId: cur.paletteId, doc: { ...cur.doc, greeting: { ...cur.doc.greeting, text: "Otro" } }, version: cur.version, saveKind: "auto" },
  });
  await other.close();
  if (desktop) await page.getByTestId("open-greeting").click();
  else {
    await page.getByTestId("nav-sections").click();
    await page.getByRole("dialog").getByTestId("open-greeting").click();
  }
  await sheet.getByLabel("Texto del saludo", { exact: true }).fill("Mío");
  await sheet.getByRole("button", { name: "Aplicar" }).click();
  await page.locator('[data-testid="save-status"][data-status="conflict"]').waitFor({ timeout: 20000 });
  await audit(page, "estado de conflicto");
  await page.getByRole("button", { name: "Resolver" }).click();
  await page.getByTestId("conflict-dialog").waitFor();
  await audit(page, "diálogo de conflicto");
  await context.close();
}

await browser.close();
console.log(`\nTotal de infracciones: ${total}`);
process.exit(total === 0 ? 0 : 1);
