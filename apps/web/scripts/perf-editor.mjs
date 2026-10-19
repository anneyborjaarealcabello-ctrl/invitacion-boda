// RF-04: "el editor debe reflejar cada cambio en la preview en < 300 ms". Mide, con CPU×4 en
// perfil móvil, el tiempo desde el evento `input` de un campo de la hoja hasta que la vista
// previa muestra el nuevo texto (MutationObserver). 20 cambios; informa mediana y p95.
// Uso: node scripts/perf-editor.mjs http://localhost:3200
import { chromium, devices } from "@playwright/test";

const base = process.argv[2] ?? "http://localhost:3200";
const browser = await chromium.launch({ channel: "msedge" });
const ip = `198.51.100.${Math.floor(Math.random() * 200) + 20}`;
const context = await browser.newContext({ ...devices["Pixel 7"], locale: "es-ES", extraHTTPHeaders: { "x-forwarded-for": ip } });
const page = await context.newPage();
const res = await context.request.post(`${base}/api/v1/invitations`, {
  data: {
    templateId: "dev-aurora",
    paletteId: "rosa",
    doc: {
      lang: "es",
      couple: { names: ["Lucía", "Tomás"] },
      event: { date: "2027-09-18", time: "18:00", timezone: "Europe/Madrid" },
      sections: ["hero", "greeting", "countdown", "ceremony", "party", "schedule", "gallery", "gifts", "calendar", "rsvp"].map((id) => ({ id, enabled: true })),
    },
    contact: { email: `e2e-perf-${Date.now()}@example.test` },
    consents: { privacy: true },
  },
});
const d = await res.json();
await page.goto(`${base}/editar/${d.slug}#k=${d.editKey}`);
await page.getByTestId("editor-preview").waitFor();
const cdp = await context.newCDPSession(page);
await cdp.send("Emulation.setCPUThrottlingRate", { rate: 4 });

await page.getByTestId("nav-sections").click();
await page.getByRole("dialog").getByTestId("open-greeting").click();
const input = page.getByTestId("editor-sheet").getByLabel("Texto del saludo", { exact: true });
await input.waitFor();

const samples = [];
for (let i = 0; i < 20; i++) {
  const text = `Medida ${i} ${Math.random().toString(36).slice(2, 8)}`;
  const ms = await input.evaluate(
    (el, value) =>
      new Promise((resolve) => {
        const target = document.querySelector('[data-editor-preview] [data-field="greeting.text"]');
        const start = performance.now();
        const obs = new MutationObserver(() => {
          if (target.textContent === value) {
            obs.disconnect();
            resolve(performance.now() - start);
          }
        });
        obs.observe(target, { childList: true, characterData: true, subtree: true });
        const setter = Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, "value").set;
        setter.call(el, value);
        el.dispatchEvent(new Event("input", { bubbles: true }));
        setTimeout(() => {
          obs.disconnect();
          resolve(Infinity);
        }, 5000);
      }),
    text,
  );
  samples.push(ms);
}
samples.sort((a, b) => a - b);
const median = samples[Math.floor(samples.length / 2)];
const p95 = samples[Math.ceil(samples.length * 0.95) - 1];
console.log(JSON.stringify({ cpu: "×4 (Pixel 7)", n: samples.length, medianMs: Math.round(median), p95Ms: Math.round(p95), maxMs: Math.round(samples.at(-1)) }));
console.log(median < 300 && p95 < 500 ? "RF-04 cumplido (mediana < 300 ms, p95 < 500 ms)" : "RF-04 NO cumplido");
await browser.close();
process.exit(median < 300 && p95 < 500 ? 0 : 1);
