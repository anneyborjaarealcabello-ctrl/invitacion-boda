/**
 * Toda clave de traducción literal usada en el código existe en los mensajes (es y en tienen
 * las mismas claves por messages.test.ts). Analiza `const x = useTranslations("ns")` /
 * `await getTranslations("ns")` y las llamadas `x("clave")` con literal.
 */
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import es from "../messages/es.json";

const ROOT = fileURLToPath(new URL("../..", import.meta.url));

function files(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) return name === "node_modules" || name.startsWith(".") ? [] : files(p);
    return /\.tsx?$/.test(name) && !/\.test\.tsx?$/.test(name) ? [p] : [];
  });
}

function has(obj: unknown, path: string): boolean {
  return path.split(".").reduce<unknown>((o, k) => (o && typeof o === "object" ? (o as Record<string, unknown>)[k] : undefined), obj) !== undefined;
}

describe("uso de mensajes", () => {
  it("todas las claves literales usadas existen", () => {
    const missing: string[] = [];
    for (const file of [...files(join(ROOT, "app")), ...files(join(ROOT, "src"))]) {
      const src = readFileSync(file, "utf8");
      // Declaraciones en orden: una misma variable (p. ej. `t`) puede declararse en varias
      // funciones con distinto namespace; cada llamada usa la declaración anterior más cercana
      const decls = [
        ...src.matchAll(/const\s+(\w+)\s*=\s*(?:await\s+)?(?:useTranslations|getTranslations)\(\s*(?:"([^"]*)"|\{[^}]*namespace:\s*"([^"]*)"[^}]*\})?\s*\)/g),
      ].map((m) => ({ name: m[1] as string, ns: m[2] ?? m[3] ?? "", at: m.index ?? 0 }));
      for (const name of new Set(decls.map((d) => d.name))) {
        for (const call of src.matchAll(new RegExp(`\\b${name}\\(\\s*"([^"]+)"`, "g"))) {
          const decl = decls.filter((d) => d.name === name && d.at < (call.index ?? 0)).at(-1);
          if (!decl) continue;
          const key = decl.ns ? `${decl.ns}.${call[1]}` : (call[1] as string);
          if (!has(es, key)) missing.push(`${file.replace(ROOT, "")}: ${key}`);
        }
      }
    }
    expect(missing).toEqual([]);
  });
});
