"use client";

/**
 * Tarjetas · estilos tipográficos a partir de la personalización y ajuste automático de líneas:
 * un nombre largo reduce su cuerpo hasta caber en el ancho disponible (nunca se corta ni se monta).
 */
import { useEffect, useLayoutEffect, useRef, type CSSProperties, type ReactNode } from "react";
import type { Personalizacion } from "./estado";
import { FUENTES, cargarFuente } from "./fuentes";

/** Estilo de los nombres. `base` es el cuerpo en cqw del contenedor (la tarjeta). */
export function estiloNombres(p: Personalizacion, base: number): CSSProperties {
  const f = FUENTES[p.fuenteNombres];
  return {
    fontFamily: f.familia,
    fontWeight: f.peso ?? 400,
    fontSize: `calc(${(base * f.escala * p.tamano).toFixed(3)}cqw * var(--ajuste, 1))`,
    letterSpacing: `${(f.espaciado + p.espaciado).toFixed(3)}em`,
    textTransform: f.mayusculas ? "uppercase" : "none",
    color: p.tinta,
    lineHeight: f.tipo === "caligrafia" ? 1.15 : 1.05,
  };
}

/** Conector «&» / «y»: en la caligrafía elegida o en cursiva de la letra de texto */
export function estiloConector(p: Personalizacion, base: number): CSSProperties {
  const n = FUENTES[p.fuenteNombres];
  const t = FUENTES[p.fuenteTexto];
  const caligrafia = n.tipo === "caligrafia";
  return {
    fontFamily: caligrafia ? n.familia : t.familia,
    fontStyle: caligrafia ? "normal" : "italic",
    fontSize: `${(base * (caligrafia ? n.escala * 0.8 : 0.55) * p.tamano).toFixed(3)}cqw`,
    color: p.tinta,
    opacity: 0.85,
    lineHeight: 1,
  };
}

/** Textos secundarios: «Nos casamos», fecha, lugar */
export function estiloTexto(p: Personalizacion, tipo: "antes" | "fecha" | "lugar", base = 1): CSSProperties {
  const t = FUENTES[p.fuenteTexto];
  const cursiva = tipo === "fecha" && !!t.textoCursiva;
  const versalitas = tipo !== "fecha" || !t.textoCursiva;
  return {
    fontFamily: t.familia,
    fontStyle: cursiva ? "italic" : "normal",
    fontWeight: t.peso ?? 400,
    fontSize: `${(versalitas ? 2.7 : 4.5) * base * (t.id === "tenor" ? 0.9 : 1)}cqw`,
    letterSpacing: versalitas ? "0.34em" : "0.02em",
    textTransform: versalitas ? "uppercase" : "none",
    color: p.tinta,
    opacity: 0.82,
    lineHeight: 1.35,
  };
}

/**
 * Línea que se ajusta al ancho: mide su tamaño natural y, si no cabe, reduce el cuerpo.
 * `clave` debe cambiar cuando cambian el texto o la tipografía.
 */
export function Ajustado({ children, clave, style, className, ancho = 0.92, as: Etiqueta = "span" }: { children: ReactNode; clave: string; style?: CSSProperties; className?: string; ancho?: number; as?: "span" | "p" | "h1" | "h2" }) {
  const caja = useRef<HTMLElement>(null);
  const linea = useRef<HTMLSpanElement>(null);
  const familia = typeof style?.fontFamily === "string" ? style.fontFamily : "";

  const medir = () => {
    const c = caja.current;
    const l = linea.current;
    if (!c || !l) return;
    c.style.setProperty("--ajuste", "1");
    const disponible = c.clientWidth * ancho;
    const natural = l.offsetWidth;
    if (natural > 0 && disponible > 0) c.style.setProperty("--ajuste", String(Math.min(1, disponible / natural)));
  };

  useLayoutEffect(medir);

  useEffect(() => {
    let vivo = true;
    const fuente = Object.values(FUENTES).find((f) => familia.includes(f.nombre));
    if (fuente) void cargarFuente(fuente.id).then(() => vivo && medir());
    const ro = new ResizeObserver(() => medir());
    if (caja.current) ro.observe(caja.current);
    return () => {
      vivo = false;
      ro.disconnect();
    };
    // medir es estable en la práctica (solo usa refs)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [clave, familia]);

  return (
    <Etiqueta ref={caja as never} className={className} style={{ display: "block", textAlign: "inherit", ...style }}>
      <span ref={linea} style={{ display: "inline-block", whiteSpace: "nowrap" }}>
        {children}
      </span>
    </Etiqueta>
  );
}
