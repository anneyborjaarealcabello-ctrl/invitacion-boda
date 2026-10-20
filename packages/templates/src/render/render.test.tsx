import { createInvitationDoc, setSectionEnabled, moveSection, type InvitationDoc } from "@inv/template-engine";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { TEMPLATES } from "../catalog";
import { InvitationView } from "./invitation-view";
import { directionsUrl, safeMediaUrl } from "./sections";

const NOW = new Date("2026-10-19T12:00:00Z");
const baseDoc = () => createInvitationDoc({ names: ["Lucía", "Tomás"], date: "2027-09-18", time: "18:00" });
const html = (doc: InvitationDoc, mode: "card" | "full" = "full", templateId = "dev-aurora", paletteId = "rosa") =>
  renderToStaticMarkup(<InvitationView doc={doc} templateId={templateId} paletteId={paletteId} mode={mode} now={NOW} />);
const sectionIds = (markup: string) => [...markup.matchAll(/data-section="([a-z]+)"/g)].map((m) => m[1]);
/** Texto visible (sin etiquetas): los nombres van en <span> separados para editarlos (F-041). */
const text = (markup: string) => markup.replace(/<[^>]+>/g, "");

describe("renderizador · modos", () => {
  it("tarjeta: solo la portada, con nombres, monograma y fecha en el idioma", () => {
    const out = html(baseDoc(), "card");
    expect(sectionIds(out)).toEqual(["hero"]);
    expect(text(out)).toContain("Lucía &amp; Tomás");
    expect(out).toContain("L &amp; T");
    expect(out).toContain("18 de septiembre de 2027");
  });

  it("completa: secciones activas en su orden y pie (BL-1.2)", () => {
    const out = html(baseDoc());
    expect(sectionIds(out)).toEqual(["hero", "greeting", "countdown", "ceremony", "party", "schedule", "gallery", "gifts", "calendar", "rsvp", "footer"]);
  });

  it("respeta secciones apagadas y reordenadas", () => {
    const d = baseDoc();
    d.sections = moveSection(setSectionEnabled(d.sections, "party", false), "countdown", -1);
    const ids = sectionIds(html(d));
    expect(ids).not.toContain("party");
    expect(ids.indexOf("countdown")).toBeLessThan(ids.indexOf("greeting"));
  });
});

