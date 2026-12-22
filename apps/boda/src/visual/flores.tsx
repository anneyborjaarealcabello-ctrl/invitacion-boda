/**
 * Flores de acuarela dibujadas por código (sin descargas): una vara de espuela de caballero
 * (delphinium) en azules muy pálidos y blanco, con pétalos translúcidos que se superponen, bordes
 * irregulares de pincel y botones cerrados en la punta. Determinista (mismo dibujo con la misma semilla).
 * Se usa con moderación: en la tarjeta C, en la bienvenida y en la despedida, no en todos los apartados.
 */
import type { CSSProperties } from "react";

function aleatorio(semilla: number) {
  let s = semilla >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

const AZULES = [
  ["#f3f7fb", "#c6d6e6", "#9bb4cd"],
  ["#f6f9fc", "#d2dfeb", "#a9bfd5"],
  ["#eef4fa", "#b9cde1", "#8eaac6"],
  ["#fafcfe", "#dfe8f1", "#b8cadb"],
] as const;

/** SVG (texto) de una vara de flores. Caja 200 × 420; la base del tallo abajo a la izquierda. */
export function varaFlores(semilla = 3, { flores = 24, hojas = 3 }: { flores?: number; hojas?: number } = {}) {
  const r = aleatorio(semilla);
  const id = `f${semilla}`;
  const defs: string[] = [];
  const capas: string[] = [];
  // tallo: curva suave de abajo a la izquierda hacia arriba
  const P0 = [38, 412];
  const P1 = [70 + r() * 20, 250];
  const P2 = [110 + r() * 30, 30];
  const punto = (t: number) => [(1 - t) ** 2 * P0[0]! + 2 * (1 - t) * t * P1[0]! + t * t * P2[0]!, (1 - t) ** 2 * P0[1]! + 2 * (1 - t) * t * P1[1]! + t * t * P2[1]!] as const;
  const tallo = `M${P0.join(" ")} Q${P1.join(" ")} ${P2.join(" ")}`;
  // hojas alargadas cerca de la base
  for (let h = 0; h < hojas; h++) {
    const [x, y] = punto(0.08 + h * 0.09);
    const lado = h % 2 ? 1 : -1;
    const largo = 46 + r() * 22;
    const ang = lado * (38 + r() * 18) - 90;
    capas.push(`<path d="M0 0 C ${largo * 0.35} -7 ${largo * 0.75} -6 ${largo} 0 C ${largo * 0.7} 6 ${largo * 0.3} 6 0 0Z" transform="translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${ang.toFixed(1)})" fill="#a9b9ad" opacity="${(0.42 + r() * 0.2).toFixed(2)}"/>`);
  }
  capas.push(`<path d="${tallo}" fill="none" stroke="#9aab9f" stroke-width="2.2" stroke-linecap="round" opacity="0.7"/>`);
  // flores: de abajo (grandes, abiertas) a arriba (pequeñas); en la punta, botones
  for (let k = 0; k < flores; k++) {
    const t = 0.24 + (k / flores) * 0.74;
    const [cx0, cy0] = punto(t);
    // racimo: a un lado, al otro y alguna de frente, cada vez más pequeñas hacia la punta
    const lado = k % 3 === 2 ? 0 : k % 2 ? 1 : -1;
    const tam = 46 - (k / flores) * 32 + r() * 5;
    const cx = cx0 + lado * (tam * 0.38 + r() * 5);
    const cy = cy0 + (r() - 0.5) * 8;
    const [claro, medio, borde] = AZULES[Math.floor(r() * AZULES.length)]!;
    const g = `${id}g${k}`;
    defs.push(`<radialGradient id="${g}" cx="0.5" cy="0.5" r="0.62"><stop offset="0" stop-color="${claro}"/><stop offset="0.55" stop-color="${medio}"/><stop offset="1" stop-color="${borde}"/></radialGradient>`);
    if (k >= flores - 3) {
      // botón cerrado
      capas.push(`<ellipse cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" rx="${(tam * 0.32).toFixed(1)}" ry="${(tam * 0.5).toFixed(1)}" transform="rotate(${(lado * 25).toFixed(0)} ${cx.toFixed(1)} ${cy.toFixed(1)})" fill="url(#${g})" opacity="0.85"/>`);
      continue;
    }
    const giro = r() * 72;
    const petalos: string[] = [];
    for (let p = 0; p < 5; p++) {
      const a = giro + p * 72 + (r() - 0.5) * 10;
      const l = tam * (0.5 + r() * 0.1);
      petalos.push(`<ellipse cx="0" cy="${(-l * 0.5).toFixed(1)}" rx="${(l * 0.5).toFixed(1)}" ry="${(l * 0.62).toFixed(1)}" transform="rotate(${a.toFixed(1)})" fill="url(#${g})" opacity="${(0.62 + r() * 0.24).toFixed(2)}"/>`);
    }
    // centro: «abeja» blanca con unos estambres oscuros muy finos
    const centro = `<circle r="${(tam * 0.13).toFixed(1)}" fill="#fbfcfd" opacity="0.95"/>` + [0, 1, 2].map(() => `<circle cx="${((r() - 0.5) * tam * 0.14).toFixed(1)}" cy="${((r() - 0.5) * tam * 0.14).toFixed(1)}" r="0.9" fill="#4a5563" opacity="0.7"/>`).join("") + (q0(r) ? `<circle r="${(tam * 0.06).toFixed(1)}" fill="#e9eef3"/>` : "");
    capas.push(`<g transform="translate(${cx.toFixed(1)} ${cy.toFixed(1)})">${petalos.join("")}${centro}</g>`);
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 420"><defs>${defs.join("")}<filter id="${id}p" x="-10%" y="-10%" width="120%" height="120%"><feTurbulence type="fractalNoise" baseFrequency="0.06" numOctaves="2" seed="${semilla}"/><feDisplacementMap in="SourceGraphic" scale="3.2"/><feGaussianBlur stdDeviation="0.35"/></filter></defs><g filter="url(#${id}p)">${capas.join("")}</g></svg>`;
}

const q0 = (r: () => number) => r() > 0.5;

/** La vara como imagen (para el lienzo de la tarjeta 3D) */
export const urlVara = (semilla?: number, op?: Parameters<typeof varaFlores>[1]) => `data:image/svg+xml;charset=utf-8,${encodeURIComponent(varaFlores(semilla, op))}`;

/** La vara en la página; `vaiven` la mece muy despacio desde la base */
export function Vara({ semilla = 3, className, style, vaiven = true, flores, hojas }: { semilla?: number; className?: string; style?: CSSProperties; vaiven?: boolean; flores?: number; hojas?: number }) {
  return (
    // eslint-disable-next-line @next/next/no-img-element -- dibujo vectorial propio, generado al momento
    <img src={urlVara(semilla, { flores, hojas })} alt="" aria-hidden className={className} style={{ transformOrigin: "18% 98%", ...style }} data-vaiven={vaiven ? "" : undefined} draggable={false} />
  );
}
