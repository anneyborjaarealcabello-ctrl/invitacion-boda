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

async function saveDraft(page: Page, email: string) {
  await page.getByRole("button", { name: "Continuar" }).click();
  await page.getByLabel("Email", { exact: true }).fill(email);
  await page.getByLabel(/Acepto que guarden este email/).check();
  await page.getByRole("button", { name: "Guardar borrador" }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Borrador guardado");
}

async function fillNames(page: Page, a: string, b: string) {
  await page.getByLabel("Nombre 1").fill(a);
  await page.getByLabel("Nombre 2").fill(b);
}

async function toStyleStep(page: Page) {
  await page.goto("/crear");
  await fillNames(page, "Lucía", "Tomás");
  await page.getByRole("button", { name: "Continuar" }).click();
  await page.getByLabel("Fecha de la boda").fill("2027-09-18");
  await page.getByRole("button", { name: "Continuar" }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("¿Cómo imaginan su boda?");
}

test.describe("Fase 2 · wizard de creación", () => {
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
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("¿Cómo se llaman?");

    await page.getByLabel("Nombre 2").fill("x".repeat(41));
    await expect(page.getByLabel("Nombre 2")).toHaveValue("x".repeat(40));
    await expect(next).toBeEnabled();
    await expect(page.locator("#name1-error")).toHaveCount(0);
  });

  test("AT-03: rechaza el año 0027 y acepta 18/09/2027; AT-01: nombres en las propuestas y en localStorage", async ({ page }) => {
    const errors = trackPageErrors(page);
    await page.goto("/crear");
    await fillNames(page, "Lucía", "Tomás");
    await page.getByRole("button", { name: "Continuar" }).click();

    await page.getByLabel("Fecha de la boda").fill("0027-06-26");
    // El error se muestra al momento y no se puede continuar
    await expect(page.locator("#event-date-error")).toContainText("Introduce una fecha válida");
    await expect(page.getByRole("button", { name: "Continuar" })).toBeDisabled();
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("¿Cuándo es el gran día?");

    await page.getByLabel("Fecha de la boda").fill("2027-09-18");
    await page.getByRole("button", { name: "Continuar" }).click();
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("¿Cómo imaginan su boda?");

    // 4 composiciones × 2 paletas, todas con los nombres y la fecha
    const cards = page.getByRole("radio");
    await expect(cards).toHaveCount(8);
    for (const card of await cards.all()) {
      await expect(card).toContainText("Lucía & Tomás");
      await expect(card).toContainText("18 de septiembre de 2027");
    }
    await page.getByRole("button", { name: "Playa" }).click();
    await expect(cards.first()).toHaveAttribute("data-testid", /dev-litoral/);

    // Teclado: una sola parada de tabulación y flechas para cambiar de opción
    await expect(page.locator('[role="radio"][tabindex="0"]')).toHaveCount(1);
    const checked = page.locator('[role="radio"][aria-checked="true"]');
    await checked.focus();
    const before = await checked.getAttribute("data-testid");
    await page.keyboard.press("ArrowRight");
    await expect(checked).not.toHaveAttribute("data-testid", before ?? "");
    await expect(checked).toBeFocused();

    const stored = await page.evaluate(() => localStorage.getItem("inv:draft") ?? "");
    expect(stored).toContain("Lucía");
    expect(stored).toContain("2027-09-18");
    expect(stored.toLowerCase()).not.toContain("editkey");
    expect(errors).toEqual([]);
  });

  test("'Todavía no tenemos fecha' permite continuar", async ({ page }) => {
    await page.goto("/crear");
    await fillNames(page, "Ana", "Juan");
    await page.getByRole("button", { name: "Continuar" }).click();
    await page.getByLabel("Todavía no tenemos fecha").check();
    await page.getByRole("button", { name: "Continuar" }).click();
    await expect(page.getByTestId("style-dev-aurora-rosa")).toContainText("Fecha por confirmar");
  });

  test("AT-11: reanudar y empezar de nuevo", async ({ page }) => {
    await toStyleStep(page);
    await page.getByTestId("style-dev-noche-negro").click();

    await page.reload();
    await expect(page.getByRole("dialog")).toContainText("Encontramos la invitación de Lucía & Tomás");
    await page.getByRole("button", { name: "Seguir donde la dejamos" }).click();
    await expect(page.getByTestId("style-dev-noche-negro")).toHaveAttribute("aria-checked", "true");

    await page.reload();
    await page.getByRole("button", { name: "Empezar de nuevo" }).click();
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("¿Cómo se llaman?");
    await expect(page.getByLabel("Nombre 1")).toHaveValue("Lucía");
    await expect(page.getByLabel("Nombre 2")).toHaveValue("Tomás");
    const stored = await page.evaluate(() => localStorage.getItem("inv:draft") ?? "");
    expect(stored).not.toContain("dev-noche");
  });

  test("borrador local corrupto se descarta sin romper la app", async ({ page }) => {
    await page.goto("/");
    await page.evaluate(() => localStorage.setItem("inv:draft", '{"v":1,"state":{"editKey":"x"}}'));
    await page.goto("/crear");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("¿Cómo se llaman?");
    expect(await page.evaluate(() => localStorage.getItem("inv:draft"))).not.toContain("editKey");
  });

  test("guardar en servidor → enlace de edición → guardar cambios → 409 → panel", async ({ page, browser }, testInfo) => {
    const errors = trackPageErrors(page);
    const email = uniqueEmail(testInfo.project.name);
    await toStyleStep(page);
    await page.getByTestId("style-dev-salvia-terracota").click();
    await page.getByRole("button", { name: "Continuar" }).click();
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("¿Les guardamos el borrador?");

    // Validaciones del formulario
    await page.getByRole("button", { name: "Guardar borrador" }).click();
    await expect(page.locator("#save-email-error")).toHaveText("Introduce un email válido.");
    await expect(page.locator("#privacy-error")).toHaveText("Este campo es obligatorio.");

    // Consentimiento: finalidad concreta, sin casilla de marketing y sin presentar ninguna
    // "política" provisional como si fuera definitiva (en desarrollo, aviso explícito)
    await expect(page.getByRole("checkbox")).toHaveCount(1);
    await expect(page.getByText(/política de privacidad provisional/i)).toHaveCount(0);
    await expect(page.getByRole("link", { name: "Política de privacidad" })).toHaveCount(0);
    await expect(page.getByTestId("legal-pending")).toContainText("todavía no está publicada");

    const since = Date.now();
    await page.getByLabel("Email", { exact: true }).fill(email);
    await page.getByLabel(/Acepto que guarden este email/).check();
    await page.getByRole("button", { name: "Guardar borrador" }).click();
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Borrador guardado");
    await expect(page.getByText(`Les enviamos a ${email} un enlace para confirmar`)).toBeVisible();

    // Enlaces recibidos por correo (desarrollo: .dev-mail/): edición y verificación
    const { edit: pathAndHash, verify: verifyPath } = await draftLinks(email, since);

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

    // Abrir el enlace en otro contexto (otro dispositivo) carga el mismo contenido
    const other = await newClientContext(browser);
    const p2 = await other.newPage();
    await p2.goto(pathAndHash);
    await expect(p2.getByRole("heading", { level: 1 })).toHaveText("¿Cómo imaginan su boda?");
    await expect(p2.getByTestId("style-dev-salvia-terracota")).toHaveAttribute("aria-checked", "true");
    await expect(p2.getByTestId("style-dev-salvia-terracota")).toContainText("Lucía & Tomás");
    expect(new URL(p2.url()).hash).toBe(""); // la clave sale de la barra de direcciones

    // Segundo "dispositivo" con el mismo enlace, para provocar un conflicto
    const p3 = await other.newPage();
    await p3.goto(pathAndHash);
    await expect(p3.getByTestId("style-dev-salvia-terracota")).toHaveAttribute("aria-checked", "true");

    await p2.getByTestId("style-dev-noche-azul").click();
    await p2.getByRole("button", { name: "Continuar" }).click();
    await p2.getByRole("button", { name: "Guardar cambios" }).click();
    await expect(p2.getByText("Cambios guardados.")).toBeVisible();

    await p3.getByRole("button", { name: "Continuar" }).click();
    await p3.getByRole("button", { name: "Guardar cambios" }).click();
    await expect(p3.getByText(/se modificó en otro lugar/)).toBeVisible();
    await other.close();

    // INC-9: abrir el enlace no verifica (escáneres); confirmar sí. Un solo uso.
    await page.goto(verifyPath);
    expect(new URL(page.url()).hash).toBe(""); // el token sale de la barra de direcciones
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Confirmar su email");
    await page.getByRole("button", { name: "Confirmar mi email" }).click();
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Email confirmado");
    await page.goto("/");
    await page.goto(verifyPath);
    await page.getByRole("button", { name: "Confirmar mi email" }).click();
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Enlace no válido");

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
    // El "atacante" crea un borrador con el email de una pareja existente
    const since = Date.now();
    await page.goto("/crear");
    await fillNames(page, "Intruso", "Ajeno");
    await page.getByRole("button", { name: "Continuar" }).click();
    await page.getByLabel("Todavía no tenemos fecha").check();
    await page.getByRole("button", { name: "Continuar" }).click();
    await saveDraft(page, COUPLE_C.email);
    // La respuesta pública no revela si el email ya tenía cuenta
    await expect(page.getByText(`Les enviamos a ${COUPLE_C.email} un enlace para confirmar`)).toBeVisible();

    // El correo de verificación llega a la víctima (no al atacante) y avisa de que puede ignorarlo
    const mail = (await mailsTo(COUPLE_C.email, since)).find((m) => m.template === "draft_saved");
    expect(mail?.text).toContain("ignoren este correo");

    // La víctima entra en su panel: el borrador ajeno no aparece
    const victim = await newClientContext(browser);
    const vp = await victim.newPage();
    await signInAs(vp, COUPLE_C.email);
    await expect(vp).toHaveURL(/\/panel$/);
    await expect(vp.getByRole("link", { name: new RegExp(COUPLE_C.names) })).toBeVisible();
    await expect(vp.getByText("Intruso & Ajeno")).toHaveCount(0);
    await victim.close();
  });

  test("INC-9 en inglés: guardar, confirmar email y ver el borrador en el panel", async ({ page }, testInfo) => {
    const email = uniqueEmail(`en-${testInfo.project.name}`);
    await page.goto("/en/crear");
    await page.getByLabel("Name 1").fill("Lucy");
    await page.getByLabel("Name 2").fill("Tom");
    await page.getByRole("button", { name: "Continue" }).click();
    await page.getByLabel("We don't have a date yet").check();
    await page.getByRole("button", { name: "Continue" }).click();
    await page.getByRole("button", { name: "Continue" }).click();
    const since = Date.now();
    await page.getByLabel("Email", { exact: true }).fill(email);
    await page.getByLabel(/I agree to this email being stored/).check();
    await page.getByRole("button", { name: "Save draft" }).click();
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Draft saved");

    const mail = (await mailsTo(email, since)).find((m) => m.template === "draft_saved");
    expect(mail?.subject).toBe("Confirm your email to save your draft");
    const { verify } = await draftLinks(email, since);
    expect(verify).toMatch(/^\/en\/verificar#t=/);
    await page.goto(verify);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Confirm your email");
    await page.getByRole("button", { name: "Confirm my email" }).click();
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Email confirmed");

    await signInAs(page, email, "/en/acceso");
    await expect(page).toHaveURL(/\/en\/panel$/);
    await expect(page.getByRole("link", { name: /Lucy & Tom/ })).toContainText("Draft");
  });

  test("INC-9: enlace de verificación incompleto o falso", async ({ page }) => {
    await page.goto("/verificar");
    await expect(page.getByText("Abran el enlace completo que recibieron por correo.")).toBeVisible();
    await page.goto(`/verificar#t=${"A".repeat(43)}`);
    await page.getByRole("button", { name: "Confirmar mi email" }).click();
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Enlace no válido");
  });

  test("A-7: foco inicial en el primer campo; al cambiar de paso, en el título; navegación con teclado", async ({ page }) => {
    await page.goto("/crear");
    // Al abrir: el foco está en "Nombre 1" (no salta al título)
    await expect(page.getByLabel("Nombre 1")).toBeFocused();
    await page.keyboard.type("Lucía");
    await page.keyboard.press("Tab");
    await expect(page.getByLabel("Nombre 2")).toBeFocused();
    await page.keyboard.type("Tomás");
    // Enter envía el paso: el foco pasa al título del nuevo paso
    await page.keyboard.press("Enter");
    const h1 = page.getByRole("heading", { level: 1 });
    await expect(h1).toHaveText("¿Cuándo es el gran día?");
    await expect(h1).toBeFocused();
    // Desde el título, Tab lleva al primer control del paso
    await page.keyboard.press("Tab");
    await expect(page.getByLabel("Fecha de la boda")).toBeFocused();
    // Marcar "sin fecha" con teclado y continuar con teclado
    await page.getByLabel("Todavía no tenemos fecha").focus();
    await page.keyboard.press("Space");
    await expect(page.getByLabel("Todavía no tenemos fecha")).toBeChecked();
    await page.getByRole("button", { name: "Continuar" }).focus();
    await page.keyboard.press("Enter");
    await expect(h1).toHaveText("¿Cómo imaginan su boda?");
    await expect(h1).toBeFocused();
    // Volver atrás con teclado: el foco vuelve al título del paso anterior
    await page.getByRole("button", { name: "Atrás" }).focus();
    await page.keyboard.press("Enter");
    await expect(h1).toHaveText("¿Cuándo es el gran día?");
    await expect(h1).toBeFocused();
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
  });
});
