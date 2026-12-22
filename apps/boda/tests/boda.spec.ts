/**
 * Recorrido completo de la invitación de Borja y Anne, en el orden en que lo usarán los novios:
 * cuenta → editor (guardado) → fotos y música → borrador → invitados → publicar → confirmación
 * de una familia (guardar, corregir, sin duplicados) → panel → Excel → cerrar confirmaciones.
 * Escritorio y móvil, accesibilidad con axe. Base de datos y archivos SOLO de pruebas.
 */
import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { join } from "node:path";
import { enlaceUnico, vaciar } from "./preparar";

test.describe.configure({ mode: "serial" });
// cada proyecto (escritorio, móvil) empieza con la base de pruebas vacía
test.beforeAll(async () => vaciar());

const USUARIO = process.env.BODA_PRUEBA_USUARIO!;
const CONTRASENA = process.env.BODA_PRUEBA_CONTRASENA!;
const MUESTRAS = join(__dirname, ".muestras");

const analizar = async (page: Page) =>
  (await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"]).analyze()).violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`);

function vigilar(page: Page) {
  const avisos: string[] = [];
  page.on("pageerror", (e) => avisos.push(e.message));
  page.on("console", (m) => m.type() === "error" && !/youtube|ERR_BLOCKED|net::/i.test(m.text()) && avisos.push(m.text()));
  return avisos;
}

async function entrar(page: Page) {
  await page.goto("/admin/entrar");
  await page.fill('input[name="usuario"]', USUARIO);
  await page.fill('input[name="contrasena"]', CONTRASENA);
  if (await page.locator('input[name="repetir"]').count()) {
    await page.fill('input[name="repetir"]', CONTRASENA);
    await page.fill('input[name="codigo"]', process.env.BODA_CODIGO_ALTA!);
  }
  await page.click('button[type="submit"]');
  await page.waitForURL("**/admin");
}

async function guardado(page: Page) {
  await expect(page.getByTestId("estado-guardado")).toHaveText("Todo guardado ✓", { timeout: 20_000 });
}

test("borrador: sin publicar, nadie ve la invitación", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Estamos preparando nuestra invitación");
  await page.goto("/i/aaaaaaaaaaaaaaaaaaaaaa");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Estamos preparando nuestra invitación");
  await page.goto("/admin");
  await expect(page).toHaveURL(/\/admin\/entrar/);
});

test("cuenta y editor: los cambios se guardan solos y siguen ahí al volver", async ({ page }) => {
  const avisos = vigilar(page);
  await entrar(page);
  await expect(page.getByTestId("estado-publicacion")).toHaveText("Borrador");
  // nombres y fecha reales desde el principio
  await expect(page.locator('[data-campo="nombreA"]')).toHaveValue("Borja");
  await expect(page.locator('[data-campo="nombreB"]')).toHaveValue("Anne");
  await page.locator('[data-elegir="C"]').click();
  await guardado(page);
  await page.locator('[data-hoja="textos"]').click();
  await page.getByLabel("Texto de bienvenida").fill("Queremos compartir con vosotros el día más feliz de nuestra vida.");
  await guardado(page);
  await page.reload();
  await page.locator('[data-hoja="textos"]').click();
  await expect(page.getByLabel("Texto de bienvenida")).toHaveValue(/el día más feliz/);
  await page.locator('[data-hoja="diseno"]').click();
  await expect(page.locator("[data-tarjeta-activa]")).toHaveAttribute("data-tarjeta-activa", "C");
  // apartados: un apartado vacío dice qué le falta
  await page.locator('[data-hoja="apartados"]').click();
  await expect(page.locator('[data-apartado="presentacion"]')).toContainText("Visible para los invitados");
  await expect(page.locator('[data-apartado="ceremonia"]')).toContainText("Oculto: falta el lugar o la dirección");
  expect(await analizar(page)).toEqual([]);
  expect(avisos).toEqual([]);
});

