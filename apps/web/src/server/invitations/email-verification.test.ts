import { describe, expect, it } from "vitest";
import {
  generateVerificationToken,
  hashVerificationToken,
  isWellFormedVerificationToken,
  verificationUrl,
} from "./email-verification";

describe("token de verificación de email (INC-9)", () => {
  it("256 bits en base64url, distinto cada vez y con formato validado", () => {
    const tokens = new Set(Array.from({ length: 200 }, generateVerificationToken));
    expect(tokens.size).toBe(200);
    for (const t of tokens) {
      expect(isWellFormedVerificationToken(t)).toBe(true);
      expect(Buffer.from(t, "base64url")).toHaveLength(32);
    }
    expect(isWellFormedVerificationToken("A".repeat(42))).toBe(false);
    expect(isWellFormedVerificationToken("<script>".padEnd(43, "a"))).toBe(false);
  });

  it("solo se guarda el hash SHA-256", () => {
    const t = generateVerificationToken();
    const h = hashVerificationToken(t);
    expect(h).toMatch(/^[0-9a-f]{64}$/);
    expect(h).not.toContain(t);
    expect(hashVerificationToken(t)).toBe(h);
  });

  it("el token va en el fragmento y la ruta respeta el idioma", () => {
    expect(verificationUrl("https://app.example.com/", "es", "TOK")).toBe("https://app.example.com/verificar#t=TOK");
    expect(verificationUrl("https://app.example.com", "en", "TOK")).toBe("https://app.example.com/en/verificar#t=TOK");
  });
});
