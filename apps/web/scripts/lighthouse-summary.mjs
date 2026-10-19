// Resume informes JSON de Lighthouse: puntuaciones, métricas clave y auditorías fallidas.
// Uso: node scripts/lighthouse-summary.mjs .lighthouse/crear-mobile.json [...]
import { readFileSync } from "node:fs";

for (const file of process.argv.slice(2)) {
  const r = JSON.parse(readFileSync(file, "utf8"));
  const a = r.audits;
  const score = (c) => (r.categories[c] ? Math.round(r.categories[c].score * 100) : "—");
  const ms = (id) => (a[id]?.numericValue != null ? `${Math.round(a[id].numericValue)} ms` : "—");
  console.log(`\n## ${file}  (${r.configSettings.formFactor}, Lighthouse ${r.lighthouseVersion})`);
  console.log(`Puntuación  rendimiento ${score("performance")} · accesibilidad ${score("accessibility")} · buenas prácticas ${score("best-practices")}`);
  console.log(`FCP ${ms("first-contentful-paint")} · LCP ${ms("largest-contentful-paint")} · TBT ${ms("total-blocking-time")} · CLS ${a["cumulative-layout-shift"]?.numericValue?.toFixed(3)} · SI ${ms("speed-index")} · TTI ${ms("interactive")}`);
  const items = a["network-requests"]?.details?.items ?? [];
  const kb = (n) => `${Math.round(n / 1024)} kB`;
  const by = (re) => items.filter((i) => re.test(i.url)).reduce((s, i) => s + (i.transferSize ?? 0), 0);
  const origin = new URL(r.finalDisplayedUrl).origin;
  const foreign = items.filter((i) => !i.url.startsWith(origin) && !i.url.startsWith("data:"));
  console.log(`Peticiones ${items.length} · total ${kb(items.reduce((s, i) => s + (i.transferSize ?? 0), 0))} · JS ${kb(by(/\.js(\?|$)/))} · fuentes ${kb(by(/\.woff2?(\?|$)/))} · terceros ${foreign.length}`);
  const failed = Object.values(a).filter(
    (x) => x.score !== null && x.score < 0.9 && x.scoreDisplayMode !== "informative" && x.scoreDisplayMode !== "manual" && x.scoreDisplayMode !== "notApplicable",
  );
  for (const f of failed) console.log(`  ✗ ${f.id} (${Math.round(f.score * 100)}): ${f.displayValue ?? ""}`);
}
