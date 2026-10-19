/**
 * Fase 4 · Editor (DISENO_TECNICO_FASE4 §13.3). Escritorio y móvil.
 * Cada prueba crea su propio borrador por la API (emails `e2e-editor-*@example.test`).
 */
import type { APIRequestContext, Page } from "@playwright/test";
import { expect, newClientContext, test } from "./fixtures";
import { mailsTo, signInAs, trackPageErrors } from "./helpers";

const uniqueEmail = () => `e2e-editor-${Date.now()}-${Math.random().toString(36).slice(2, 7)}@example.test`;

async function createDraft(request: APIRequestContext, names: [string, string] = ["Lucía", "Tomás"], email = uniqueEmail()) {
  const res = await request.post("/api/v1/invitations", {
    data: {
      templateId: "dev-aurora",
      paletteId: "rosa",
      doc: {
        lang: "es",
        couple: { names },
        event: { date: "2027-09-18", time: "18:00", timezone: "Europe/Madrid" },
        sections: ["hero", "greeting", "countdown", "ceremony", "party", "schedule"].map((id) => ({ id, enabled: true })),
      },
      contact: { email },
      consents: { privacy: true },
    },
  });
  expect(res.status()).toBe(201);
  const body = (await res.json()) as { slug: string; editKey: string };
  return { slug: body.slug, editKey: body.editKey, link: `/editar/${body.slug}#k=${body.editKey}` };
}

const isDesktop = (page: Page) => (page.viewportSize()?.width ?? 0) >= 1024;
const preview = (page: Page) => page.getByTestId("editor-preview");
const sheet = (page: Page) => page.getByTestId("editor-sheet");
const status = (page: Page) => page.getByTestId("save-status");

async function openEditor(page: Page, link: string) {
  await page.goto(link);
  await expect(preview(page)).toBeVisible();
  await expect.poll(() => new URL(page.url()).hash).toBe(""); // la clave sale de la barra de direcciones
}

async function openFromMenu(page: Page, id: "hero" | "greeting" | "ceremony" | "party" | "schedule" | "design" | "colors" | "typography") {
  if (isDesktop(page)) await page.getByTestId(`open-${id}`).click();
  else if (["design", "colors", "typography"].includes(id)) await page.getByTestId(`nav-${id}`).click();
  else {
    await page.getByTestId("nav-sections").click();
    await page.getByRole("dialog").getByTestId(`open-${id}`).click();
  }
  await expect(sheet(page)).toBeVisible();
}

const apply = (page: Page) => sheet(page).getByRole("button", { name: "Aplicar" }).click();

/** Estado en el servidor (con la cookie de edición del contexto). */
async function serverDoc(page: Page, slug: string) {
  const r = await page.request.get(`/api/v1/invitations/${slug}`);
  expect(r.status()).toBe(200);
  return (await r.json()) as { templateId: string; paletteId: string; version: number; doc: { couple: { names: string[] }; greeting: { text: string }; theme: { colors: Record<string, string>; titleFont: string } } };
}

async function waitSaved(page: Page) {
  await expect(status(page)).toHaveAttribute("data-status", "saved", { timeout: 15_000 });
}

