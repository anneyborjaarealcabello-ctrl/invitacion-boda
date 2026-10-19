import { describe, expect, it } from "vitest";
import { assertSameOrigin } from "./origin";

const APP = "http://localhost:3100";
const req = (origin?: string) => new Request(`${APP}/api/v1/invitations/x`, { method: "PUT", headers: origin ? { origin } : {} });

describe("assertSameOrigin (CSRF, §9.5)", () => {
  it("acepta el origen propio", () => {
    expect(() => assertSameOrigin(req(APP), APP, { required: true })).not.toThrow();
  });

  it("rechaza siempre un origen ajeno", () => {
    for (const required of [true, false]) {
      expect(() => assertSameOrigin(req("https://evil.example"), APP, { required })).toThrow(expect.objectContaining({ code: "FORBIDDEN" }));
      expect(() => assertSameOrigin(req("http://localhost:3000"), APP, { required })).toThrow(expect.objectContaining({ code: "FORBIDDEN" }));
    }
  });

  it("sin Origin: solo se permite si la credencial no es ambiental", () => {
    expect(() => assertSameOrigin(req(), APP, { required: false })).not.toThrow();
    expect(() => assertSameOrigin(req(), APP, { required: true })).toThrow(expect.objectContaining({ code: "FORBIDDEN" }));
  });
});
