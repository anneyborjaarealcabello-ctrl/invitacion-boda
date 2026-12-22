"use client";

/**
 * «Nuestra historia» en secuencia cinematográfica (de la prueba V2 aprobada), con los capítulos que
 * escriben los novios. Un escenario fijo a pantalla completa mientras se desplaza la sección; cada
 * capítulo es un plano distinto (general, medio, cierre, y se repite si hay más). Entre capítulos,
 * fundido encadenado; el año grande rueda al siguiente.
 * Sin JavaScript o con movimiento reducido, los capítulos se leen uno debajo de otro, sin efectos.
 */
import { useEffect, useRef, useState, type CSSProperties } from "react";
import type { Contenido } from "@/contenido/modelo";
import { Foto } from "../piezas";
import { Apartado } from "./apartado";
import vBase from "./v2.module.css";
import vR from "./retablo/v2.module.css";
import { useClases } from "./tema";

const PLANOS = ["general", "medio", "cierre"] as const;

export function HistoriaCine({ posicion, historia }: { posicion: number; historia: Contenido["historia"] }) {
  const s = useClases(vBase, vR);
  const capitulos = historia.capitulos.filter((c) => c.titulo.trim() || c.texto.trim());
  const [activo, setActivo] = useState(0);
  const marcas = useRef<(HTMLDivElement | null)[]>([]);

  useEffect(() => {
    const io = new IntersectionObserver(
      (entradas) => {
        for (const e of entradas) if (e.isIntersecting) setActivo(Number((e.target as HTMLElement).dataset.indice));
      },
      { rootMargin: "-45% 0px -45% 0px" },
    );
    marcas.current.forEach((m) => m && io.observe(m));
    return () => io.disconnect();
  }, [capitulos.length]);

  const anio = capitulos[activo]?.anio ?? "";
  const plano = (i: number) => (capitulos.length === 1 ? "medio" : i === capitulos.length - 1 ? "cierre" : PLANOS[i % 2]);

  return (
    <Apartado id="historia" posicion={posicion} titulo="Nuestra historia" antes={historia.antes}>
      <div className={s.cine} style={{ ["--capitulos" as string]: capitulos.length } as CSSProperties} data-testid="historia-cine" data-activo={activo}>
        <div className={s.escenario}>
          {capitulos.map((h, i) => (
            <article key={h.id} className={s.plano} data-plano={h.foto ? plano(i) : "medio"} data-lado={i % 2 ? "izquierda" : "derecha"} data-sin-foto={h.foto ? undefined : ""} data-visible-plano={i === activo ? "" : undefined} aria-labelledby={`cap-${i}`}>
              <figure className={s.planoFoto}>{h.foto && <Foto foto={h.foto} tamanos={plano(i) === "medio" ? "(max-width: 760px) 100vw, 60vw" : "100vw"} style={{ position: "absolute", inset: 0 }} />}</figure>
              <div className={s.planoTexto}>
                {h.anio && (
                  <p className={s.anioPequeno} aria-hidden>
                    {h.anio}
                  </p>
                )}
                <h3 id={`cap-${i}`} className={s.planoTitulo}>
                  {h.anio && <span className={s.soloLectores}>{h.anio}: </span>}
                  {h.titulo}
                </h3>
                <p className={s.planoParrafo}>{h.texto}</p>
              </div>
            </article>
          ))}
          <p className={s.anioGrande} aria-hidden>
            <span key={anio} className={s.anioRueda}>
              {anio}
            </span>
          </p>
          {capitulos.length > 1 && (
            <ol className={s.progreso} aria-hidden>
              {capitulos.map((h, i) => (
                <li key={h.id} data-hecho={i <= activo ? "" : undefined} />
              ))}
            </ol>
          )}
        </div>
        <div className={s.marcas} aria-hidden>
          {capitulos.map((h, i) => (
            <div
              key={h.id}
              ref={(el) => {
                marcas.current[i] = el;
              }}
              data-indice={i}
              className={s.marca}
            />
          ))}
        </div>
      </div>
    </Apartado>
  );
}
