import { describe, expect, it } from "vitest";
import { marketFromCountry } from "./market";

describe("mercado (D-4 provisional)", () => {
  it("UE/EEE ⇒ EUROPE; resto ⇒ LATAM; sin dato ⇒ EUROPE", () => {
    expect(marketFromCountry("ES")).toBe("EUROPE");
    expect(marketFromCountry("it")).toBe("EUROPE");
    expect(marketFromCountry("MX")).toBe("LATAM");
    expect(marketFromCountry("AR")).toBe("LATAM");
    expect(marketFromCountry(null)).toBe("EUROPE");
    expect(marketFromCountry("xx1")).toBe("EUROPE");
  });
});