test("fotos y música: subir, encuadrar, usar en la tarjeta A y canción propia con derechos", async ({ page }) => {
  await entrar(page);
  await page.locator('[data-hoja="fotos"]').click();
  await page.getByTestId("subir-foto").first().setInputFiles(join(MUESTRAS, "foto.jpg"));
  await expect(page.locator('button[aria-label^="Añadir a la galería"]')).toHaveCount(1, { timeout: 30_000 });
  await page.locator('button[aria-label^="Añadir a la galería"]').click();
  await guardado(page);
  // la foto, optimizada en WebP
  const src = await page.locator("img[src*='-400.webp']").first().getAttribute("src");
  const r = await page.request.get(src!.replace("-400", "-1600"));
  expect(r.headers()["content-type"]).toBe("image/webp");
  // tarjeta A con esa foto
  await page.locator('[data-hoja="diseno"]').click();
  await page.locator('[data-elegir="A"]').click();
  await page.getByRole("button", { name: "Elegir o subir foto" }).click();
  await page.getByRole("dialog", { name: "Vuestras fotos" }).getByRole("button", { name: /^Elegir/ }).first().click();
  await guardado(page);
  await expect(page.locator("[data-tarjeta-activa] img[src*='.webp']")).toHaveCount(1);
  // música propia: sin confirmar los derechos no se puede subir
  await page.locator('[data-hoja="musica"]').click();
  await page.locator('[data-musica="propia"]').click();
  await expect(page.getByTestId("subir-audio")).toBeDisabled();
  await page.getByText("Confirmamos que tenemos los derechos").click();
  await page.getByTestId("subir-audio").setInputFiles(join(MUESTRAS, "cancion.wav"));
  await expect(page.locator("audio[src*='/archivos/']")).toHaveCount(1, { timeout: 30_000 });
  await guardado(page);
  // YouTube: un enlace que no es de YouTube se rechaza con una explicación
  await page.locator('[data-musica="youtube"]').click();
  await page.getByLabel("Enlace").fill("https://example.com/video");
  await page.getByRole("button", { name: "Usar este vídeo" }).click();
  await expect(page.getByText("No parece un enlace de YouTube")).toBeVisible();
  await page.locator('[data-musica="propia"]').click();
  await guardado(page);
});

test("vista previa: el sobre 3D, la tarjeta y el interior con lo escrito; el formulario no guarda", async ({ page }) => {
  const avisos = vigilar(page);
  await entrar(page);
  await page.goto("/admin/vista-previa");
  await expect(page.getByTestId("barra-previa")).toContainText("borrador");
  await expect(page.getByTestId("lienzo-3d")).toHaveAttribute("data-fase", "cerrado", { timeout: 60_000 });
  await page.getByTestId("sin-musica").click();
  await page.getByTestId("abrir").click();
  await expect(page.getByTestId("invitacion")).toHaveAttribute("data-etapa", "interior", { timeout: 30_000 });
  await expect(page.locator("[data-tarjeta-portada]")).toHaveAttribute("data-tarjeta-portada", "A");
  await expect(page.locator("#presentacion")).toContainText("el día más feliz");
  await expect(page.locator("#fotos")).toBeVisible();
  await expect(page.locator("#ceremonia")).toHaveCount(0);
  await expect(page.locator("#rsvp")).toContainText("Vista previa con una familia de ejemplo");
  expect(avisos).toEqual([]);
});

test("invitados: lista pegada por familias, con niños y acompañantes", async ({ page }) => {
  await entrar(page);
  await page.goto("/admin/invitados");
  await page.getByText("Pegar una lista entera").click();
  await page.locator("[data-lista]").fill("Familia García: Luis García, Marta López, Pablo (niño)\nAmigos de la uni: Ana Ruiz +1");
  await page.locator("[data-importar]").click();
  await expect(page.getByText("2 grupos añadidos.")).toBeVisible();
  await expect(page.locator('[data-grupo="Familia García"]')).toContainText("Pablo (niño/a)");
  await expect(page.locator('[data-grupo="Amigos de la uni"]')).toContainText("2 adultos");
  expect(await analizar(page)).toEqual([]);
});

let enlace = "";