describe("renderizador · contenido (BL-1.x)", () => {
  it("campos vacíos ⇒ textos por defecto; con valor ⇒ el del usuario (BL-1.1)", () => {
    const d = baseDoc();
    expect(html(d)).toContain("Nos casamos");
    d.hero.tagline = "¡Sí, quiero!";
    expect(html(d)).toContain("¡Sí, quiero!");
    expect(html(d)).not.toContain("Nos casamos");
  });

  it("textos por defecto en inglés", () => {
    const out = html(createInvitationDoc({ names: ["Lucy", "Tom"], lang: "en" }));
    expect(out).toContain("We&#x27;re getting married");
    expect(out).toContain("Date to be confirmed");
    expect(out).toContain('lang="en"');
  });

  it("markdown ligero en el saludo y escape de HTML del usuario (BL-1.4, XSS)", () => {
    const d = baseDoc();
    d.couple.names = ['<img src=x onerror="alert(1)">', "Tomás"];
    d.greeting.text = "Hola **amigos** <script>alert(1)</script>";
    d.hero.place = '"><svg onload=alert(1)>';
    const out = html(d);
    expect(out).toContain("<strong>amigos</strong>");
    expect(out).not.toMatch(/<script|<img src=x|<svg onload/);
    expect(out).toContain("&lt;script&gt;");
  });

  it("cuenta regresiva en días según la zona del evento; sin fecha ⇒ por confirmar", () => {
    expect(html(baseDoc())).toMatch(/>334<\/span>/);
    expect(html(createInvitationDoc({ names: ["A", "B"] }))).toContain("Fecha por confirmar");
  });

  it("caja bancaria solo con IBAN o alias (BL-1.9)", () => {
    const d = baseDoc();
    expect(html(d)).not.toContain("data-bank-box");
    d.gifts.accounts = [{ id: "a", holder: "Lucía", iban: "ES00 1234", alias: "" }];
    expect(html(d)).toContain("data-bank-box");
  });

  it("lo interactivo no aparenta funcionar: aviso en lugar de formularios o botones", () => {
    const out = html(baseDoc());
    expect(out).not.toMatch(/<form|<input|<button/);
    expect((out.match(/data-preview-note/g) ?? []).length).toBeGreaterThanOrEqual(2); // regalos, agenda, RSVP
    expect(out).toContain("Se activará al publicar la invitación.");
  });

  it("enlace de mapa codificado y con rel seguro; oculto si hideMap", () => {
    const d = baseDoc();
    d.ceremony.venue = "Capilla & Co";
    d.ceremony.address = "Calle 1";
    expect(html(d)).toContain(directionsUrl("Capilla & Co, Calle 1").replace(/&/g, "&amp;"));
    expect(directionsUrl("Capilla & Co, Calle 1")).toBe("https://www.google.com/maps/dir/?api=1&destination=Capilla%20%26%20Co%2C%20Calle%201");
    expect(html(d)).toContain('rel="noopener noreferrer"');
    d.ceremony.hideMap = true;
    d.party.venue = "";
    expect(html(d)).not.toContain("google.com/maps");
  });

  it("solo medios https o propios (nunca javascript:/data:)", () => {
    expect(safeMediaUrl("https://cdn.example.com/a.webp")).toBe("https://cdn.example.com/a.webp");
    expect(safeMediaUrl("/uploads/a.webp")).toBe("/uploads/a.webp");
    for (const bad of ["javascript:alert(1)", "data:image/png;base64,AA", "http://x.test/a.png", "//evil.test/a.png", ""]) {
      expect(safeMediaUrl(bad)).toBeNull();
    }
    const d = baseDoc();
    d.hero.photo = { id: "p", url: "javascript:alert(1)", focusX: 50, focusY: 50, alt: "" };
    expect(html(d, "card")).not.toContain("<img");
  });
});

describe("renderizador · campos editables y formato (F-041/F-042)", () => {
  it("cada nombre y el conector son campos propios; el texto visible no cambia", () => {
    const out = html(baseDoc(), "card");
    expect(out).toContain('<span data-field="couple.names.0">Lucía</span>');
    expect(out).toContain('<span data-field="couple.connector">&amp;</span>');
    expect(out).toContain('<span data-field="couple.names.1">Tomás</span>');
    const split = html(baseDoc(), "card", "dev-litoral", "mar");
    expect(text(split)).toContain("Lucía &amp; Tomás"); // con salto de línea, sin perder el espacio
  });

  it("el tamaño escala sobre el tamaño base de cada elemento", () => {
    const d = baseDoc();
    d.textStyles = { "couple.names": { scale: 150, bold: true }, "greeting.title": { scale: 80, align: "left" } };
    const out = html(d);
    expect(out).toMatch(/font-size:calc\(12cqw \* 1\.5\)/);
    expect(out).toMatch(/style="[^"]*font-weight:700[^"]*"><span data-field="couple.names.0"/);
    expect(out).toContain("calc(8cqw * 0.8)");
    expect(out).toMatch(/data-field="greeting.title" style="[^"]*text-align:left/);
  });

  it("el formato solo se aplica a campos permitidos", () => {
    const d = baseDoc();
    d.textStyles = { "countdown.title": { bold: true, scale: 200 } };
    expect(html(d)).not.toContain("calc(8cqw * 2)");
  });
});

describe("renderizador · galería accesible", () => {
  it("las fotos de la galería usan su texto alternativo", () => {
    const d = baseDoc();
    d.gallery.photos = [{ id: "g", url: "/uploads/aaaaaaaaaaaaaaaaaaaaaa.webp", focusX: 50, focusY: 50, alt: "Lucía y Tomás en la playa" }];
    expect(html(d)).toContain('alt="Lucía y Tomás en la playa"');
  });
});

