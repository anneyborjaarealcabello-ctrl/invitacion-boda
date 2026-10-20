/**
 * Fase 5 · Etapa A (DISENO_TECNICO_FASE5 §2.2, §8). Escritorio y móvil.
 * Panel de secciones, fecha y hora, «Cómo llegar», hojas nuevas, música, galería y compatibilidad.
 * Cada prueba crea su propio borrador por la API (emails `e2e-f5-*@example.test`).
 */
import type { APIRequestContext, Page } from "@playwright/test";
import sharp from "sharp";
import { expect, test } from "./fixtures";
import { trackPageErrors } from "./helpers";

const uniqueEmail = () => `e2e-f5-${Date.now()}-${Math.random().toString(36).slice(2, 7)}@example.test`;

async function createDraft(request: APIRequestContext, extra: Record<string, unknown> = {}) {
  const res = await request.post("/api/v1/invitations", {
    data: {
      templateId: "dev-aurora",
      paletteId: "rosa",
      doc: {
        lang: "es",
        couple: { names: ["Lucía", "Tomás"] },
        event: { date: "2027-09-18", time: "18:00", timezone: "Europe/Madrid" },
        sections: ["hero", "greeting", "countdown", "ceremony", "party", "schedule", "gallery", "gifts", "calendar", "rsvp"].map((id) => ({ id, enabled: true })),
        ceremony: { venue: "Capilla de San Telmo", address: "Calle Mayor 1, Sevilla" },
        ...extra,
      },
      contact: { email: uniqueEmail() },
      consents: { privacy: true },
    },
  });
  expect(res.status()).toBe(201);
  const body = (await res.json()) as { slug: string; editKey: string };
  return { slug: body.slug, link: `/editar/${body.slug}#k=${body.editKey}` };
}

const isDesktop = (page: Page) => (page.viewportSize()?.width ?? 0) >= 1024;
const preview = (page: Page) => page.getByTestId("editor-preview");
const sheet = (page: Page) => page.getByTestId("editor-sheet");
const apply = (page: Page) => sheet(page).getByRole("button", { name: "Aplicar" }).click();

async function openEditor(page: Page, link: string) {
  await page.goto(link);
  await expect(preview(page)).toBeVisible();
}

/** Panel de secciones: en escritorio, en la columna; en móvil, dentro del menú. */
async function panel(page: Page) {
  if (!isDesktop(page) && !(await page.getByRole("dialog").getByTestId("sections-panel").isVisible().catch(() => false))) {
    await page.getByTestId("nav-sections").click();
  }
  return isDesktop(page) ? page.getByTestId("sections-panel") : page.getByRole("dialog").getByTestId("sections-panel");
}

async function closeMenu(page: Page) {
  if (!isDesktop(page)) await page.getByRole("dialog").getByRole("button", { name: "Cerrar" }).click();
}

async function openSheet(page: Page, id: string) {
  await (await panel(page)).getByTestId(`open-${id}`).click();
  await expect(sheet(page)).toBeVisible();
}

async function waitSaved(page: Page) {
  await expect(page.getByTestId("save-status")).toHaveAttribute("data-status", "saved", { timeout: 15_000 });
}

type Doc = {
  sections: { id: string; enabled: boolean }[];
  greeting: { text: string };
  event: { date: string | null; time: string | null; timezone: string };
  music: { source: string; url: string; playOnOpen: boolean };
  gallery: { photos: { id: string; url: string; alt: string }[] };
  rsvp: { channel: string; whatsappNumber: string };
  dresscode: { palette: string[] };
};
async function serverDoc(page: Page, slug: string): Promise<Doc> {
  await waitSaved(page);
  const r = await page.request.get(`/api/v1/invitations/${slug}`);
  expect(r.status()).toBe(200);
  return ((await r.json()) as { doc: Doc }).doc;
}

const enabledIds = (d: Doc) => d.sections.filter((s) => s.enabled).map((s) => s.id);

