/**
 * Adornos SVG propios (trazos geométricos simples, sin arte de terceros — R-1).
 * Usan `currentColor`: toman el color de acento del tema.
 */
import type { OrnamentId } from "../catalog";

const common = {
  "aria-hidden": true,
  focusable: "false" as const,
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 1.5,
  strokeLinecap: "round" as const,
};

export function Ornament({ id, width = "40%" }: { id: OrnamentId; width?: string }) {
  const style = { width, height: "auto", display: "block", margin: "0 auto", color: "var(--inv-accent)" };
  switch (id) {
    case "line":
      return (
        <svg viewBox="0 0 120 12" style={style} {...common}>
          <path d="M4 6h46M70 6h46" />
          <circle cx="60" cy="6" r="3" />
        </svg>
      );
    case "sprig":
      return (
        <svg viewBox="0 0 120 24" style={style} {...common}>
          <path d="M10 12h100" />
          <path d="M60 12c-6-8-14-9-20-6M60 12c6-8 14-9 20-6M60 12c-6 8-14 9-20 6M60 12c6 8 14 9 20 6" />
        </svg>
      );
    case "wave":
      return (
        <svg viewBox="0 0 120 16" style={style} {...common}>
          <path d="M4 8c10-8 18-8 28 0s18 8 28 0 18-8 28 0 18 8 28 0" />
        </svg>
      );
    case "star":
      return (
        <svg viewBox="0 0 120 20" style={style} {...common}>
          <path d="M8 10h38M74 10h38" />
          <path d="M60 3l2 5 5 2-5 2-2 5-2-5-5-2 5-2z" />
        </svg>
      );
  }
}
