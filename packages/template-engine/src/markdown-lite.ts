/**
 * Markdown ligero seguro (BL-1.4): solo `**negrita**`, `_cursiva_` y saltos de línea.
 * Nunca interpreta HTML: todo el texto se escapa. La salida solo contiene
 * <strong>, <em> y <br>, por lo que es segura para insertar como HTML.
 */

export type InlineNode =
  | { type: "text"; value: string }
  | { type: "strong"; children: InlineNode[] }
  | { type: "em"; children: InlineNode[] }
  | { type: "br" };

export function parseMarkdownLite(input: string): InlineNode[] {
  const lines = input.replace(/\r\n?/g, "\n").split("\n");
  const out: InlineNode[] = [];
  lines.forEach((line, i) => {
    if (i > 0) out.push({ type: "br" });
    out.push(...parseInline(line, 0));
  });
  return mergeText(out);
}

function parseInline(s: string, depth: number): InlineNode[] {
  const nodes: InlineNode[] = [];
  let buf = "";
  let i = 0;
  while (i < s.length) {
    if (depth < 4 && s.startsWith("**", i)) {
      const end = s.indexOf("**", i + 2);
      if (end > i + 2) {
        if (buf) nodes.push({ type: "text", value: buf });
        buf = "";
        nodes.push({ type: "strong", children: parseInline(s.slice(i + 2, end), depth + 1) });
        i = end + 2;
        continue;
      }
    }
    if (depth < 4 && s[i] === "_" && isBoundaryBefore(s, i)) {
      const end = findClosingUnderscore(s, i + 1);
      if (end > i + 1) {
        if (buf) nodes.push({ type: "text", value: buf });
        buf = "";
        nodes.push({ type: "em", children: parseInline(s.slice(i + 1, end), depth + 1) });
        i = end + 1;
        continue;
      }
    }
    buf += s[i];
    i += 1;
  }
  if (buf) nodes.push({ type: "text", value: buf });
  return nodes;
}

// "_" dentro de palabras (snake_case, emails) no abre cursiva
function isBoundaryBefore(s: string, i: number): boolean {
  return i === 0 || !/[\p{L}\p{N}]/u.test(s[i - 1] ?? "");
}

function findClosingUnderscore(s: string, from: number): number {
  for (let j = from; j < s.length; j++) {
    if (s[j] === "_" && !/[\p{L}\p{N}]/u.test(s[j + 1] ?? "")) return j;
  }
  return -1;
}

function mergeText(nodes: InlineNode[]): InlineNode[] {
  const out: InlineNode[] = [];
  for (const n of nodes) {
    const last = out[out.length - 1];
    if (n.type === "text" && last?.type === "text") last.value += n.value;
    else out.push(n);
  }
  return out;
}

export function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export function renderMarkdownLite(input: string): string {
  return toHtml(parseMarkdownLite(input));
}

function toHtml(nodes: InlineNode[]): string {
  return nodes
    .map((n) => {
      switch (n.type) {
        case "text":
          return escapeHtml(n.value);
        case "br":
          return "<br>";
        case "strong":
          return `<strong>${toHtml(n.children)}</strong>`;
        case "em":
          return `<em>${toHtml(n.children)}</em>`;
      }
    })
    .join("");
}

/** Texto plano sin marcas (para meta descripción, emails de texto, WhatsApp). */
export function stripMarkdownLite(input: string): string {
  const walk = (nodes: InlineNode[]): string =>
    nodes
      .map((n) =>
        n.type === "text" ? n.value : n.type === "br" ? "\n" : walk(n.children),
      )
      .join("");
  return walk(parseMarkdownLite(input));
}