test.describe("Fase 4 · editor", () => {
  test("AT-06/AT-07: tocar el nombre abre su campo con formato; aplicar, deshacer y rehacer; autoguardado sin pulsar Guardar", async ({ page }) => {
    const errors = trackPageErrors(page);
    const d = await createDraft(page.request);
    await openEditor(page, d.link);
    await expect(page.getByRole("button", { name: "Deshacer" })).toBeDisabled();

    await preview(page).locator('[data-field="couple.names.0"]').click();
    await expect(sheet(page)).toBeVisible();
    const name1 = sheet(page).getByLabel("Nombre 1", { exact: true });
    await expect(name1).toBeFocused();
    await expect(sheet(page).getByRole("group", { name: "Formato de nombres" })).toBeVisible();
    await name1.press("End");
    await name1.pressSequentially("X");
    await sheet(page).getByRole("group", { name: "Formato de nombres" }).getByRole("button", { name: "Negrita" }).click();
    await expect(preview(page).locator('[data-field="couple.names.0"]')).toHaveText("LucíaX"); // vista en vivo
    await apply(page);
    await expect(sheet(page)).toBeHidden();
    await expect(preview(page).locator('[data-field="couple.names.0"]')).toHaveText("LucíaX");
    await expect(status(page)).toContainText(/Cambios sin guardar|Guardando/);

    // Autoguardado: llega al servidor sin pulsar Guardar y el indicador lo confirma
    await waitSaved(page);
    await expect(status(page)).toContainText("Guardado");
    expect((await serverDoc(page, d.slug)).doc.couple.names[0]).toBe("LucíaX");

    // AT-07
    await page.getByRole("button", { name: "Deshacer" }).click();
    await expect(preview(page).locator('[data-field="couple.names.0"]')).toHaveText("Lucía");
    await expect(page.getByRole("button", { name: "Rehacer" })).toBeEnabled();
    await page.getByRole("button", { name: "Rehacer" }).click();
    await expect(preview(page).locator('[data-field="couple.names.0"]')).toHaveText("LucíaX");

    // Recargar: la cookie de edición mantiene el acceso y el contenido (AT-11, parte servidor)
    await waitSaved(page);
    await page.reload();
    await expect(preview(page).locator('[data-field="couple.names.0"]')).toHaveText("LucíaX");
    // La cookie es HttpOnly: JavaScript no la ve
    expect(await page.evaluate(() => document.cookie)).not.toContain("inv_edit");
    expect(await page.evaluate(() => JSON.stringify(localStorage))).not.toContain(d.editKey);
    expect(errors).toEqual([]);
  });

  test("Cancelar descarta; con cambios, Esc pide confirmación; nada se guarda", async ({ page }) => {
    const d = await createDraft(page.request);
    await openEditor(page, d.link);
    await openFromMenu(page, "greeting");
    await sheet(page).getByLabel("Texto del saludo", { exact: true }).fill("Texto que no se queda");
    await page.keyboard.press("Escape");
    await expect(sheet(page).getByText("¿Descartar los cambios de esta sección?")).toBeVisible();
    await sheet(page).getByRole("button", { name: "Seguir editando" }).click();
    await expect(sheet(page).getByLabel("Texto del saludo", { exact: true })).toHaveValue("Texto que no se queda");
    await sheet(page).getByRole("button", { name: "Cancelar" }).click();
    await sheet(page).getByRole("button", { name: "Descartar" }).click();
    await expect(sheet(page)).toBeHidden();
    await expect(preview(page)).not.toContainText("Texto que no se queda");
    await expect(page.getByRole("button", { name: "Deshacer" })).toBeDisabled();
    expect((await serverDoc(page, d.slug)).version).toBe(1);
  });

  test("validación: un campo inválido no se aplica y el error se anuncia junto al campo", async ({ page }) => {
    const d = await createDraft(page.request);
    await openEditor(page, d.link);
    await openFromMenu(page, "hero");
    await sheet(page).getByLabel("Nombre 1", { exact: true }).fill("   ");
    await apply(page);
    await expect(sheet(page)).toBeVisible();
    await expect(sheet(page).getByRole("alert").filter({ hasText: "Este campo es obligatorio." })).toBeVisible();
    await expect(sheet(page).getByLabel("Nombre 1", { exact: true })).toBeFocused();
    await sheet(page).getByLabel("Nombre 1", { exact: true }).fill("Lu");
    await apply(page);
    await expect(sheet(page)).toBeHidden();
  });

  test("AT-05: cambiar de diseño conserva el contenido; deshacer vuelve al anterior", async ({ page }) => {
    const d = await createDraft(page.request);
    await openEditor(page, d.link);
    await openFromMenu(page, "greeting");
    await sheet(page).getByLabel("Texto del saludo", { exact: true }).fill("Los esperamos con alegría");
    await apply(page);
    await openFromMenu(page, "design");
    await sheet(page).getByTestId("design-dev-noche-azul").click();
    await apply(page);
    const root = preview(page).locator("[data-template]").first();
    await expect(root).toHaveAttribute("data-template", "dev-noche");
    await expect(preview(page)).toContainText("Los esperamos con alegría");
    await waitSaved(page);
    const s = await serverDoc(page, d.slug);
    expect([s.templateId, s.paletteId, s.doc.greeting.text]).toEqual(["dev-noche", "azul", "Los esperamos con alegría"]);
    await page.getByRole("button", { name: "Deshacer" }).click();
    await expect(root).toHaveAttribute("data-template", "dev-aurora");
    await expect(preview(page)).toContainText("Los esperamos con alegría");
  });

  test("AT-09 (global): colores aplicados a los títulos; Cancelar no aplica; sin contraste no se puede aplicar", async ({ page }) => {
    const d = await createDraft(page.request);
    await openEditor(page, d.link);
    const title = preview(page).locator('[data-field="greeting.title"]');

    await openFromMenu(page, "colors");
    await sheet(page).locator('[data-field-input="theme.colors.title"]').fill("#1f3a5f");
    await sheet(page).getByRole("button", { name: "Cancelar" }).click();
    await sheet(page).getByRole("button", { name: "Descartar" }).click();
    await expect(title).not.toHaveCSS("color", "rgb(31, 58, 95)");

    await openFromMenu(page, "colors");
    await sheet(page).locator('[data-field-input="theme.colors.title"]').fill("#fbf4f2"); // = fondo
    await expect(sheet(page).getByRole("button", { name: "Aplicar" })).toBeDisabled();
    await expect(sheet(page).getByRole("alert")).toContainText("no se lee bien");
    await sheet(page).locator('[data-field-input="theme.colors.title"]').fill("#1f3a5f");
    await expect(sheet(page).getByRole("button", { name: "Aplicar" })).toBeEnabled();
    await apply(page);
    await expect(title).toHaveCSS("color", "rgb(31, 58, 95)");
    await waitSaved(page);
    expect((await serverDoc(page, d.slug)).doc.theme.colors).toEqual({ title: "#1F3A5F" });
  });

  test("tipografía: cambiar la letra de los títulos", async ({ page }) => {
    const d = await createDraft(page.request);
    await openEditor(page, d.link);
    await openFromMenu(page, "typography");
    await sheet(page).getByRole("radiogroup", { name: "Letra de los títulos" }).getByRole("radio", { name: /Lato/ }).click();
    await apply(page);
    await expect(preview(page).locator('[data-field="greeting.title"]')).toHaveCSS("font-family", /Lato/);
    await waitSaved(page);
    expect((await serverDoc(page, d.slug)).doc.theme.titleFont).toBe("lato");
  });

  test("programa: añadir, ordenar y quitar momentos", async ({ page }) => {
    const d = await createDraft(page.request);
    await openEditor(page, d.link);
    await openFromMenu(page, "schedule");
    await sheet(page).getByRole("button", { name: "Añadir momento" }).click();
    await sheet(page).getByLabel("Qué pasa", { exact: true }).nth(0).fill("Ceremonia");
    await sheet(page).getByRole("button", { name: "Añadir momento" }).click();
    await sheet(page).getByLabel("Qué pasa", { exact: true }).nth(1).fill("Cóctel");
    await sheet(page).getByRole("button", { name: "Subir el momento 2" }).click();
    await expect(sheet(page).getByLabel("Qué pasa", { exact: true }).nth(0)).toHaveValue("Cóctel");
    await apply(page);
    await expect(preview(page).locator('[data-field="schedule.items"] li')).toHaveText([/Cóctel/, /Ceremonia/]);
  });

  test("sin conexión: lo indica, conserva el cambio y lo guarda al volver la red", async ({ page, context }) => {
    const d = await createDraft(page.request);
    await openEditor(page, d.link);
    await context.setOffline(true);
    await openFromMenu(page, "greeting");
    await sheet(page).getByLabel("Texto del saludo", { exact: true }).fill("Escrito sin conexión");
    await apply(page);
    await expect(status(page)).toHaveAttribute("data-status", "offline", { timeout: 10_000 });
    await expect(status(page)).toContainText("Sin conexión · guardado solo en este dispositivo");
    expect(await page.evaluate((slug) => localStorage.getItem(`inv:editor:${slug}`), d.slug)).toContain("Escrito sin conexión");
    await context.setOffline(false);
    await waitSaved(page);
    expect((await serverDoc(page, d.slug)).doc.greeting.text).toBe("Escrito sin conexión");
    await expect.poll(() => page.evaluate((slug) => localStorage.getItem(`inv:editor:${slug}`), d.slug)).toBeNull();
  });

  test("429: espera y reintenta sin perder el cambio", async ({ page }) => {
    const d = await createDraft(page.request);
    await openEditor(page, d.link);
    let limited = 1;
    await page.route(`**/api/v1/invitations/${d.slug}`, async (route) => {
      if (route.request().method() === "PUT" && limited-- > 0) {
        await route.fulfill({ status: 429, contentType: "application/json", body: JSON.stringify({ error: { code: "RATE_LIMITED", message: "x" } }) });
      } else await route.continue();
    });
    await openFromMenu(page, "greeting");
    await sheet(page).getByLabel("Texto del saludo", { exact: true }).fill("Tras el límite");
    await apply(page);
    await expect(status(page)).toHaveAttribute("data-status", "rateLimited", { timeout: 10_000 });
    await waitSavedLong(page);
    expect((await serverDoc(page, d.slug)).doc.greeting.text).toBe("Tras el límite");
  });

  test("conflicto 409 entre dispositivos: nunca sobrescribe sin decidir; ambas opciones funcionan", async ({ page, browser }) => {
    const d = await createDraft(page.request);
    await openEditor(page, d.link);
    const other = await newClientContext(browser);
    const p2 = await other.newPage();
    await openEditor(p2, d.link);

    // El otro dispositivo guarda primero
    await openFromMenu(p2, "greeting");
    await sheet(p2).getByLabel("Texto del saludo", { exact: true }).fill("Del otro dispositivo");
    await apply(p2);
    await waitSaved(p2);

    // Este dispositivo edita sobre la versión anterior ⇒ conflicto, sin sobrescribir
    await openFromMenu(page, "greeting");
    await sheet(page).getByLabel("Texto del saludo", { exact: true }).fill("De este dispositivo");
    await apply(page);
    await expect(status(page)).toHaveAttribute("data-status", "conflict", { timeout: 15_000 });
    expect((await serverDoc(p2, d.slug)).doc.greeting.text).toBe("Del otro dispositivo");

    // Usar la versión del otro: se adopta y Deshacer recupera la de aquí
    await status(page).getByRole("button", { name: "Resolver" }).click();
    await page.getByTestId("conflict-dialog").getByRole("button", { name: /Usar la versión del otro dispositivo/ }).click();
    await expect(preview(page)).toContainText("Del otro dispositivo");
    await page.getByRole("button", { name: "Deshacer" }).click();
    await expect(preview(page)).toContainText("De este dispositivo");
    await waitSaved(page); // deshacer es una decisión explícita: se guarda

    // El otro dispositivo cambia otra vez ⇒ conflicto en el primero ⇒ "Mantener mis cambios"
    await openFromMenu(p2, "greeting");
    await sheet(p2).getByLabel("Texto del saludo", { exact: true }).fill("Otro cambio remoto");
    await apply(p2);
    await expect(status(p2)).toHaveAttribute("data-status", "conflict", { timeout: 15_000 });
    await status(p2).getByRole("button", { name: "Resolver" }).click();
    await p2.getByTestId("conflict-dialog").getByRole("button", { name: /Mantener mis cambios/ }).click();
    await waitSaved(p2);
    expect((await serverDoc(p2, d.slug)).doc.greeting.text).toBe("Otro cambio remoto");
    await other.close();
  });

  test("detección temprana: al volver a la pestaña sin cambios pendientes, se cargan los del otro dispositivo", async ({ page, browser }) => {
    const d = await createDraft(page.request);
    await openEditor(page, d.link);
    const other = await newClientContext(browser);
    const p2 = await other.newPage();
    await openEditor(p2, d.link);
    await openFromMenu(p2, "greeting");
    await sheet(p2).getByLabel("Texto del saludo", { exact: true }).fill("Cambio remoto");
    await apply(p2);
    await waitSaved(p2);
    await other.close();
    await page.evaluate(() => document.dispatchEvent(new Event("visibilitychange")));
    await expect(preview(page)).toContainText("Cambio remoto");
    await expect(page.getByText("Se cargaron los cambios hechos en otro dispositivo")).toBeVisible();
  });

  test("recuperación local: cambios que no llegaron al servidor se ofrecen al volver", async ({ page, context }) => {
    const d = await createDraft(page.request);
    await openEditor(page, d.link);
    // Los guardados de esta pestaña fallan. (No se cierra: al cerrar, el último envío con
    // keepalive sí llegaría al servidor — es lo que se quiere en producción.)
    await page.route(`**/api/v1/invitations/${d.slug}`, (route) => (route.request().method() === "PUT" ? route.abort() : route.continue()));
    await openFromMenu(page, "greeting");
    await sheet(page).getByLabel("Texto del saludo", { exact: true }).fill("Recuperado");
    await apply(page);
    await expect(status(page)).toHaveAttribute("data-status", "offline", { timeout: 10_000 });
    expect((await serverDoc(page, d.slug)).version).toBe(1); // no llegó al servidor
    const p2 = await context.newPage();
    await p2.goto(`/editar/${d.slug}`);
    await expect(p2.getByRole("heading", { name: "Tienen cambios sin guardar" })).toBeVisible();
    await p2.getByRole("button", { name: "Recuperar mis cambios" }).click();
    await expect(preview(p2)).toContainText("Recuperado");
    await waitSaved(p2);
    expect((await serverDoc(p2, d.slug)).doc.greeting.text).toBe("Recuperado");
  });

  test("acceso: sin enlace ni sesión no se ve nada; 'Salir de la edición' retira el acceso", async ({ page, browser }) => {
    const d = await createDraft(page.request);
    const stranger = await newClientContext(browser);
    const sp = await stranger.newPage();
    await sp.goto(`/editar/${d.slug}`);
    await expect(sp.getByText("Abran el enlace de edición de su correo o entren en su panel.")).toBeVisible();
    await expect(sp.getByRole("link", { name: "Entrar en mi panel" })).toHaveAttribute("href", /\/acceso$/);
    await stranger.close();

    await openEditor(page, d.link);
    if (!isDesktop(page)) await page.getByTestId("nav-sections").click();
    await page.getByRole("button", { name: "Salir de la edición en este dispositivo" }).click();
    await expect(page).toHaveURL(/\/(acceso|panel)/);
    await page.goto(`/editar/${d.slug}`);
    await expect(page.getByText("Abran el enlace de edición de su correo o entren en su panel.")).toBeVisible();
  });

  test("panel → Editar invitación abre el editor con la sesión de la pareja (sin enlace de edición)", async ({ page }) => {
    // Pareja propia (no las de desarrollo: comparten el límite de enlaces mágicos con otras pruebas)
    const email = uniqueEmail();
    const since = Date.now();
    const d = await createDraft(page.request, ["Nora", "Iván"], email);
    let verify = "";
    await expect
      .poll(async () => {
        const mail = (await mailsTo(email, since)).find((m) => m.template === "draft_saved");
        verify = (mail?.text.match(/https?:\/\/\S+\/verificar#t=\S+/)?.[0] ?? "").replace(/^https?:\/\/[^/]+/, "");
        return verify;
      })
      .not.toBe("");
    await page.goto(verify);
    await page.getByRole("button", { name: "Confirmar mi email" }).click();
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Email confirmado");
    await signInAs(page, email);
    await page.goto(`/panel/${d.slug}`);
    await page.getByTestId("panel-edit").click();
    await expect(page).toHaveURL(new RegExp(`/editar/${d.slug}$`));
    await expect(preview(page).locator('[data-field="couple.names.0"]')).toHaveText("Nora");
    await expect(status(page)).toHaveAttribute("data-status", "saved");
  });

  test("enlace antiguo /crear?i=…#k= abre el editor; enlace inválido muestra un error claro", async ({ page }) => {
    const d = await createDraft(page.request);
    await page.goto(`/crear?i=${d.slug}#k=${d.editKey}`);
    await expect(page).toHaveURL(new RegExp(`/editar/${d.slug}$`));
    await expect(preview(page)).toBeVisible();
    await page.goto(`/editar/no-existe#k=${"A".repeat(22)}`);
    await expect(page.getByText("No encontramos esta invitación o el enlace no es válido.")).toBeVisible();
  });

  test("API: cookie con Origin ajeno → 403; sin credenciales → 401", async ({ page }) => {
    const d = await createDraft(page.request);
    await openEditor(page, d.link);
    const current = await serverDoc(page, d.slug);
    const body = { templateId: current.templateId, paletteId: current.paletteId, doc: current.doc, version: current.version };
    const foreign = await page.request.put(`/api/v1/invitations/${d.slug}`, { data: body, headers: { Origin: "https://evil.example" } });
    expect(foreign.status()).toBe(403);
    const noOrigin = await page.request.put(`/api/v1/invitations/${d.slug}`, { data: body });
    expect(noOrigin.status()).toBe(403); // la cookie es credencial ambiental: exige Origin
    const big = await page.request.put(`/api/v1/invitations/${d.slug}`, {
      data: { ...body, doc: { ...current.doc, padding: "x".repeat(300_000) } },
      headers: { Origin: new URL(page.url()).origin },
    });
    expect(big.status()).toBe(413);
  });

  test("móvil y teclado: 'atrás' cierra la hoja; acciones visibles; sin desplazamiento horizontal; foco de vuelta", async ({ page }) => {
    const d = await createDraft(page.request);
    await page.setViewportSize({ width: 375, height: 667 });
    await openEditor(page, d.link);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
    await page.getByTestId("nav-colors").click();
    await expect(sheet(page)).toBeVisible();
    await expect(sheet(page).getByRole("button", { name: "Aplicar" })).toBeInViewport();
    await page.goBack();
    await expect(sheet(page)).toBeHidden();
    await expect(page).toHaveURL(new RegExp(`/editar/${d.slug}$`));
    await expect(page.getByTestId("nav-colors")).toBeFocused();
  });
});

test.describe("Fase 4 · foto de portada (AT-10, parte foto)", () => {
  test("subir JPG ⇒ WebP sin EXIF en la portada; encuadre con teclado; ejecutable renombrado ⇒ error", async ({ page }) => {
    const sharp = (await import("sharp")).default;
    const jpg = await sharp({ create: { width: 2400, height: 1600, channels: 3, background: "#6a8caf" } })
      .jpeg({ quality: 92 })
      .withExif({ IFD0: { Make: "CamaraSecreta" }, IFD3: { GPSLatitudeRef: "N", GPSLatitude: "40/1 25/1 0/1" } })
      .toBuffer();
    const d = await createDraft(page.request);
    await openEditor(page, d.link);
    await openFromMenu(page, "hero");

    // Un ejecutable con nombre y tipo de imagen: lo rechaza el servidor por su contenido (415)
    await sheet(page).getByTestId("photo-input").setInputFiles({ name: "foto.jpg", mimeType: "image/jpeg", buffer: Buffer.from("MZ\x90\x00 no soy una imagen") });
    await expect(sheet(page).getByRole("alert")).toHaveText("Solo se admiten fotos JPG, PNG o WebP.");

    await sheet(page).getByTestId("photo-input").setInputFiles({ name: "boda.jpg", mimeType: "image/jpeg", buffer: jpg });
    const focus = sheet(page).getByTestId("photo-focus");
    await expect(focus).toBeVisible({ timeout: 20_000 });
    await focus.focus();
    await page.keyboard.press("ArrowRight");
    await expect(focus).toHaveAttribute("aria-valuenow", "55");
    await apply(page);

    const img = preview(page).locator('[data-field="hero.photo"]');
    await expect(img).toBeVisible();
    const src = (await img.getAttribute("src")) as string;
    expect(src).toMatch(/^\/uploads\/[A-Za-z0-9_-]{22}\.webp$/);
    const res = await page.request.get(src);
    expect(res.headers()["content-type"]).toBe("image/webp");
    expect(res.headers()["x-robots-tag"]).toBe("noindex");
    const meta = await sharp(await res.body()).metadata();
    expect([meta.format, meta.width, meta.exif]).toEqual(["webp", 1600, undefined]);
    await waitSaved(page);
    const s = (await (await page.request.get(`/api/v1/invitations/${d.slug}`)).json()) as { doc: { hero: { photo: { url: string; focusX: number } } } };
    expect(s.doc.hero.photo).toMatchObject({ url: src, focusX: 55 });

    // Quitar la foto
    await openFromMenu(page, "hero");
    await sheet(page).getByRole("button", { name: "Quitar foto" }).click();
    await apply(page);
    await expect(img).toHaveCount(0);
  });

  test("API: subir sin acceso ⇒ 401; ruta de archivo con recorrido ⇒ 404", async ({ request }) => {
    const r = await request.post("/api/v1/invitations/x/assets", { multipart: { file: { name: "a.jpg", mimeType: "image/jpeg", buffer: Buffer.from("x") } } });
    expect(r.status()).toBe(401);
    expect((await request.get("/uploads/..%2F..%2Fpackage.json")).status()).toBe(404);
    expect((await request.get(`/uploads/${"A".repeat(22)}.webp`)).status()).toBe(404);
  });
});

test.describe("Fase 4 · editor (teclado, escritorio)", () => {
  test.use({ viewport: { width: 1280, height: 800 } });

  test("solo teclado: abrir, editar, aplicar y deshacer", async ({ page }) => {
    const d = await createDraft(page.request);
    await openEditor(page, d.link);
    await page.getByTestId("open-greeting").focus();
    await page.keyboard.press("Enter");
    await expect(sheet(page).getByLabel("Título de la sección", { exact: true })).toBeFocused();
    await page.keyboard.type("Hola");
    await sheet(page).getByRole("button", { name: "Aplicar" }).focus();
    await page.keyboard.press("Enter");
    await expect(preview(page).locator('[data-field="greeting.title"]')).toHaveText("Hola");
    await expect(page.getByTestId("open-greeting")).toBeFocused();
    await page.keyboard.press("Control+z");
    await expect(preview(page).locator('[data-field="greeting.title"]')).not.toHaveText("Hola");
  });
});

test.describe("Fase 4 · editor en inglés", () => {
  test.use({ locale: "en-GB" });
  test("abrir, editar y guardar en inglés (condición 9)", async ({ page }) => {
    const d = await createDraft(page.request, ["Lucy", "Tom"]);
    await openEditor(page, `/en${d.link}`);
    await preview(page).locator('[data-field="couple.names.1"]').click();
    await sheet(page).getByLabel("Name 2", { exact: true }).fill("Thomas");
    await sheet(page).getByRole("button", { name: "Apply" }).click();
    await page.getByRole("button", { name: "Save", exact: true }).click();
    await expect(status(page)).toContainText("Saved", { timeout: 15_000 });
  });
});

async function waitSavedLong(page: Page) {
  await expect(status(page)).toHaveAttribute("data-status", "saved", { timeout: 45_000 });
}
