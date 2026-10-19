import { describe, expect, it } from "vitest";
import { baseSlug, slugify, uniqueSlug } from "./slug";

describe("slug", () => {
  it("normaliza acentos, espacios y símbolos", () => {
    expect(slugify("  Lucía & Tomás!! ")).toBe("lucia-tomas");
    expect(baseSlug(["Lucía", "Tomás"], "es")).toBe("lucia-y-tomas");
    expect(baseSlug(["Lucía", "Tomás"], "en")).toBe("lucia-and-tomas");
  });

  it("limita la longitud sin dejar guion final", () => {
    const s = slugify("a".repeat(47) + " b");
    expect(s.length).toBeLessThanOrEqual(48);
    expect(s.endsWith("-")).toBe(false);
  });

  it("usa un valor de respaldo si no queda nada", () => {
    expect(baseSlug(["李", "王"], "es")).toBe("invitacion");
    expect(baseSlug(["Ana", "王"], "es")).toBe("invitacion");
    expect(slugify("李王")).toBe("");
  });

  it("añade sufijo numérico ante colisiones", async () => {
    const taken = new Set(["lucia-y-tomas", "lucia-y-tomas-2"]);
    expect(await uniqueSlug("lucia-y-tomas", async (s) => taken.has(s))).toBe("lucia-y-tomas-3");
    expect(await uniqueSlug("libre", async () => false)).toBe("libre");
  });

  it("recurre a sufijo aleatorio y falla si todo está ocupado", async () => {
    const takenUntilRandom = async (s: string) => !s.endsWith("-zz");
    expect(await uniqueSlug("x", takenUntilRandom, () => "zz")).toBe("x-zz");
    await expect(uniqueSlug("x", async () => true, () => "q")).rejects.toThrow();
  });
});