describe("renderizador · jerarquía de encabezados", () => {
  it("independiente: nombres en <h1> y secciones en <h2>", () => {
    const out = html(baseDoc());
    expect(out.match(/<h1[ >]/g)).toHaveLength(1);
    expect(out).toMatch(/<h1[^>]*><span data-field="couple.names.0">Lucía<\/span>/);
    expect(out).toMatch(/<h2[^>]*data-field="greeting.title"/);
  });

  it("incrustada (galería, propuesta): sin <h1> propio y secciones en <h3>", () => {
    const out = renderToStaticMarkup(<InvitationView doc={baseDoc()} templateId="dev-aurora" paletteId="rosa" mode="full" now={NOW} embedded />);
    expect(out).not.toMatch(/<h1[ >]|<h2[ >]/);
    expect(out).toMatch(/<p[^>]*><span data-field="couple.names.0">Lucía<\/span>/);
    expect(out).toMatch(/<h3[^>]*data-field="greeting.title"/);
    expect(text(out)).toContain("Lucía &amp; Tomás");
  });
});

describe("renderizador · tema y plantillas", () => {
  it("variables CSS del tema y overrides válidos del documento", () => {
    const d = baseDoc();
    d.theme.colors = { title: "#1F3A5F" };
    const out = html(d);
    expect(out).toContain("--inv-title:#1F3A5F");
    expect(out).toContain("--inv-bg:#FBF4F2");
    expect(out).toContain("container-type:inline-size");
  });

  it("cambiar de composición o paleta conserva todo el contenido (RF-03, AT-05)", () => {
    const d = baseDoc();
    d.greeting.text = "Los esperamos con alegría";
    // Mismo contenido textual (las composiciones pueden partir líneas de forma distinta)
    const texts = (markup: string) => markup.replace(/<[^>]+>/g, " ").split(/\s+/).filter(Boolean).sort();
    const reference = texts(html(d, "full", "dev-aurora", "rosa"));
    for (const t of TEMPLATES)
      for (const p of t.palettes) {
        const out = html(d, "full", t.id, p.id);
        expect(out).toContain("Los esperamos con alegría");
        expect(texts(out)).toEqual(reference);
      }
  });

  it("todas las composiciones dejan el texto accesible de los nombres bien separado", () => {
    for (const t of TEMPLATES) {
      const text = html(baseDoc(), "card", t.id, t.palettes[0].id).replace(/<[^>]+>/g, "").replace(/&amp;/g, "&");
      expect(text, t.id).toContain("Lucía & Tomás");
    }
  });

  it("contraste: el color de acento nunca se usa para texto (solo adornos SVG y bordes)", () => {
    const d = baseDoc();
    d.ceremony.venue = "Capilla";
    for (const t of TEMPLATES)
      for (const mode of ["card", "full"] as const) {
        const out = html(d, mode, t.id, t.palettes[0].id);
        // Cada elemento cuyo estilo pone color de texto = acento debe ser un <svg>
        const offenders = [...out.matchAll(/<(\w+)[^>]*style="[^"]*(?<![-\w])color:var\(--inv-accent\)[^"]*"/g)].map((m) => m[1]).filter((tag) => tag !== "svg");
        expect(offenders, `${t.id}/${mode}`).toEqual([]);
      }
  });

  it("estilo inexistente ⇒ se pinta con el estilo por defecto, sin romper", () => {
    const out = html(baseDoc(), "card", "no-existe", "x");
    expect(out).toContain('data-template="dev-aurora"');
  });

  it("snapshots por composición y paleta (portada)", () => {
    for (const t of TEMPLATES)
      for (const p of t.palettes) expect(html(baseDoc(), "card", t.id, p.id)).toMatchSnapshot(`${t.id}/${p.id}`);
  });
});
