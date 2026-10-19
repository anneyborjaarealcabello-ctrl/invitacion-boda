import { afterEach, describe, expect, it, vi } from "vitest";
import { createDraft, newClientRef, readEditLink } from "./api";

afterEach(() => vi.unstubAllGlobals());

describe("cliente del wizard", () => {
  it("lee el enlace de edición (clave en el fragmento)", () => {
    const key = "A".repeat(22);
    expect(readEditLink({ search: "?i=lucia-y-tomas", hash: `#k=${key}` })).toEqual({ slug: "lucia-y-tomas", editKey: key });
    expect(readEditLink({ search: "?i=x", hash: "#k=corta" })).toBeNull();
    expect(readEditLink({ search: "", hash: `#k=${key}` })).toBeNull();
  });

  it("genera UUID v4", () => {
    expect(newClientRef()).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/);
  });

  it("traduce el contrato de error y los fallos de red", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => Response.json({ error: { code: "VALIDATION", message: "x", fields: { "contact.email": "email" } } }, { status: 400 })),
    );
    const body = { templateId: "t", paletteId: "p", doc: {} as never, contact: { email: "x" }, consents: { privacy: true }, clientRef: "r" };
    expect(await createDraft(body)).toEqual({ ok: false, error: { code: "VALIDATION", fields: { "contact.email": "email" } } });

    vi.stubGlobal("fetch", vi.fn(async () => Promise.reject(new TypeError("offline"))));
    expect(await createDraft(body)).toEqual({ ok: false, error: { code: "NETWORK" } });

    vi.stubGlobal("fetch", vi.fn(async () => new Response("<html>", { status: 502 })));
    expect(await createDraft(body)).toEqual({ ok: false, error: { code: "INTERNAL" } });
  });
});
