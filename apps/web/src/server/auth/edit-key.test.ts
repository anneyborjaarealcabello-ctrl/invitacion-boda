import { describe, expect, it } from "vitest";
import { editKeyFromRequest, generateEditKey, hashEditKey, isWellFormedEditKey, verifyEditKey } from "./edit-key";

describe("editKey", () => {
  it("genera claves de 128 bits en base64url, distintas cada vez", () => {
    const keys = new Set(Array.from({ length: 200 }, generateEditKey));
    expect(keys.size).toBe(200);
    for (const k of keys) {
      expect(isWellFormedEditKey(k)).toBe(true);
      expect(Buffer.from(k, "base64url")).toHaveLength(16);
    }
  });

  it("verifica contra el hash guardado", () => {
    const key = generateEditKey();
    const hash = hashEditKey(key);
    expect(hash).toMatch(/^[0-9a-f]{64}$/);
    expect(hash).not.toContain(key);
    expect(verifyEditKey(key, hash)).toBe(true);
    expect(verifyEditKey(generateEditKey(), hash)).toBe(false);
  });

  it("rechaza claves o hashes mal formados sin lanzar", () => {
    const hash = hashEditKey(generateEditKey());
    expect(verifyEditKey("corta", hash)).toBe(false);
    expect(verifyEditKey(generateEditKey(), "no-es-hash")).toBe(false);
  });

  it("lee la cabecera Authorization: EditKey", () => {
    const key = generateEditKey();
    const req = (h?: string) => new Request("http://x.test/", h ? { headers: { authorization: h } } : {});
    expect(editKeyFromRequest(req(`EditKey ${key}`))).toBe(key);
    expect(editKeyFromRequest(req(`Bearer ${key}`))).toBeNull();
    expect(editKeyFromRequest(req("EditKey <script>"))).toBeNull();
    expect(editKeyFromRequest(req())).toBeNull();
  });
});
