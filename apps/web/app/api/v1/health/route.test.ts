import { describe, expect, it } from "vitest";
import { GET } from "./route";

describe("GET /api/v1/health", () => {
  it("responde ok", async () => {
    const res = await GET(new Request("http://x.test/api/v1/health"));
    expect(res.status).toBe(200);
    expect(await res.json()).toMatchObject({ ok: true, service: "web" });
  });
});