test.describe("Fase 5 · A2 panel de secciones", () => {
  test("ocultar con Deshacer sin borrar el contenido; añadir una sección; ordenar con flechas; persistencia", async ({ page }) => {
    const errors = trackPageErrors(page);
    const d = await createDraft(page.request, { greeting: { text: "Bienvenidos a nuestra boda" } });
    await openEditor(page, d.link);

    // Ocultar el saludo ⇒ desaparece de la vista; aviso con Deshacer
    let p = await panel(page);
    await p.getByTestId("toggle-greeting").click();
    await closeMenu(page);
    await expect(preview(page).locator('[data-section="greeting"]')).toHaveCount(0);
    await expect(page.getByTestId("section-hidden-notice")).toContainText("Saludo");
    await page.getByTestId("section-hidden-notice").getByRole("button", { name: "Deshacer" }).click();
    await expect(preview(page).locator('[data-section="greeting"]')).toContainText("Bienvenidos a nuestra boda");

    // Ocultar de nuevo y comprobar que el contenido sigue en el servidor
    p = await panel(page);
    await p.getByTestId("toggle-greeting").click();
    let doc = await serverDoc(page, d.slug);
    expect(enabledIds(doc)).not.toContain("greeting");
    expect(doc.greeting.text).toBe("Bienvenidos a nuestra boda");

    // «Añadir secciones»: el saludo está ahí; se añade la vestimenta (oculta por defecto)
    p = await panel(page);
    await expect(p.getByTestId("hidden-row-greeting")).toBeVisible();
    await p.getByTestId("add-dresscode").click();
    await expect(p.getByTestId("section-row-dresscode")).toBeVisible();

    // Ordenar: la celebración sube por encima de la ceremonia
    await p.getByTestId("up-party").click();
    await closeMenu(page);
    const order = await preview(page).locator("[data-section]").evaluateAll((els) => els.map((e) => e.getAttribute("data-section")));
    expect(order.indexOf("party")).toBeLessThan(order.indexOf("ceremony"));
    await expect(preview(page).locator('[data-section="dresscode"]')).toBeVisible();

    doc = await serverDoc(page, d.slug);
    const ids = enabledIds(doc);
    expect(ids[0]).toBe("hero");
    expect(ids.indexOf("party")).toBeLessThan(ids.indexOf("ceremony"));
    expect(ids).toContain("dresscode");

    // Tras recargar se mantiene
    await page.reload();
    await expect(preview(page).locator('[data-section="dresscode"]')).toBeVisible();
    await expect(preview(page).locator('[data-section="greeting"]')).toHaveCount(0);
    expect(errors).toEqual([]);
  });

  test("la portada es fija: sin interruptor ni flechas", async ({ page }) => {
    const d = await createDraft(page.request);
    await openEditor(page, d.link);
    const p = await panel(page);
    await expect(p.getByTestId("section-row-hero")).toContainText("Siempre la primera");
    await expect(p.getByTestId("toggle-hero")).toHaveCount(0);
    await expect(p.getByTestId("up-greeting")).toBeDisabled();
  });
});

test.describe("Fase 5 · A2 teclado (escritorio)", () => {
  test.use({ viewport: { width: 1280, height: 800 } });

  test("Alt+↓ mueve la sección enfocada y se anuncia; Deshacer la devuelve", async ({ page }) => {
    const d = await createDraft(page.request);
    await openEditor(page, d.link);
    const p = page.getByTestId("sections-panel");
    await p.getByTestId("open-ceremony").focus();
    await page.keyboard.press("Alt+ArrowDown");
    await expect(p.locator("[aria-live]")).toContainText("Ceremonia: posición");
    const order = () => p.locator("[data-testid^=section-row-]").evaluateAll((els) => els.map((e) => e.getAttribute("data-testid")));
    expect((await order()).indexOf("section-row-ceremony")).toBeGreaterThan((await order()).indexOf("section-row-party"));
    await expect(p.getByTestId("open-ceremony")).toBeFocused();
    await page.getByRole("button", { name: "Deshacer" }).click();
    expect((await order()).indexOf("section-row-ceremony")).toBeLessThan((await order()).indexOf("section-row-party"));
  });

  test("hoja larga desplazada: «Aplicar» sigue visible y no queda tapado por la barra superior", async ({ page }) => {
    const d = await createDraft(page.request);
    await openEditor(page, d.link);
    await openSheet(page, "rsvp");
    await page.mouse.wheel(0, 1500);
    await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
    const onTop = await sheet(page)
      .getByRole("button", { name: "Aplicar" })
      .evaluate((b) => {
        const r = b.getBoundingClientRect();
        return document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2) === b && r.y >= 0;
      });
    expect(onTop).toBe(true);
  });
});

