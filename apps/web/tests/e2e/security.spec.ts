import { expect, test } from "./fixtures";
import { COUPLE_A, mailsTo } from "./helpers";

/**
 * Regresión de seguridad: el enlace mágico nunca debe apuntar a un host controlado por quien
 * hace la petición (inyección de cabecera Host / X-Forwarded-Host → robo del token).
 */
test.describe("Seguridad · enlace mágico", () => {
  test("una cabecera Host/X-Forwarded-Host falsa no altera el dominio del enlace", async ({ request, baseURL }) => {
    const evil = { host: "atacante.test", "x-forwarded-host": "atacante.test" };
    const csrfRes = await request.get("/api/auth/csrf", { headers: evil });
    const { csrfToken } = (await csrfRes.json()) as { csrfToken: string };

    const since = Date.now();
    await request.post("/api/auth/signin/magic-link", {
      headers: evil,
      form: { email: COUPLE_A.email, csrfToken, callbackUrl: "/panel" },
      maxRedirects: 0,
    });
    await new Promise((r) => setTimeout(r, 1500));

    const links = (await mailsTo(COUPLE_A.email, since)).map((m) => m.text.match(/https?:\/\/[^\s/]+/)?.[0]);
    // O no se envía nada, o el enlace apunta al dominio real de la app
    for (const origin of links) expect(origin).toBe(new URL(baseURL as string).origin);
    expect(links.join(" ")).not.toContain("atacante.test");
  });
});
