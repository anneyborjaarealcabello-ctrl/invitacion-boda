import { describe, expect, it } from "vitest";
import { createRateLimiter } from "./rate-limit";

describe("rate limiter", () => {
  it("permite hasta el límite dentro de la ventana", () => {
    const rl = createRateLimiter({ limit: 3, windowMs: 1000 });
    expect([rl.hit("a", 0), rl.hit("a", 10), rl.hit("a", 20), rl.hit("a", 30)]).toEqual([true, true, true, false]);
  });

  it("libera intentos al pasar la ventana", () => {
    const rl = createRateLimiter({ limit: 1, windowMs: 1000 });
    expect(rl.hit("a", 0)).toBe(true);
    expect(rl.hit("a", 999)).toBe(false);
    expect(rl.hit("a", 1001)).toBe(true);
  });

  it("las claves son independientes", () => {
    const rl = createRateLimiter({ limit: 1, windowMs: 1000 });
    expect(rl.hit("a", 0)).toBe(true);
    expect(rl.hit("b", 0)).toBe(true);
  });

  it("acota el número de claves en memoria", () => {
    const rl = createRateLimiter({ limit: 1, windowMs: 10_000, maxKeys: 2 });
    rl.hit("a", 0);
    rl.hit("b", 1);
    rl.hit("c", 2); // expulsa "a"
    expect(rl.hit("a", 3)).toBe(true);
  });
});