test.describe("Fase 5 · A3 fecha, hora y ruta", () => {
  test("fecha y hora del evento; «Todavía no tenemos fecha» guarda null; zona horaria", async ({ page }) => {
    const d = await createDraft(page.request);
    await openEditor(page, d.link);
    await openSheet(page, "event");
    const date = sheet(page).getByLabel("Fecha de la boda");
    await expect(date).toHaveValue("2027-09-18");
    await sheet(page).getByLabel("Hora de inicio").fill("19:30");
    await sheet(page).getByLabel("Zona horaria").selectOption("America/Mexico_City");
    await apply(page);
    let doc = await serverDoc(page, d.slug);
    expect(doc.event).toEqual({ date: "2027-09-18", time: "19:30", timezone: "America/Mexico_City" });

    await openSheet(page, "event");
    await sheet(page).getByLabel("Todavía no tenemos fecha").check();
    await expect(date).toBeDisabled();
    await sheet(page).getByLabel("Hora de inicio").fill("");
    await apply(page);
    doc = await serverDoc(page, d.slug);
    expect(doc.event.date).toBeNull();
    expect(doc.event.time).toBeNull();
  });

  test("botón «Cómo llegar» con la ruta al lugar de la ceremonia", async ({ page }) => {
    const d = await createDraft(page.request);
    await openEditor(page, d.link);
    const link = preview(page).locator('[data-section="ceremony"] a[href*="google.com/maps/dir/"]');
    await expect(link).toHaveCount(1);
    expect(decodeURIComponent((await link.getAttribute("href")) ?? "")).toContain("Capilla de San Telmo");
  });
});

test.describe("Fase 5 · A4 hojas", () => {
  test("todas las hojas nuevas se abren desde el panel o tocando la vista", async ({ page }) => {
    const d = await createDraft(page.request, { footer: { text: "Con cariño" } });
    await openEditor(page, d.link);
    for (const [id, title] of [
      ["countdown", "Cuenta atrás"],
      ["gifts", "Regalos"],
      ["calendar", "Agenda"],
      ["rsvp", "Confirmación de asistencia"],
      ["music", "Música"],
      ["footer", "Pie de la invitación"],
    ] as const) {
      await openSheet(page, id);
      await expect(sheet(page).getByRole("heading", { name: title })).toBeVisible();
      await sheet(page).getByRole("button", { name: "Cancelar" }).click();
      await expect(sheet(page)).toHaveCount(0);
    }
    // Tocar el pie en la vista abre su hoja con el campo enfocado
    await preview(page).locator('[data-field="footer.text"]').click();
    await expect(sheet(page).getByLabel("Texto del pie")).toBeFocused();
  });

  test("música: comprobación del enlace sin cargar YouTube; «Intentar reproducir al abrir»", async ({ page }) => {
    const youtube: string[] = [];
    page.on("request", (r) => {
      if (/youtube|ytimg|googlevideo/.test(r.url())) youtube.push(r.url());
    });
    const d = await createDraft(page.request);
    await openEditor(page, d.link);
    await openSheet(page, "music");
    await sheet(page).getByLabel("Música de fondo").selectOption("youtube");
    const url = sheet(page).getByLabel("Enlace del vídeo de YouTube");
    await url.fill("https://example.com/cancion");
    await expect(sheet(page).getByTestId("music-check")).toContainText("No reconocemos");
    await apply(page);
    await expect(sheet(page).getByRole("alert").first()).toBeVisible(); // no se aplica con un enlace no válido
    await url.fill("https://youtu.be/dQw4w9WgXcQ");
    await expect(sheet(page).getByTestId("music-check")).toContainText("Enlace reconocido");
    await sheet(page).getByLabel("Intentar reproducir al abrir").check();
    await apply(page);
    const doc = await serverDoc(page, d.slug);
    expect(doc.music).toEqual({ source: "youtube", url: "https://youtu.be/dQw4w9WgXcQ", playOnOpen: true });
    expect(youtube).toEqual([]);
  });

  test("confirmación: WhatsApp con número no válido no se aplica; corregido sí", async ({ page }) => {
    const d = await createDraft(page.request);
    await openEditor(page, d.link);
    await openSheet(page, "rsvp");
    await sheet(page).getByLabel("Cómo quieren recibir las respuestas").selectOption("whatsapp");
    const phone = sheet(page).getByLabel("Número de WhatsApp");
    await phone.fill("600 000 000");
    await apply(page);
    await expect(phone).toHaveAttribute("aria-invalid", "true");
    await phone.fill("+34600000000");
    await expect(sheet(page).getByLabel("Preguntar por alergias o intolerancias")).toBeChecked();
    await apply(page);
    const doc = await serverDoc(page, d.slug);
    expect(doc.rsvp).toMatchObject({ channel: "whatsapp", whatsappNumber: "+34600000000" });
  });

  test("vestimenta: paleta de colores (máximo 6)", async ({ page }) => {
    const d = await createDraft(page.request);
    await openEditor(page, d.link);
    const p = await panel(page);
    await p.getByTestId("add-dresscode").click();
    await openSheet(page, "dresscode");
    for (let i = 0; i < 6; i++) await sheet(page).getByRole("button", { name: "Añadir color" }).click();
    await expect(sheet(page).getByRole("button", { name: "Añadir color" })).toHaveCount(0);
    await sheet(page).getByRole("button", { name: "Quitar el color 1" }).click();
    await apply(page);
    const doc = await serverDoc(page, d.slug);
    expect(doc.dresscode.palette).toHaveLength(5);
  });
});

