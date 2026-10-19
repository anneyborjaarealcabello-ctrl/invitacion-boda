import { describe, expect, it, vi } from "vitest";
import { z } from "zod";
import { AppError, readJson, toErrorResponse, withErrors, zodFieldErrors } from "./errors";

describe("contrato de errores", () => {
  it("AppError usa el estado HTTP de su código", () => {
    const e = new AppError("CONFLICT_VERSION");
    expect(e.status).toBe(409);
    expect(e.message).toBeTruthy();
  });

  it("serializa AppError con campos", () => {
    const { status, body } = toErrorResponse(new AppError("VALIDATION", undefined, { email: "email" }), {
      requestId: "r1",
    });
    expect(status).toBe(400);
    expect(body).toEqual({
      error: { code: "VALIDATION", message: expect.any(String), fields: { email: "email" }, requestId: "r1" },
    });
  });

  it("los errores desconocidos son 500 sin detalles internos y se registran", () => {
    const log = vi.fn();
    const { status, body } = toErrorResponse(new Error("secreto de BD"), { log });
    expect(status).toBe(500);
    expect(body.error.code).toBe("INTERNAL");
    expect(JSON.stringify(body)).not.toContain("secreto");
    expect(log).toHaveBeenCalledOnce();
  });

  it("convierte errores de Zod en mapa de campos", () => {
    const r = z.object({ a: z.object({ b: z.string() }), c: z.number() }).safeParse({ a: { b: 1 } });
    expect(r.success).toBe(false);
    if (!r.success) expect(Object.keys(zodFieldErrors(r.error)).sort()).toEqual(["a.b", "c"]);
  });

  it("withErrors traduce excepciones a respuestas JSON", async () => {
    const handler = withErrors(async () => {
      throw new AppError("NOT_FOUND");
    });
    const res = await handler(new Request("http://x.test/", { headers: { "x-request-id": "abc" } }));
    expect(res.status).toBe(404);
    expect(res.headers.get("x-request-id")).toBe("abc");
    expect((await res.json()).error.code).toBe("NOT_FOUND");
  });

  it("withErrors deja pasar respuestas correctas", async () => {
    const handler = withErrors(async () => Response.json({ ok: true }));
    const res = await handler(new Request("http://x.test/"));
    expect(res.status).toBe(200);
  });

  it("readJson rechaza JSON inválido y datos que no cumplen el esquema", async () => {
    const schema = z.object({ email: z.string().email("email") });
    const bad = new Request("http://x.test/", { method: "POST", body: "{no json" });
    await expect(readJson(bad, schema)).rejects.toMatchObject({ code: "VALIDATION" });
    const invalid = new Request("http://x.test/", { method: "POST", body: JSON.stringify({ email: "prueba-invalida" }) });
    await expect(readJson(invalid, schema)).rejects.toMatchObject({ code: "VALIDATION", fields: { email: "email" } });
    const ok = new Request("http://x.test/", { method: "POST", body: JSON.stringify({ email: "a@b.co" }) });
    await expect(readJson(ok, schema)).resolves.toEqual({ email: "a@b.co" });
  });

  it("readJson rechaza cuerpos demasiado grandes (413), declarados o reales", async () => {
    const schema = z.object({ t: z.string() });
    const body = JSON.stringify({ t: "ñ".repeat(60) }); // 2 bytes por carácter
    const real = new Request("http://x.test/", { method: "POST", body });
    await expect(readJson(real, schema, { maxBytes: 100 })).rejects.toMatchObject({ code: "PAYLOAD_TOO_LARGE", status: 413 });
    const declared = new Request("http://x.test/", { method: "POST", body: "{}", headers: { "content-length": "999999" } });
    await expect(readJson(declared, schema)).rejects.toMatchObject({ code: "PAYLOAD_TOO_LARGE" });
    const ok = new Request("http://x.test/", { method: "POST", body });
    await expect(readJson(ok, schema, { maxBytes: 200 })).resolves.toEqual({ t: "ñ".repeat(60) });
  });
});