test("publicar: la invitación se abre y cada familia tiene su enlace", async ({ page }) => {
  await entrar(page);
  await page.goto("/admin/publicar");
  page.once("dialog", (d) => d.accept());
  await page.locator("[data-publicar]").click();
  await expect(page.getByTestId("estado-publicacion")).toHaveText("Publicada");
  const wa = await page.locator('[data-enlace-grupo="Familia García"] a', { hasText: "WhatsApp" }).getAttribute("href");
  expect(wa).toMatch(/^https:\/\/wa\.me\//);
  enlace = decodeURIComponent(wa!).match(/\/i\/([A-Za-z0-9_-]+)/)![0];
  // el enlace general ya muestra la invitación, sin formulario
  await page.goto("/");
  await expect(page.getByTestId("lienzo-3d")).toBeVisible({ timeout: 60_000 });
});

test("confirmación de una familia: guardar, corregir, sin duplicados y solo sus datos", async ({ page }) => {
  const avisos = vigilar(page);
  await page.goto(enlace);
  await expect(page.getByTestId("lienzo-3d")).toHaveAttribute("data-fase", "cerrado", { timeout: 60_000 });
  await page.getByTestId("saltar").click();
  await expect(page.getByTestId("invitacion")).toHaveAttribute("data-etapa", "interior", { timeout: 20_000 });
  const form = page.getByTestId("rsvp");
  await expect(form).toContainText("Familia García");
  await expect(form).not.toContainText("Ana Ruiz");
  // Marta no podrá ir; Luis tiene alergia: hace falta el consentimiento
  // sin elegir nada no se envía, y el menú y las alergias solo aparecen al marcar «Asistirá»
  await expect(form.locator('[data-persona="0"]').getByLabel("Alergias alimentarias")).toHaveCount(0);
  await form.getByRole("button", { name: "Enviar respuesta" }).click();
  await expect(form.getByRole("alert")).toContainText("asistirá o no");
  await form.locator('[data-persona="1"]').getByLabel("No podrá asistir").check();
  await form.locator('[data-persona="0"]').getByLabel("Asistirá", { exact: true }).check();
  await form.locator('[data-persona="2"]').getByLabel("Asistirá", { exact: true }).check();
  await form.locator('[data-persona="0"]').getByLabel("Alergias alimentarias").fill("Frutos secos");
  await form.getByRole("button", { name: "Enviar respuesta" }).click();
  await expect(form.getByRole("alert")).toContainText("consentimiento");
  await form.getByText("Doy mi consentimiento").click();
  await form.getByRole("button", { name: "Enviar respuesta" }).click();
  await expect(page.getByTestId("rsvp-resumen")).toContainText("Hemos recibido vuestra respuesta");
  // vuelve a abrir: su respuesta sigue ahí y la puede corregir (una sola respuesta por grupo)
  await page.goto(enlace);
  await page.getByTestId("saltar").click();
  await expect(page.getByTestId("rsvp-resumen")).toContainText("Marta López");
  await page.getByTestId("rsvp-modificar").click();
  await expect(page.getByTestId("rsvp").locator('[data-persona="0"]').getByLabel("Alergias alimentarias")).toHaveValue("Frutos secos");
  await page.getByTestId("rsvp").getByRole("button", { name: "Guardar los cambios" }).click();
  await expect(page.getByTestId("rsvp-resumen")).toBeVisible();
  expect(avisos).toEqual([]);
  // accesibilidad con todo ya visible (sin las apariciones animadas a medio camino)
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto(enlace);
  await page.getByTestId("saltar").click();
  await expect(page.getByTestId("invitacion")).toHaveAttribute("data-etapa", "interior", { timeout: 20_000 });
  expect(await analizar(page)).toEqual([]);
});

test("panel y Excel: cifras reales, alergias por persona y 8 hojas", async ({ page, playwright }) => {
  await entrar(page);
  await page.goto("/admin/respuestas");
  const cifras = page.getByTestId("cifras");
  await expect(cifras).toContainText("2confirmados");
  await expect(cifras).toContainText("1no asistirán");
  await expect(cifras).toContainText("1pendientes de responder"); // Ana Ruiz (su «+1» es una plaza, no una persona)
  await expect(cifras).toContainText("1niños confirmados");
  await expect(page.getByTestId("tabla-personas")).toContainText("Frutos secos");
  await page.getByRole("button", { name: "Con alergias o necesidades" }).click();
  await expect(page.getByTestId("tabla-personas").locator("tbody tr")).toHaveCount(1);
  const r = await page.request.get("/admin/exportar");
  expect(r.status()).toBe(200);
  const zip = await r.body();
  expect(zip.subarray(0, 2).toString("latin1")).toBe("PK");
  const texto = zip.toString("latin1");
  for (const h of ["Resumen", "Invitados", "Confirmaciones", "Catering y alergias", "Transporte", "Pendientes", "Comentarios"]) expect(texto).toContain(`name="${h}"`);
  expect(texto).toContain("Frutos secos");
  // sin sesión, ni panel ni Excel
  const sinSesion = await playwright.request.newContext({ baseURL: "http://localhost:3112" });
  expect((await sinSesion.get("/admin/exportar")).status()).toBe(401);
  await sinSesion.dispose();
});

test("enlace único: cada invitado escribe su nombre y su respuesta llega al panel", async ({ page, browser }) => {
  await enlaceUnico(true);
  try {
    const invitado = await browser.newPage();
    const avisos = vigilar(invitado);
    await invitado.goto("/");
    await expect(invitado.getByTestId("lienzo-3d")).toHaveAttribute("data-fase", "cerrado", { timeout: 60_000 });
    await invitado.getByTestId("saltar").click();
    const form = invitado.getByTestId("rsvp");
    await expect(form).toContainText("¿Nos acompañas?");
    await form.getByRole("button", { name: "Enviar respuesta" }).click();
    await expect(form.getByRole("alert")).toContainText("Escribe tu nombre");
    await form.getByLabel("Tu nombre y apellido").fill("Lucía Prieto");
    await form.locator('[data-persona="0"]').getByLabel("Asistirá", { exact: true }).check();
    await form.getByRole("button", { name: /Añadir acompañante/ }).click();
    await form.getByLabel("Nombre del acompañante").fill("Diego Prieto");
    await form.locator('[data-persona="1"]').getByLabel("No podrá asistir").check();
    await form.getByRole("button", { name: "Enviar respuesta" }).click();
    const resumen = invitado.getByTestId("rsvp-resumen");
    await expect(resumen).toContainText("Hemos recibido vuestra respuesta");
    const personal = await invitado.getByTestId("rsvp-enlace").getByRole("link").getAttribute("href");
    expect(personal).toMatch(/\/i\/[A-Za-z0-9_-]{16,}$/);
    // con su enlace personal la ve y la puede corregir, sin crear otra
    await invitado.goto(personal!);
    await invitado.getByTestId("saltar").click();
    await expect(invitado.getByTestId("rsvp-resumen")).toContainText("Diego Prieto");
    expect(avisos).toEqual([]);
    await invitado.close();
    await entrar(page);
    await page.goto("/admin/respuestas");
    await expect(page.getByTestId("tabla-personas")).toContainText("Lucía Prieto");
    await expect(page.getByTestId("cifras")).toContainText("3confirmados");
  } finally {
    await enlaceUnico(false);
  }
});

test("cerrar confirmaciones: la invitación se sigue viendo pero no se puede cambiar", async ({ page, browser }) => {
  await entrar(page);
  await page.goto("/admin/publicar");
  await page.locator('[data-confirmaciones="abiertas"]').click();
  await expect(page.locator('[data-confirmaciones="cerradas"]')).toBeVisible();
  const invitado = await browser.newPage();
  await invitado.goto(enlace);
  await invitado.getByTestId("saltar").click();
  await expect(invitado.getByTestId("rsvp-resumen")).toBeVisible();
  await expect(invitado.getByTestId("rsvp-modificar")).toHaveCount(0);
  await invitado.close();
  await page.locator('[data-confirmaciones="cerradas"]').click();
});
