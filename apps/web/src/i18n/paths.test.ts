import { describe, expect, it } from "vitest";
import { localePath } from "./paths";

describe("localePath", () => {
  it("es (por defecto) sin prefijo; en con prefijo", () => {
    expect(localePath("es", "/panel")).toBe("/panel");
    expect(localePath("en", "/panel")).toBe("/en/panel");
    expect(localePath("en", "/")).toBe("/en");
    expect(localePath("es", "acceso")).toBe("/acceso");
  });
});
