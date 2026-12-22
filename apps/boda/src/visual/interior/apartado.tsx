"use client";

/**
 * Un apartado del interior: número romano entre filetes, icono de línea, titular en la letra de los
 * novios y un adorno de oro que se dibuja al aparecer. Cada apartado elige su tono dentro de la misma
 * paleta luminosa (papel, lino, niebla y acuarela azul); el cambio de tono entre apartados se hace con una
 * curva suave, no con un corte.
 */
import type { CSSProperties, ReactNode } from "react";
import type { SeccionId } from "@/contenido/modelo";
import { Icono } from "./iconos";
import sBase from "./lujo.module.css";
import sR from "./retablo/lujo.module.css";
import { useClases } from "./tema";

const ROMANOS = ["I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X", "XI", "XII", "XIII", "XIV", "XV", "XVI", "XVII", "XVIII"];

/** Retraso escalonado para las apariciones (en múltiplos de ~110 ms) */
export const n = (i: number) => ({ ["--n" as string]: i }) as CSSProperties;

export type Tono = "papel" | "lino" | "niebla" | "acuarela";

export function Apartado({
  id,
  posicion,
  children,
  titulo,
  antes,
  tono = "papel",
  icono,
  ancho,
  className,
}: {
  id: SeccionId | "cancion";
  posicion: number;
  titulo: string;
  antes?: string;
  children: ReactNode;
  tono?: Tono;
  /** Icono de línea sobre el titular (ver iconos.tsx) */
  icono?: string;
  /** Apartado a sangre (sin márgenes laterales), para composiciones con fondo propio */
  ancho?: "sangre";
  className?: string;
}) {
  const s = useClases(sBase, sR);
  return (
    <section id={id} className={`${s.apartado} ${className ?? ""}`} data-tono={tono} data-ancho={ancho} aria-labelledby={`t-${id}`} data-seccion={id}>
      <header className={s.cabeceraApartado} data-revelar>
        <p className={s.numero}>
          <span className={s.numeroRomano}>{ROMANOS[posicion]}</span>
          {antes && <span className={s.antes}>{antes}</span>}
        </p>
        {icono && <Icono nombre={icono} className={s.iconoApartado} />}
        <h2 id={`t-${id}`} className={s.tituloApartado}>
          {titulo}
        </h2>
      </header>
      {children}
    </section>
  );
}