test.describe("Fase 5 · A5 galería", () => {
  test("subir varias fotos a la vez, texto alternativo, orden; cambio de plantilla conserva la galería", async ({ page }) => {
    const img = (bg: string) => sharp({ create: { width: 800, height: 600, channels: 3, background: bg } }).jpeg().toBuffer();
    const d = await createDraft(page.request);
    await openEditor(page, d.link);
    await openSheet(page, "gallery");
    await expect(sheet(page).getByTestId("gallery-count")).toContainText("0 de 12 fotos");
    await sheet(page).getByTestId("gallery-input").setInputFiles([
      { name: "a.jpg", mimeType: "image/jpeg", buffer: await img("#aa3355") },
      { name: "b.jpg", mimeType: "image/jpeg", buffer: await img("#3355aa") },
    ]);
    await expect(sheet(page).getByTestId("gallery-item")).toHaveCount(2, { timeout: 30_000 });
    await expect(sheet(page).getByTestId("gallery-count")).toContainText("2 de 12 fotos");
    const alts = sheet(page).getByLabel("Descripción para quien no puede ver la foto");
    await alts.nth(0).fill("Primera");
    await alts.nth(1).fill("Segunda");
    await sheet(page).getByRole("button", { name: "Subir la foto 2" }).click();
    await apply(page);

    const imgs = preview(page).locator('[data-section="gallery"] img');
    await expect(imgs).toHaveCount(2);
    await expect(imgs.nth(0)).toHaveAttribute("alt", "Segunda");
    let doc = await serverDoc(page, d.slug);
    expect(doc.gallery.photos.map((p) => p.alt)).toEqual(["Segunda", "Primera"]);

    // Cambiar de diseño no toca la galería (RF-03)
    if (isDesktop(page)) await page.getByTestId("open-design").click();
    else await page.getByTestId("nav-design").click();
    await sheet(page).getByTestId("design-dev-noche-azul").click();
    await apply(page);
    await expect(preview(page).locator('[data-section="gallery"] img')).toHaveCount(2);
    doc = await serverDoc(page, d.slug);
    expect(doc.gallery.photos).toHaveLength(2);
  });
});

test.describe("Fase 5 · compatibilidad", () => {
  test("borrador con la música de la Fase 4 (youtubeUrl/autoplay) se abre y se edita", async ({ page }) => {
    const d = await createDraft(page.request, { music: { source: "youtube", youtubeUrl: "https://www.youtube.com/watch?v=dQw4w9WgXcQ", autoplay: true } });
    await openEditor(page, d.link);
    await openSheet(page, "music");
    await expect(sheet(page).getByLabel("Música de fondo")).toHaveValue("youtube");
    await expect(sheet(page).getByLabel("Enlace del vídeo de YouTube")).toHaveValue("https://www.youtube.com/watch?v=dQw4w9WgXcQ");
    await expect(sheet(page).getByLabel("Intentar reproducir al abrir")).toBeChecked();
  });
});
