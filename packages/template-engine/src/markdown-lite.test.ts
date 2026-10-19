import { describe, expect, it } from "vitest";
import { escapeHtml, parseMarkdownLite, renderMarkdownLite, stripMarkdownLite } from "./markdown-lite";

describe("markdown ligero (BL-1.4)", () => {
  it("negrita y cursiva", () => {
    expect(renderMarkdownLite("Hola **mundo** y _todos_")).toBe(
      "Hola <strong>mundo</strong> y <em>todos</em>",
    );
  });

  it("anidado", () => {
    expect(renderMarkdownLite("**muy _feliz_**")).toBe("<strong>muy <em>feliz</em></strong>");
  });

  it("saltos de línea (incluido CRLF)", () => {
    expect(renderMarkdownLite("a\r\nb\nc")).toBe("a<br>b<br>c");
  });

  it("no abre cursiva dentro de palabras ni emails", () => {
    expect(renderMarkdownLite("snake_case_var y ana_b@x.com")).toBe("snake_case_var y ana_b@x.com");
  });

  it("marcas sin cerrar se dejan como texto", () => {
    expect(renderMarkdownLite("**abierto y _suelto")).toBe("**abierto y _suelto");
  });

  it("escapa cualquier HTML (XSS)", () => {
    const out = renderMarkdownLite('<img src=x onerror="alert(1)"> **<script>alert(1)</script>**');
    expect(out).not.toContain("<img");
    expect(out).not.toContain("<script");
    expect(out).toContain("&lt;img src=x onerror=&quot;alert(1)&quot;&gt;");
    expect(out).toContain("<strong>&lt;script&gt;");
  });

  it("solo produce etiquetas strong, em y br", () => {
    const out = renderMarkdownLite("**a** _b_\n<i>c</i> & 'd'");
    const tags = out.match(/<\/?[a-z]+/g) ?? [];
    expect(new Set(tags)).toEqual(new Set(["<strong", "</strong", "<em", "</em", "<br"]));
  });

  it("texto plano sin marcas", () => {
    expect(stripMarkdownLite("Hola **mundo**\n_ya_")).toBe("Hola mundo\nya");
  });

  it("parse devuelve nodos tipados y agrupa texto", () => {
    expect(parseMarkdownLite("a**b**")).toEqual([
      { type: "text", value: "a" },
      { type: "strong", children: [{ type: "text", value: "b" }] },
    ]);
  });

  it("escapeHtml", () => {
    expect(escapeHtml(`<>&"'`)).toBe("&lt;&gt;&amp;&quot;&#39;");
  });
});
