// Medición de la galería (Fase 3): Lighthouse solo cubre la carga inicial de /crear.
// Recorre el flujo real hasta la galería y mide fuentes, bytes, peticiones a terceros y el
// tiempo hasta pintar las tarjetas. Con CPU ralentizada ×4 para aproximar un móvil.
// Uso: node scripts/perf-gallery.mjs http://localhost:3200
import { chromium, devices } from "@playwright/test";

const base = process.argv[2] ?? "http://localhost:3200";
const browser = await chromium.launch({ channel: "msedge" });

for (const profile of [
  { name: "escritorio", ctx: { ...devices["Desktop Edge"] }, cpu: 1 },
  { name: "móvil (CPU ×4)", ctx: { ...devices["Pixel 7"] }, cpu: 4 },
]) {
  const context = await browser.newContext({ ...profile.ctx, locale: "es-ES" });
  const page = await context.newPage();
  const cdp = await context.newCDPSession(page);
  await cdp.send("Emulation.setCPUThrottlingRate", { rate: profile.cpu });

  const requests = [];
  page.on("requestfinished", async (req) => {
    const sizes = await req.sizes().catch(() => null);
    requests.push({ url: req.url(), type: req.resourceType(), bytes: sizes ? sizes.responseBodySize + sizes.responseHeadersSize : 0 });
  });

  await page.goto(`${base}/crear`);
  await page.evaluate(() => localStorage.clear());
  await page.reload();
  await page.getByLabel("Nombre 1").fill("Lucía");
  await page.getByLabel("Nombre 2").fill("Tomás");
  await page.getByRole("button", { name: "Continuar" }).click();
  await page.getByLabel("Fecha de la boda").fill("2027-09-18");
  await page.getByRole("button", { name: "Continuar" }).click();
  const tReveal0 = Date.now();
  await page.getByRole("button", { name: "Continuar" }).click();
  await page.getByRole("region", { name: "Vista previa de la propuesta" }).waitFor();
  const revealMs = Date.now() - tReveal0;

  const before = requests.length;
  const t0 = Date.now();
  await page.getByRole("button", { name: /^Ver los \d+ diseños$/ }).click();
  await page.locator('[data-testid^="card-"]').nth(7).waitFor();
  await page.evaluate(() => document.fonts.ready);
  const galleryMs = Date.now() - t0;
  await page.waitForLoadState("networkidle");

  const fonts = requests.filter((r) => r.type === "font");
  const foreign = requests.filter((r) => !r.url.startsWith(base));
  const loadedFamilies = await page.evaluate(() =>
    [...document.fonts].filter((f) => f.status === "loaded").map((f) => `${f.family.replace(/"/g, "")} ${f.style}`),
  );
  const kb = (n) => `${Math.round(n / 1024)} kB`;
  console.log(`\n## Galería · ${profile.name}`);
  console.log(`Propuesta pintada en ${revealMs} ms · galería (8 tarjetas + fuentes listas) en ${galleryMs} ms`);
  console.log(`Peticiones totales ${requests.length} (al abrir la galería: ${requests.length - before}) · ${kb(requests.reduce((s, r) => s + r.bytes, 0))}`);
  console.log(`Fuentes descargadas ${fonts.length} · ${kb(fonts.reduce((s, r) => s + r.bytes, 0))} · terceros ${foreign.length}`);
  console.log(`Familias cargadas: ${[...new Set(loadedFamilies)].sort().join(", ")}`);
  await context.close();
}
await browser.close();
