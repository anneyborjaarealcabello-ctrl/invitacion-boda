import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { FONTS } from "@inv/templates";
import { describe, expect, it } from "vitest";

const require = createRequire(import.meta.url);

describe("fuentes auto-alojadas", () => {
  it("cada fuente de la lista cerrada tiene paquete local OFL-1.1, misma familia y sin URLs remotas", () => {
    for (const [id, font] of Object.entries(FONTS)) {
      const pkg = JSON.parse(readFileSync(require.resolve(`@fontsource/${id}/package.json`), "utf8")) as { license: string };
      expect(pkg.license, id).toBe("OFL-1.1");
      const css = readFileSync(require.resolve(`@fontsource/${id}/latin-400.css`), "utf8");
      expect(css, id).toContain(`font-family: '${font.family}'`);
      expect(css, id).not.toMatch(/url\((["']?)https?:/);
    }
  });

  it("el módulo de fuentes importa exactamente los paquetes de la lista cerrada", () => {
    const src = readFileSync(new URL("./fonts.ts", import.meta.url), "utf8");
    const imported = [...new Set([...src.matchAll(/@fontsource\/([a-z-]+)\//g)].map((m) => m[1]))].sort();
    expect(imported).toEqual(Object.keys(FONTS).sort());
  });
});
