"use client";

/**
 * Galería como un carril de fotos que se desliza en horizontal (con el dedo en el móvil y con
 * flechas en el ordenador), con las fotos que suben los novios, sean cuantas sean. Todas a la misma
 * altura y con su proporción, esquinas suaves y un hilo champán; la que queda en el centro se ve
 * entera y las de los lados se desvanecen en la acuarela. Al tocar una foto se abre el visor.
 */
import { useRef, type CSSProperties } from "react";
import type { Contenido } from "@/contenido/modelo";
import { Foto } from "../piezas";
import { Apartado } from "./apartado";
import vBase from "./v2.module.css";
import vR from "./retablo/v2.module.css";
import { useClases } from "./tema";

export function GaleriaLibro({ posicion, abrir, fotos }: { posicion: number; abrir: (i: number) => void; fotos: Contenido["fotos"] }) {
  const s = useClases(vBase, vR);
  const lista = fotos.lista;
  const carril = useRef<HTMLDivElement>(null);
  const mover = (lado: 1 | -1) => {
    const el = carril.current;
    if (!el) return;
    const reducido = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    el.scrollBy({ left: lado * el.clientWidth * 0.6, behavior: reducido ? "auto" : "smooth" });
  };

  return (
    <Apartado id="fotos" posicion={posicion} titulo="Pequeños recuerdos" tono="acuarela" icono="camara">
      {fotos.texto && (
        <p className={s.textoCarril} data-revelar>
          {fotos.texto}
        </p>
      )}
      <div className={s.carrilMarco} data-testid="galeria-libro" data-revelar>
        <div ref={carril} className={s.carril} tabIndex={0} role="region" aria-label="Fotografías: desliza para ver más">
          {lista.map((f, i) => (
            <figure key={`${f.clave}-${i}`} className={s.carrilFoto} style={{ ["--proporcion" as string]: `${f.ancho} / ${f.alto}` } as CSSProperties}>
              <button type="button" className={s.carrilBoton} onClick={() => abrir(i)} aria-label={`Foto ${i + 1} de ${lista.length}${f.alt || f.pie ? `: ${f.alt || f.pie}` : ""}. Ver en grande`} data-testid="foto-galeria">
                <Foto foto={f} tamanos="(max-width: 760px) 80vw, 460px" style={{ position: "absolute", inset: 0 }} />
              </button>
              {f.pie && <figcaption className={s.carrilPie}>{f.pie}</figcaption>}
            </figure>
          ))}
        </div>
        {lista.length > 1 && (
          <>
            <button type="button" className={s.flecha} data-lado="izquierda" onClick={() => mover(-1)} aria-label="Fotos anteriores">
              <span aria-hidden>‹</span>
            </button>
            <button type="button" className={s.flecha} data-lado="derecha" onClick={() => mover(1)} aria-label="Fotos siguientes">
              <span aria-hidden>›</span>
            </button>
            <p className={s.deslizaCarril} aria-hidden>
              Desliza
            </p>
          </>
        )}
      </div>
    </Apartado>
  );
}
