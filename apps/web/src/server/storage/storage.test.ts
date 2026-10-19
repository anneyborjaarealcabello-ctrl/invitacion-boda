import { mkdtemp, readdir, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, describe, expect, it } from "vitest";
import { createLocalStorage, getStorage, isStorageKey } from "./storage";

const KEY = `${"A".repeat(22)}.webp`;
let dir = "";

afterAll(async () => {
  if (dir) await rm(dir, { recursive: true, force: true });
});

describe("almacenamiento local", () => {
  it("solo acepta claves con el formato exacto (sin recorridos de ruta)", () => {
    expect(isStorageKey(KEY)).toBe(true);
    for (const bad of ["../x.webp", "..\\x.webp", `${"A".repeat(22)}.png`, `a/${KEY}`, `${KEY}/..`, "", "x.webp"]) {
      expect(isStorageKey(bad), bad).toBe(false);
    }
  });

  it("guarda, lee, no sobrescribe y borra", async () => {
    dir = await mkdtemp(join(tmpdir(), "inv-storage-"));
    const s = createLocalStorage(dir);
    await s.put(KEY, Buffer.from("x"), "image/webp");
    expect((await s.read(KEY))?.toString()).toBe("x");
    await expect(s.put(KEY, Buffer.from("y"), "image/webp")).rejects.toThrow();
    expect(s.publicUrl(KEY)).toBe(`/uploads/${KEY}`);
    await expect(s.put("../fuera.webp", Buffer.from("z"), "image/webp")).rejects.toThrow();
    expect(await s.read("../fuera.webp")).toBeNull();
    await s.delete(KEY);
    expect(await readdir(dir)).toEqual([]);
  });

  it("se niega a funcionar en producción", () => {
    expect(() => getStorage("production")).toThrow(/producción/);
    expect(() => getStorage("test")).not.toThrow();
  });
});
