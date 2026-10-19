import type { Page } from "@playwright/test";
import { expect, newClientContext, test } from "./fixtures";
import { COUPLE_C, magicLinkFor, mailsTo, signInAs, trackPageErrors } from "./helpers";

/** Emails únicos por ejecución y proyecto: `e2e-*@example.test` (dominio reservado). */
const uniqueEmail = (tag: string) => `e2e-${tag}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}@example.test`;

/** Enlaces del correo "draft_saved" (rutas relativas): edición (#k=) y verificación (#t=). */
async function draftLinks(email: string, since: number) {
  let links = { edit: "", verify: "" };
  await expect
    .poll(async () => {
      const mail = (await mailsTo(email, since)).find((m) => m.template === "draft_saved");
      const rel = (re: RegExp) => (mail?.text.match(re)?.[0] ?? "").replace(/^https?:\/\/[^/]+/, "");
      links = { edit: rel(/https?:\/\/\S+\/crear\?i=\S+#k=\S+/), verify: rel(/https?:\/\/\S+\/verificar#t=\S+/) };
      return Boolean(links.edit && links.verify);
    })
    .toBe(true);
  return links;
}

const h1 = (page: Page) => page.getByRole("heading", { level: 1 });

async function fillNames(page: Page, a: string, b: string) {
  await page.getByLabel("Nombre 1").fill(a);
  await page.getByLabel("Nombre 2").fill(b);
}

async function toStyleStep(page: Page, path = "/crear") {
  await page.goto(path);
  await fillNames(page, "Lucía", "Tomás");
  await page.getByRole("button", { name: "Continuar" }).click();
  await page.getByLabel("Fecha de la boda").fill("2027-09-18");
  await page.getByRole("button", { name: "Continuar" }).click();
  await expect(h1(page)).toHaveText("¿Cómo imaginan su boda?");
}

async function toReveal(page: Page, category?: string) {
  await toStyleStep(page);
  if (category) await page.getByRole("button", { name: category, exact: true }).click();
  await page.getByRole("button", { name: "Continuar" }).click();
  await expect(h1(page)).toHaveText("Diseñada para ustedes");
}

async function toGallery(page: Page) {
  await toReveal(page);
  await page.getByRole("button", { name: /^Ver los \d+ diseños$/ }).click();
  await expect(h1(page)).toHaveText("Elijan su diseño");
}

/** Abre la vista completa de una tarjeta y la elige. */
async function chooseInGallery(page: Page, templateId: string, paletteId: string) {
  await page.getByTestId(`card-${templateId}-${paletteId}`).click();
  await expect(page.getByRole("dialog")).toBeVisible();
  await page.getByRole("button", { name: "Elegir este diseño" }).click();
  await expect(h1(page)).toHaveText("¿Les guardamos el borrador?");
}

async function saveDraft(page: Page, email: string) {
  await page.getByLabel("Email", { exact: true }).fill(email);
  await page.getByLabel(/Acepto que guarden este email/).check();
  await page.getByRole("button", { name: "Guardar borrador" }).click();
  await expect(h1(page)).toHaveText("Borrador guardado");
}

/** Ninguna petición a terceros (fuentes y recursos auto-alojados). */
function trackForeignRequests(page: Page, origin: string): string[] {
  const foreign: string[] = [];
  page.on("request", (r) => {
    const url = r.url();
    if (!url.startsWith(origin) && !url.startsWith("data:") && !url.startsWith("blob:")) foreign.push(url);
  });
  return foreign;
}

test.describe("Fases 2 y 3 · wizard de creación", () => {
  test.beforeEach(async ({ page }) => {
    // Cada prueba empieza sin borrador local
    await page.goto("/");
    await page.evaluate(() => localStorage.clear());
  });

  test("AT-02: nombres obligatorios y limitados a 40 caracteres", async ({ page }) => {
    await page.goto("/crear");
    await page.getByLabel("Nombre 1").fill("Lucía");
    const next = page.getByRole("button", { name: "Continuar" });
    // Deshabilitado de verdad (sin clics forzados) y con el motivo asociado al botón
    await expect(next).toBeDisabled();
    await expect(next).toHaveAccessibleDescription("Escriban los dos nombres para continuar.");
    // Al salir del campo vacío aparece su error
    await page.getByLabel("Nombre 2").focus();
    await page.getByLabel("Nombre 2").blur();
    await expect(page.locator("#name1-error")).toHaveText("Este campo es obligatorio.");
    await expect(page.getByLabel("Nombre 2")).toHaveAttribute("aria-invalid", "true");
    // Enter con el paso incompleto no avanza
    await page.getByLabel("Nombre 2").press("Enter");
    await expect(h1(page)).toHaveText("¿Cómo se llaman?");

    await page.getByLabel("Nombre 2").fill("x".repeat(41));
    await expect(page.getByLabel("Nombre 2")).toHaveValue("x".repeat(40));
    await expect(next).toBeEnabled();
    await expect(page.locator("#name1-error")).toHaveCount(0);
  });

  test("AT-03 y AT-01: fecha validada; propuesta y galería con los nombres; sin recursos de terceros", async ({ page, baseURL }) => {
    const errors = trackPageErrors(page);
    const foreign = trackForeignRequests(page, new URL(baseURL as string).origin);
    await page.goto("/crear");
    await fillNames(page, "Lucía", "Tomás");
    await page.getByRole("button", { name: "Continuar" }).click();

    await page.getByLabel("Fecha de la boda").fill("0027-06-26");
    // El error se muestra al momento y no se puede continuar
    await expect(page.locator("#event-date-error")).toContainText("Introduce una fecha válida");
    await expect(page.getByRole("button", { name: "Continuar" })).toBeDisabled();
    await expect(h1(page)).toHaveText("¿Cuándo es el gran día?");

    await page.getByLabel("Fecha de la boda").fill("2027-09-18");
    await page.getByRole("button", { name: "Continuar" }).click();
    await expect(h1(page)).toHaveText("¿Cómo imaginan su boda?");

    // F-013/F-014: el estilo preferido ordena las propuestas
    await page.getByRole("button", { name: "Románticas", exact: true }).click();
    await expect(page.getByRole("button", { name: "Románticas", exact: true })).toHaveAttribute("aria-pressed", "true");
    await page.getByRole("button", { name: "Continuar" }).click();
    await expect(h1(page)).toHaveText("Diseñada para ustedes");
    const frame = page.getByRole("region", { name: "Vista previa de la propuesta" });
    await expect(frame).toContainText("Lucía & Tomás");
    await expect(frame).toContainText("18 de septiembre de 2027");
    await expect(page.getByTestId("reveal-name")).toContainText("Aurora");
    const first = await page.getByTestId("reveal-name").textContent();
    await page.getByRole("button", { name: "Quiero ver otro" }).click();
    await expect(page.getByTestId("reveal-name")).not.toHaveText(first ?? "");
    await expect(page.getByText(/Propuesta 2 de 8/)).toBeVisible();

    // Galería: 8 tarjetas, todas ya personalizadas
    await page.getByRole("button", { name: "Ver los 8 diseños" }).click();
    await expect(h1(page)).toHaveText("Elijan su diseño");
    const cards = page.locator('[data-testid^="card-"]');
    await expect(cards).toHaveCount(8);
    for (const card of await cards.all()) {
      await expect(card).toContainText("Lucía & Tomás");
      await expect(card).toContainText("18 de septiembre de 2027");
    }

    const stored = await page.evaluate(() => localStorage.getItem("inv:draft") ?? "");
    expect(stored).toContain("Lucía");
    expect(stored).toContain("2027-09-18");
    expect(stored).toContain('"v":2');
    expect(stored.toLowerCase()).not.toContain("editkey");
    expect(errors).toEqual([]);
    expect(foreign).toEqual([]);
  });

  test("AT-04 (F-021, F-022): filtros por estilo y color; sin resultados ⇒ quitar filtros", async ({ page }) => {
    await toGallery(page);
    const cards = page.locator('[data-testid^="card-"]');
    await page.getByRole("button", { name: "Playa", exact: true }).click();
    await expect(cards).toHaveCount(2);
    for (const c of await cards.all()) await expect(c).toHaveAttribute("data-testid", /card-dev-litoral-/);

    await page.getByRole("button", { name: "Todos", exact: true }).click();
    await page.getByRole("button", { name: "Naranja", exact: true }).click();
    await expect(page.getByRole("button", { name: "Naranja", exact: true })).toHaveAttribute("aria-pressed", "true");
    await expect(cards).toHaveCount(2);
    await expect(page.getByTestId("card-dev-litoral-arena")).toBeVisible();
    await expect(page.getByTestId("card-dev-salvia-terracota")).toBeVisible();

    await page.getByRole("button", { name: "Elegantes", exact: true }).click();
    await expect(cards).toHaveCount(0);
    await expect(page.getByText("No hay diseños con estos filtros.")).toBeVisible();
    await page.getByRole("button", { name: "Quitar filtros" }).click();
    await expect(cards).toHaveCount(8);
  });

  test("F-028: cambiar nombres y fecha desde la galería actualiza las tarjetas; Enter no avanza", async ({ page }) => {
    await toGallery(page);
    await page.getByRole("button", { name: /Cambiar/ }).click();
    const group = page.getByRole("group", { name: "Sus nombres y fecha" });
    await group.getByLabel("Nombre 1").fill("Lucía María");
    // Enter con datos válidos cierra el editor y NO envía el paso
    await group.getByLabel("Nombre 1").press("Enter");
    await expect(h1(page)).toHaveText("Elijan su diseño");
    await expect(group).toBeHidden();
    await expect(page.getByTestId("names-chip")).toHaveText("Lucía María & Tomás");
    for (const c of await page.locator('[data-testid^="card-"]').all()) await expect(c).toContainText("Lucía María & Tomás");

    // Nombre vacío: Enter tampoco avanza; no se puede cerrar ni continuar
    await page.getByRole("button", { name: /Cambiar/ }).click();
    await group.getByLabel("Nombre 2").fill("");
    await group.getByLabel("Nombre 2").press("Enter");
    await expect(h1(page)).toHaveText("Elijan su diseño");
    await page.getByRole("button", { name: "Listo" }).click();
    await expect(group.getByText("Este campo es obligatorio.")).toBeVisible();
    await expect(page.getByRole("button", { name: "Continuar" })).toBeDisabled();
    await group.getByLabel("Nombre 2").fill("Tomás");
    await page.getByRole("button", { name: "Listo" }).click();
    await expect(page.getByTestId("names-chip")).toHaveText("Lucía María & Tomás");
    await expect(page.getByRole("button", { name: "Continuar" })).toBeEnabled();
  });

  test("vista completa: paletas, teclado, Escape devuelve el foco y elegir lleva a guardar", async ({ page }) => {
    await toGallery(page);
    const card = page.getByTestId("card-dev-noche-azul");
    await card.focus();
    await page.keyboard.press("Enter");
    const dialog = page.getByRole("dialog");
    await expect(dialog).toBeVisible();
    await expect(dialog.getByRole("heading", { name: "Noche (provisional)" })).toBeVisible();
    await expect(dialog.getByRole("region", { name: "Vista previa del diseño completo" })).toContainText("Celebración");
    await dialog.getByRole("radio", { name: "Negro y oro" }).click();
    await expect(dialog.getByRole("radio", { name: "Negro y oro" })).toHaveAttribute("aria-checked", "true");
    await page.keyboard.press("Escape");
    await expect(dialog).toBeHidden();
    await expect(card).toBeFocused();

    await card.click();
    await dialog.getByRole("radio", { name: "Negro y oro" }).click();
    await page.getByRole("button", { name: "Elegir este diseño" }).click();
    await expect(h1(page)).toHaveText("¿Les guardamos el borrador?");
    await page.getByRole("button", { name: "Atrás" }).click();
    await expect(h1(page)).toHaveText("Elijan su diseño");
    await expect(page.getByTestId("card-dev-noche-negro")).toHaveAttribute("data-selected", "true");
  });

  test("'Todavía no tenemos fecha' llega a la propuesta como 'Fecha por confirmar'", async ({ page }) => {
    await page.goto("/crear");
    await fillNames(page, "Ana", "Juan");
    await page.getByRole("button", { name: "Continuar" }).click();
    await page.getByLabel("Todavía no tenemos fecha").check();
    await page.getByRole("button", { name: "Continuar" }).click();
    await page.getByRole("button", { name: "Continuar" }).click();
    await expect(page.getByRole("region", { name: "Vista previa de la propuesta" })).toContainText("Fecha por confirmar");
  });

  test("AT-11: reanudar conserva el diseño elegido; empezar de nuevo conserva solo los nombres", async ({ page }) => {
    await toGallery(page);
    await chooseInGallery(page, "dev-noche", "negro");

    await page.reload();
    await expect(page.getByRole("dialog")).toContainText("Encontramos la invitación de Lucía & Tomás");
    await page.getByRole("button", { name: "Seguir donde la dejamos" }).click();
    await expect(h1(page)).toHaveText("¿Les guardamos el borrador?");
    await page.getByRole("button", { name: "Atrás" }).click();
    await expect(page.getByTestId("card-dev-noche-negro")).toHaveAttribute("data-selected", "true");

    await page.reload();
    await page.getByRole("button", { name: "Empezar de nuevo" }).click();
    await expect(h1(page)).toHaveText("¿Cómo se llaman?");
    await expect(page.getByLabel("Nombre 1")).toHaveValue("Lucía");
    await expect(page.getByLabel("Nombre 2")).toHaveValue("Tomás");
    const stored = await page.evaluate(() => localStorage.getItem("inv:draft") ?? "");
    expect(stored).not.toContain("dev-noche");
  });

  test("un borrador v1 (Fase 2) se migra a v2 sin perder nombres, fecha ni diseño", async ({ page }) => {
    await page.goto("/");
    await page.evaluate(() => {
      const v1 = {
        v: 1,
        savedAt: Date.now(),
        state: {
          step: "style",
          names: ["Alma", "Ricardo"],
          date: "2027-09-18",
          noDate: false,
          timezone: "Europe/Madrid",
          category: "de-noche",
          templateId: "dev-noche",
          paletteId: "negro",
          baseDoc: null,
          server: null,
          clientRef: "00000000-0000-4000-8000-0000000000a1",
        },
      };
      localStorage.setItem("inv:draft", JSON.stringify(v1));
    });
    await page.goto("/crear");
    await expect(page.getByRole("dialog")).toContainText("Alma & Ricardo");
    await page.getByRole("button", { name: "Seguir donde la dejamos" }).click();
    await expect(h1(page)).toHaveText("¿Cómo imaginan su boda?");
    await expect(page.getByRole("button", { name: "De noche", exact: true })).toHaveAttribute("aria-pressed", "true");
    await page.getByRole("button", { name: "Continuar" }).click();
    await page.getByRole("button", { name: /^Ver los \d+ diseños$/ }).click();
    await expect(page.getByTestId("card-dev-noche-negro")).toHaveAttribute("data-selected", "true");
    await expect(page.getByTestId("card-dev-noche-negro")).toContainText("Alma & Ricardo");
    expect(await page.evaluate(() => localStorage.getItem("inv:draft") ?? "")).toContain('"v":2');
  });

  test("borrador local corrupto se descarta sin romper la app", async ({ page }) => {
    await page.goto("/");
    await page.evaluate(() => localStorage.setItem("inv:draft", '{"v":1,"state":{"editKey":"x"}}'));
    await page.goto("/crear");
    await expect(h1(page)).toHaveText("¿Cómo se llaman?");
    expect(await page.evaluate(() => localStorage.getItem("inv:draft"))).not.toContain("editKey");
  });

  test("servidor: guardar → enlace de edición → AT-05 cambiar diseño conserva el contenido → 409 → verificar → panel", async ({ page, browser }, testInfo) => {
    const errors = trackPageErrors(page);
    const email = uniqueEmail(testInfo.project.name);
    await toGallery(page);
    await chooseInGallery(page, "dev-salvia", "terracota");

    // Validaciones del formulario
    await page.getByRole("button", { name: "Guardar borrador" }).click();
    await expect(page.locator("#save-email-error")).toHaveText("Introduce un email válido.");
    await expect(page.locator("#privacy-error")).toHaveText("Este campo es obligatorio.");

    // Consentimiento: finalidad concreta, sin casilla de marketing ni política provisional
    await expect(page.getByRole("checkbox")).toHaveCount(1);
    await expect(page.getByText(/política de privacidad provisional/i)).toHaveCount(0);
    await expect(page.getByRole("link", { name: "Política de privacidad" })).toHaveCount(0);
    await expect(page.getByTestId("legal-pending")).toContainText("todavía no está publicada");

    const since = Date.now();
    await saveDraft(page, email);
    await expect(page.getByText(`Les enviamos a ${email} un enlace para confirmar`)).toBeVisible();
    const { edit: pathAndHash, verify: verifyPath } = await draftLinks(email, since);
    const slug = new URLSearchParams(pathAndHash.split("?")[1]?.split("#")[0]).get("i") as string;
    const editKey = pathAndHash.split("#k=")[1] as string;
    const auth = { Authorization: `EditKey ${editKey}` };

    // INC-9: el borrador local se recupera antes de verificar el email
    await page.reload();
    await expect(page.getByRole("dialog")).toContainText("Lucía & Tomás");
    await page.getByRole("button", { name: "Seguir donde la dejamos" }).click();
    await expect(page.getByText(/abran de nuevo el enlace privado de edición/)).toBeVisible();

    // INC-9: sin verificar, el email no tiene panel (no recibe enlace mágico)
    const sinceNoPanel = Date.now();
    await page.goto("/acceso");
    await page.getByLabel(/email/i).fill(email);
    await page.getByRole("button", { name: /enlace/i }).click();
    await expect(page).toHaveURL(/revisa-tu-correo/);
    await page.waitForTimeout(1000);
    expect((await mailsTo(email, sinceNoPanel)).filter((m) => m.template === "magic_link")).toEqual([]);

    // Contenido que no se edita en el wizard (como haría el editor de la Fase 4): saludo propio
    const current = await (await page.request.get(`/api/v1/invitations/${slug}`, { headers: auth })).json();
    const withGreeting = { ...current.doc, greeting: { ...current.doc.greeting, text: "Los esperamos con alegría" } };
    const put = await page.request.put(`/api/v1/invitations/${slug}`, {
      headers: auth,
      data: { templateId: current.templateId, paletteId: current.paletteId, doc: withGreeting, version: current.version },
    });
    expect(put.status()).toBe(200);

    // Otro dispositivo abre el enlace: retoma en la galería con su diseño
    const other = await newClientContext(browser);
    const p2 = await other.newPage();
    await p2.goto(pathAndHash);
    await expect(h1(p2)).toHaveText("Elijan su diseño");
    await expect(p2.getByTestId("card-dev-salvia-terracota")).toHaveAttribute("data-selected", "true");
    await expect.poll(() => new URL(p2.url()).hash).toBe(""); // la clave sale de la barra de direcciones

    // Segundo "dispositivo" con el mismo enlace, para provocar un conflicto
    const p3 = await other.newPage();
    await p3.goto(pathAndHash);
    await expect(p3.getByTestId("card-dev-salvia-terracota")).toHaveAttribute("data-selected", "true");

    // AT-05: la vista completa de otro diseño muestra el mismo contenido; elegirlo y guardarlo
    await p2.getByTestId("card-dev-noche-azul").click();
    await expect(p2.getByRole("dialog")).toContainText("Los esperamos con alegría");
    await p2.getByRole("button", { name: "Elegir este diseño" }).click();
    await p2.getByRole("button", { name: "Guardar cambios" }).click();
    await expect(p2.getByText("Cambios guardados.")).toBeVisible();
    const after = await (await page.request.get(`/api/v1/invitations/${slug}`, { headers: auth })).json();
    expect([after.templateId, after.paletteId]).toEqual(["dev-noche", "azul"]);
    expect(after.doc.greeting.text).toBe("Los esperamos con alegría");
    expect(after.doc.couple.names).toEqual(["Lucía", "Tomás"]);

    await p3.getByRole("button", { name: "Continuar" }).click();
    await p3.getByRole("button", { name: "Guardar cambios" }).click();
    await expect(p3.getByText(/se modificó en otro lugar/)).toBeVisible();
    await other.close();

    // INC-9: abrir el enlace no verifica (escáneres); confirmar sí. Un solo uso.
    await page.goto(verifyPath);
    await expect(h1(page)).toHaveText("Confirmar su email");
    // El token sale de la barra de direcciones tras hidratar (se espera, no se presupone)
    await expect.poll(() => new URL(page.url()).hash).toBe("");
    await page.getByRole("button", { name: "Confirmar mi email" }).click();
    await expect(h1(page)).toHaveText("Email confirmado");
    await page.goto("/");
    await page.goto(verifyPath);
    await page.getByRole("button", { name: "Confirmar mi email" }).click();
    await expect(h1(page)).toHaveText("Enlace no válido");

    // Verificado: la pareja entra a su panel con enlace mágico y ve su borrador
    const since2 = Date.now();
    await page.goto("/acceso");
    await page.getByLabel(/email/i).fill(email);
    await page.getByRole("button", { name: /enlace/i }).click();
    await page.goto(await magicLinkFor(email, since2));
    await expect(page).toHaveURL(/\/panel$/);
    await expect(page.getByRole("link", { name: /Lucía & Tomás/ })).toContainText("Borrador");
    expect(errors).toEqual([]);
  });

  test("INC-9: un tercero que usa el email de otra pareja no inserta nada en su panel", async ({ page, browser }) => {
    const since = Date.now();
    await page.goto("/crear");
    await fillNames(page, "Intruso", "Ajeno");
    await page.getByRole("button", { name: "Continuar" }).click();
    await page.getByLabel("Todavía no tenemos fecha").check();
    await page.getByRole("button", { name: "Continuar" }).click();
    await page.getByRole("button", { name: "Continuar" }).click();
    await page.getByRole("button", { name: "Me gusta este diseño" }).click();
    await saveDraft(page, COUPLE_C.email);
    await expect(page.getByText(`Les enviamos a ${COUPLE_C.email} un enlace para confirmar`)).toBeVisible();

    const mail = (await mailsTo(COUPLE_C.email, since)).find((m) => m.template === "draft_saved");
    expect(mail?.text).toContain("ignoren este correo");

    const victim = await newClientContext(browser);
    const vp = await victim.newPage();
    await signInAs(vp, COUPLE_C.email);
    await expect(vp).toHaveURL(/\/panel$/);
    await expect(vp.getByRole("link", { name: new RegExp(COUPLE_C.names) })).toBeVisible();
    await expect(vp.getByText("Intruso & Ajeno")).toHaveCount(0);
    await victim.close();
  });

  test("en inglés: propuesta, guardar, confirmar email y panel", async ({ page }, testInfo) => {
    const email = uniqueEmail(`en-${testInfo.project.name}`);
    await page.goto("/en/crear");
    await page.getByLabel("Name 1").fill("Lucy");
    await page.getByLabel("Name 2").fill("Tom");
    await page.getByRole("button", { name: "Continue" }).click();
    await page.getByLabel("We don't have a date yet").check();
    await page.getByRole("button", { name: "Continue" }).click();
    await page.getByRole("button", { name: "Continue" }).click();
    await expect(h1(page)).toHaveText("Designed for you");
    await expect(page.getByRole("region", { name: "Suggestion preview" })).toContainText("Date to be confirmed");
    await page.getByRole("button", { name: "I like this design" }).click();
    const since = Date.now();
    await page.getByLabel("Email", { exact: true }).fill(email);
    await page.getByLabel(/I agree to this email being stored/).check();
    await page.getByRole("button", { name: "Save draft" }).click();
    await expect(h1(page)).toHaveText("Draft saved");

    const mail = (await mailsTo(email, since)).find((m) => m.template === "draft_saved");
    expect(mail?.subject).toBe("Confirm your email to save your draft");
    const { verify } = await draftLinks(email, since);
    expect(verify).toMatch(/^\/en\/verificar#t=/);
    await page.goto(verify);
    await expect(h1(page)).toHaveText("Confirm your email");
    await page.getByRole("button", { name: "Confirm my email" }).click();
    await expect(h1(page)).toHaveText("Email confirmed");

    await signInAs(page, email, "/en/acceso");
    await expect(page).toHaveURL(/\/en\/panel$/);
    await expect(page.getByRole("link", { name: /Lucy & Tom/ })).toContainText("Draft");
  });

  test("INC-9: enlace de verificación incompleto o falso", async ({ page }) => {
    await page.goto("/verificar");
    await expect(page.getByText("Abran el enlace completo que recibieron por correo.")).toBeVisible();
    await page.goto(`/verificar#t=${"A".repeat(43)}`);
    await page.getByRole("button", { name: "Confirmar mi email" }).click();
    await expect(h1(page)).toHaveText("Enlace no válido");
  });

  test("A-7: foco inicial en el primer campo; al cambiar de paso, en el título; navegación con teclado", async ({ page }) => {
    await page.goto("/crear");
    await expect(page.getByLabel("Nombre 1")).toBeFocused();
    await page.keyboard.type("Lucía");
    await page.keyboard.press("Tab");
    await expect(page.getByLabel("Nombre 2")).toBeFocused();
    await page.keyboard.type("Tomás");
    await page.keyboard.press("Enter");
    await expect(h1(page)).toHaveText("¿Cuándo es el gran día?");
    await expect(h1(page)).toBeFocused();
    await page.keyboard.press("Tab");
    await expect(page.getByLabel("Fecha de la boda")).toBeFocused();
    await page.getByLabel("Todavía no tenemos fecha").focus();
    await page.keyboard.press("Space");
    await expect(page.getByLabel("Todavía no tenemos fecha")).toBeChecked();
    await page.getByRole("button", { name: "Continuar" }).focus();
    await page.keyboard.press("Enter");
    await expect(h1(page)).toHaveText("¿Cómo imaginan su boda?");
    await expect(h1(page)).toBeFocused();
    // Estilo → propuesta con teclado; el foco pasa al título y luego al marco y a las acciones
    await page.getByRole("button", { name: "Continuar" }).focus();
    await page.keyboard.press("Enter");
    await expect(h1(page)).toHaveText("Diseñada para ustedes");
    await expect(h1(page)).toBeFocused();
    await page.keyboard.press("Tab");
    await expect(page.getByRole("region", { name: "Vista previa de la propuesta" })).toBeFocused();
    await page.keyboard.press("Tab");
    await expect(page.getByRole("button", { name: "Me gusta este diseño" })).toBeFocused();
    // Volver atrás con teclado
    await page.getByRole("button", { name: "Atrás" }).focus();
    await page.keyboard.press("Enter");
    await expect(h1(page)).toHaveText("¿Cómo imaginan su boda?");
    await expect(h1(page)).toBeFocused();
  });

  test("enlace de edición inválido muestra error claro", async ({ page }) => {
    await page.goto(`/crear?i=no-existe#k=${"A".repeat(22)}`);
    await expect(page.getByText("No encontramos ese borrador o el enlace no es válido.")).toBeVisible();
  });

  test("API: contrato de errores en POST y PUT", async ({ request }) => {
    const bad = await request.post("/api/v1/invitations", { data: { foo: 1 } });
    expect(bad.status()).toBe(400);
    expect((await bad.json()).error.code).toBe("VALIDATION");
    const noKey = await request.put("/api/v1/invitations/x", { data: {} });
    expect(noKey.status()).toBe(401);
    const wrongKey = await request.get("/api/v1/invitations/x", { headers: { Authorization: `EditKey ${"A".repeat(22)}` } });
    expect(wrongKey.status()).toBe(404);
    const templates = await request.get("/api/v1/templates?color=naranja");
    expect(templates.status()).toBe(200);
    expect((await templates.json()).templates.map((t: { id: string }) => t.id)).toEqual(["dev-litoral", "dev-salvia"]);
  });
});
