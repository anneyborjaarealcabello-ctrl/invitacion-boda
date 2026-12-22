/**
 * Iconos de línea fina para los apartados (dibujados aquí, sin descargas). Mismo trazo y caja en
 * todos, para que convivan como una familia: 48 × 48, trazo 1,4, puntas redondas, color heredado.
 */
import type { ReactNode } from "react";

const TRAZOS: Record<string, ReactNode> = {
  anillos: (
    <>
      <circle cx="19" cy="28" r="10" />
      <circle cx="30" cy="28" r="10" />
      <path d="M16 13l3-5h6l3 5-6 4z" />
    </>
  ),
  copas: (
    <>
      <path d="M12 8h10l-1 9a4 4 0 0 1-8 0zM26 8h10l-1 9a4 4 0 0 1-8 0z" />
      <path d="M17 21v15M31 21v15M12 36h10M26 36h10M13 13h8M27 13h8" />
    </>
  ),
  cubiertos: (
    <>
      <circle cx="24" cy="25" r="10" />
      <circle cx="24" cy="25" r="6.5" />
      <path d="M8 9v9a2 2 0 0 0 4 0V9M10 18v21M40 9c-3 2-4 6-4 10h4v20" />
    </>
  ),
  musica: (
    <>
      <path d="M18 34V12l20-4v22" />
      <circle cx="14" cy="34" r="4" />
      <circle cx="34" cy="30" r="4" />
      <path d="M18 18l20-4" />
    </>
  ),
  bus: (
    <>
      <rect x="9" y="8" width="30" height="28" rx="5" />
      <path d="M9 24h30M9 15h30M15 36v4M33 36v4" />
      <circle cx="16" cy="30" r="1.6" />
      <circle cx="32" cy="30" r="1.6" />
    </>
  ),
  reloj: (
    <>
      <circle cx="24" cy="24" r="15" />
      <path d="M24 15v9l6 4" />
    </>
  ),
  regalo: (
    <>
      <rect x="9" y="19" width="30" height="20" rx="1.5" />
      <path d="M7 14h34v5H7zM24 14v25M24 14c-3-6-11-7-11-2 0 3 6 2 11 2zM24 14c3-6 11-7 11-2 0 3-6 2-11 2z" />
    </>
  ),
  cama: (
    <>
      <path d="M7 37V12M7 30h34v7M7 24h34v6" />
      <rect x="11" y="18" width="10" height="6" rx="3" />
    </>
  ),
  camara: (
    <>
      <rect x="7" y="15" width="34" height="23" rx="3" />
      <circle cx="24" cy="26" r="7" />
      <path d="M17 15l3-5h8l3 5" />
    </>
  ),
  calendario: (
    <>
      <rect x="8" y="11" width="32" height="28" rx="3" />
      <path d="M8 19h32M16 7v8M32 7v8" />
      <path d="M24 34c-5-3-7-5-7-8a3 3 0 0 1 7-1 3 3 0 0 1 7 1c0 3-2 5-7 8z" />
    </>
  ),
  pregunta: (
    <>
      <circle cx="24" cy="24" r="15" />
      <path d="M19 19a5 5 0 1 1 7 4.6c-1.3.6-2 1.6-2 3v1.4" />
      <circle cx="24" cy="32.5" r="0.6" />
    </>
  ),
  corazon: <path d="M24 39C13 32 8 26 8 19a8 8 0 0 1 16-3 8 8 0 0 1 16 3c0 7-5 13-16 20z" />,
  percha: (
    <>
      <path d="M24 17a4 4 0 1 1 4-4" />
      <path d="M24 17v2L7 32a2 2 0 0 0 1 3h32a2 2 0 0 0 1-3L24 19" />
    </>
  ),
  sobre: (
    <>
      <rect x="7" y="12" width="34" height="24" rx="2" />
      <path d="M7 14l17 12 17-12" />
    </>
  ),
  lugar: (
    <>
      <path d="M24 41s-12-11-12-20a12 12 0 0 1 24 0c0 9-12 20-12 20z" />
      <circle cx="24" cy="21" r="4.5" />
    </>
  ),
  disco: (
    <>
      <circle cx="24" cy="24" r="15" />
      <circle cx="24" cy="24" r="4" />
      <path d="M24 13a11 11 0 0 1 11 11" />
    </>
  ),
  brindis: (
    <>
      <path d="M14 8l9 3-3 9a4 4 0 0 1-8-2zM34 8l-9 3 3 9a4 4 0 0 0 8-2z" />
      <path d="M16 22l-3 13M32 22l3 13M9 35h8M31 35h8" />
    </>
  ),
};

export type Icono = keyof typeof TRAZOS;

export function Icono({ nombre, className }: { nombre: string; className?: string }) {
  return (
    <svg className={className} viewBox="0 0 48 48" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden focusable="false">
      {TRAZOS[nombre] ?? TRAZOS.corazon}
    </svg>
  );
}

/** El icono que mejor acompaña a un momento del programa, por las palabras de su título */
export function iconoMomento(titulo: string) {
  const t = titulo.toLowerCase();
  if (/ceremon|iglesia|boda civil|s[ií] quiero|enlace/.test(t)) return "anillos";
  if (/c[oó]ctel|aperitivo|brindis|recepci/.test(t)) return "copas";
  if (/cena|comida|banquete|almuerzo|men[uú]/.test(t)) return "cubiertos";
  if (/baile|fiesta|m[uú]sica|dj|barra libre|celebra/.test(t)) return "musica";
  if (/autob[uú]s|bus|traslado|vuelta|regreso|salida/.test(t)) return "bus";
  if (/tarta|postre|brindis/.test(t)) return "brindis";
  if (/foto/.test(t)) return "camara";
  return "reloj";
}
