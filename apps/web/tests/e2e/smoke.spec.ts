import { expect, test } from "./fixtures";
import { COUPLE_A, COUPLE_B, mailsTo, signInAs, trackPageErrors } from "./helpers";

test.describe("Fase 1 · humo", () => {
  test("la app arranca y las rutas localizadas responden", async ({ page, request }) => {
    const errors = trackPageErrors(page);
    expect((await request.get("/api/v1/health")).ok()).toBe(true);

    await page.goto("/");
    await expect(page.locator("html")).toHaveAttribute("lang", "es");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Invitaciones de boda digitales");

    await page.goto("/en");
    await expect(page.locator("html")).toHaveAttribute("lang", "en");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Digital wedding invitations");
    expect(errors).toEqual([]);
  });

  test("sin sesión: /panel redirige al acceso y la API responde 401", async ({ page, request }) => {
    await page.goto("/panel");
    await expect(page).toHaveURL(/\/acceso$/);
    const res = await request.get(`/api/v1/panel/${COUPLE_A.slug}/summary`);
    expect(res.status()).toBe(401);
    expect((await res.json()).error.code).toBe("UNAUTHORIZED");
  });

  test("email inválido muestra error del campo", async ({ page }) => {
    await page.goto("/acceso");
    await page.getByLabel(/email/i).fill("prueba-invalida");
    await page.getByRole("button", { name: /enlace/i }).click();
    // (getByRole("alert") también coincidiría con el anunciador de rutas de Next)
    await expect(page.locator("#email-error")).toHaveText("Introduce un email válido.");
    await expect(page).toHaveURL(/\/acceso$/);
  });

  test("email desconocido: misma pantalla y ningún correo enviado (sin enumeración)", async ({ page }) => {
    const since = Date.now();
    const unknown = `nadie-${since}@example.test`;
    await page.goto("/acceso");
    await page.getByLabel(/email/i).fill(unknown);
    await page.getByRole("button", { name: /enlace/i }).click();
    await expect(page).toHaveURL(/revisa-tu-correo/);
    await page.waitForTimeout(1000);
    expect(await mailsTo(unknown, since)).toEqual([]);
  });

  test("flujo completo: enlace mágico → panel → resumen → 403 ajeno → cierre de sesión", async ({ page }) => {
    const errors = trackPageErrors(page);
    const link = await signInAs(page, COUPLE_A.email);

    // Acceso permitido al panel propio
    await expect(page).toHaveURL(/\/panel$/);
    await expect(page.getByTestId("session-email")).toHaveText(COUPLE_A.email);
    await page.getByRole("link", { name: new RegExp(COUPLE_A.names) }).click();
    await expect(page.getByTestId("summary-names")).toHaveText(COUPLE_A.names);
    await expect(page.getByTestId("summary-status")).toHaveText("Borrador");

    // API propia: 200; API ajena: 403 con el contrato de error
    const own = await page.request.get(`/api/v1/panel/${COUPLE_A.slug}/summary`);
    expect(own.status()).toBe(200);
    expect(own.headers()["cache-control"]).toContain("no-store");
    const other = await page.request.get(`/api/v1/panel/${COUPLE_B.slug}/summary`);
    expect(other.status()).toBe(403);
    expect((await other.json()).error.code).toBe("FORBIDDEN");

    // Página ajena: 403 (AT-23)
    const resp = await page.goto(`/panel/${COUPLE_B.slug}`);
    expect(resp?.status()).toBe(403);
    await expect(page.getByText("Esta invitación pertenece a otra cuenta.")).toBeVisible();

    // Inexistente: 404
    expect((await page.goto("/panel/no-existe-xyz"))?.status()).toBe(404);

    // Cerrar sesión
    await page.goto("/panel");
    await page.getByRole("button", { name: "Cerrar sesión" }).click();
    await expect(page).toHaveURL(/\/acceso$/);
    await page.goto("/panel");
    await expect(page).toHaveURL(/\/acceso$/);

    // El enlace es de un solo uso
    await page.goto(link);
    await expect(page).toHaveURL(/\/acceso\/error/);
    await expect(page.getByText(/ya se usó o caducó/)).toBeVisible();

    expect(errors).toEqual([]);
  });

  test("en inglés: el correo y la redirección respetan el idioma", async ({ page }) => {
    await signInAs(page, COUPLE_B.email, "/en/acceso");
    await expect(page).toHaveURL(/\/en\/panel$/);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Your dashboard");
  });
});
