"use client";

/**
 * Colección «Retablo» · piezas propias del interior (solo con la tarjeta E).
 * Un libro de vuestra historia ilustrado en acuarela: la bienvenida como portadilla, la historia
 * como álbum, los recuerdos como un collage de copias, el marco del retablo para la cuenta atrás,
 * las ilustraciones de cada momento, el sello de lacre y la pareja andina del cierre.
 * Los contenidos y las funciones son los mismos que en las demás plantillas.
 */
import type { CSSProperties, ReactNode } from "react";
import type { Contenido, RefFoto } from "@/contenido/modelo";
import { Foto } from "../../piezas";
import { Apartado, n } from "../apartado";
import p from "./piezas.module.css";

const ILUSTRACIONES = new Set(["anillos", "copas", "cubiertos", "musica", "bus", "brindis", "camara", "reloj"]);

/** Ilustración en acuarela (decorativa): se pinta de izquierda a derecha al aparecer */
export function Ilustracion({ nombre, className, style }: { nombre: string; className?: string; style?: CSSProperties }) {
  const archivo = ILUSTRACIONES.has(nombre) || nombre === "pareja" || nombre === "sello" ? nombre : "reloj";
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={`/retablo/ilustraciones/${archivo}.webp`} alt="" aria-hidden className={`${p.ilustracion} ${className ?? ""}`} style={style} data-revelar="pintura" draggable={false} />;
}

/** Adorno pintado del propio retablo (abanico del tejado, flor, esquina, ramito o vara) */
export function Adorno({ nombre, className }: { nombre: "abanico" | "flor" | "esquina" | "ramito" | "vara"; className?: string }) {
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={`/retablo/adornos/${nombre}.webp`} alt="" aria-hidden className={`${p.adorno} ${className ?? ""}`} data-revelar="pintura" draggable={false} />;
}

/** Una foto dentro de la silueta del retablo (tejado a dos aguas) con un filete de oro envejecido */
export function FotoRetablo({ foto, tamanos, className }: { foto: RefFoto; tamanos: string; className?: string }) {
  return (
    <figure className={`${p.fotoRetablo} ${className ?? ""}`} data-revelar="escala">
      <span className={p.fotoRetabloInterior}>
        <Foto foto={foto} tamanos={tamanos} style={{ position: "absolute", inset: 0 }} />
      </span>
    </figure>
  );
}

// ── bienvenida: portadilla del libro ─────────────────────────────────────

export function BienvenidaRetablo({ c, fondo, frases }: { c: Contenido; fondo: RefFoto | null; frases: string[] }) {
  return (
    <section id="presentacion" className={p.bienvenida} aria-labelledby="t-presentacion" data-seccion="presentacion" data-con-foto={fondo ? "" : undefined}>
      {fondo && (
        <div className={p.bienvenidaFoto}>
          <Adorno nombre="abanico" className={p.bienvenidaAbanico} />
          <FotoRetablo foto={fondo} tamanos="(max-width: 760px) 80vw, 440px" />
          <Adorno nombre="esquina" className={p.bienvenidaEsquina} />
          <Adorno nombre="ramito" className={p.bienvenidaRamito} />
        </div>
      )}
      <div className={p.bienvenidaTexto}>
        <p className={p.nombres} data-revelar style={n(1)}>
          <span>{c.novios.nombreA}</span>
          <span className={p.conector}>{c.diseno.conector || "&"}</span>
          <span>{c.novios.nombreB}</span>
        </p>
        <span className={p.filete} aria-hidden data-revelar style={n(2)} />
        <h2 id="t-presentacion" className={p.bienvenidaTitulo} data-revelar="susurro" style={n(3)}>
          {c.presentacion.titulo || "Bienvenidos"}
        </h2>
        {frases.map((t, j) => (
          <p key={j} className={p.susurro} data-revelar="susurro" style={n(4 + j)}>
            {t}
          </p>
        ))}
        <p className={p.firma} data-revelar="susurro" style={n(5 + frases.length)}>
          {c.presentacion.firma || `${c.novios.nombreA} & ${c.novios.nombreB}`}
        </p>
      </div>
    </section>
  );
}

// ── nuestra historia: álbum editorial ────────────────────────────────────

export function HistoriaAlbum({ posicion, historia }: { posicion: number; historia: Contenido["historia"] }) {
  const capitulos = historia.capitulos.filter((h) => h.titulo.trim() || h.texto.trim());
  return (
    <Apartado id="historia" posicion={posicion} titulo="Nuestra historia" antes={historia.antes}>
      <ol className={p.album} data-testid="historia-cine">
        {capitulos.map((h, i) => (
          <li key={h.id} className={p.pagina} data-lado={i % 2 ? "derecha" : "izquierda"} data-talla={["grande", "media", "apaisada"][i % 3]} data-sin-foto={h.foto ? undefined : ""}>
            {h.foto && (
              <figure className={p.copia} data-revelar="escala" style={{ ["--giro" as string]: `${[-2.4, 1.8, -1.2, 2.6][i % 4]}deg` } as CSSProperties}>
                <span className={p.copiaFoto}>
                  <Foto foto={h.foto} tamanos="(max-width: 760px) 86vw, 520px" style={{ position: "absolute", inset: 0 }} />
                </span>
                <span className={p.cinta} aria-hidden />
              </figure>
            )}
            <div className={p.paginaTexto} data-revelar style={n(1)}>
              {h.anio && (
                <p className={p.anioManuscrito} aria-hidden>
                  {h.anio}
                </p>
              )}
              <h3 className={p.paginaTitulo}>
                {h.anio && <span className={p.soloLectores}>{h.anio}: </span>}
                {h.titulo}
              </h3>
              <p className={p.paginaParrafo}>{h.texto}</p>
            </div>
          </li>
        ))}
      </ol>
    </Apartado>
  );
}

// ── pequeños recuerdos: collage de copias ────────────────────────────────

export function GaleriaCollage({ posicion, abrir, fotos }: { posicion: number; abrir: (i: number) => void; fotos: Contenido["fotos"] }) {
  const lista = fotos.lista;
  return (
    <Apartado id="fotos" posicion={posicion} titulo="Pequeños recuerdos" tono="acuarela">
      {fotos.texto && (
        <p className={p.collageTexto} data-revelar>
          {fotos.texto}
        </p>
      )}
      <div className={p.collage} data-testid="galeria-libro">
        <Adorno nombre="ramito" className={p.collageRamito} />
        {lista.map((f, i) => (
          <figure key={`${f.clave}-${i}`} className={p.recuerdo} data-revelar="escala" style={{ ...n(i % 4), ["--proporcion" as string]: `${f.ancho} / ${f.alto}` } as CSSProperties}>
            <button type="button" className={p.recuerdoBoton} onClick={() => abrir(i)} aria-label={`Foto ${i + 1} de ${lista.length}${f.alt || f.pie ? `: ${f.alt || f.pie}` : ""}. Ver en grande`} data-testid="foto-galeria">
              <span className={p.recuerdoFoto}>
                <Foto foto={f} tamanos="(max-width: 760px) 60vw, 360px" style={{ position: "absolute", inset: 0 }} />
              </span>
              {f.pie && <span className={p.recuerdoPie}>{f.pie}</span>}
            </button>
          </figure>
        ))}
      </div>
    </Apartado>
  );
}

// ── marco del retablo (cuenta atrás) ─────────────────────────────────────

export function MarcoRetablo({ children }: { children: ReactNode }) {
  return (
    <div className={p.marco} data-revelar="escala">
      <svg className={p.marcoLinea} viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden>
        <path d="M0.5,20 L50,0.6 L99.5,20 L99.5,99.5 L0.5,99.5 Z" vectorEffect="non-scaling-stroke" />
        <path d="M3,21.6 L50,3.4 L97,21.6 L97,97 L3,97 Z" vectorEffect="non-scaling-stroke" />
      </svg>
      <Adorno nombre="abanico" className={p.marcoAbanico} />
      <Adorno nombre="esquina" className={p.marcoEsquinaA} />
      <Adorno nombre="esquina" className={p.marcoEsquinaB} />
      <div className={p.marcoContenido}>{children}</div>
    </div>
  );
}

/** Sello de lacre azul con la flor del retablo */
export const Sello = ({ className }: { className?: string }) => <Ilustracion nombre="sello" className={`${p.sello} ${className ?? ""}`} />;

/** Abanico de pétalos azules pintado a pincel, como el del frontón del retablo (sustituye al lacre) */
export function AbanicoAzul({ className }: { className?: string }) {
  const PETALOS = [-72, -48, -24, 0, 24, 48, 72];
  return (
    <svg className={className} viewBox="0 0 120 90" aria-hidden>
      <defs>
        <linearGradient id="abanico-azul" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#3f66b3" />
          <stop offset="1" stopColor="#9fb8e0" />
        </linearGradient>
        <filter id="abanico-pincel" x="-10%" y="-10%" width="120%" height="120%">
          <feTurbulence type="fractalNoise" baseFrequency="0.08" numOctaves="2" seed="7" />
          <feDisplacementMap in="SourceGraphic" scale="2.4" />
        </filter>
      </defs>
      <ellipse cx="60" cy="62" rx="52" ry="26" fill="#fffdf8" />
      <g filter="url(#abanico-pincel)">
        {PETALOS.map((g, i) => {
          const largo = i === 3 ? 40 : i === 2 || i === 4 ? 34 : i === 1 || i === 5 ? 28 : 22;
          return <path key={g} d={`M0 0 C -7 -${largo * 0.45}, -6 -${largo * 0.85}, 0 -${largo} C 6 -${largo * 0.85}, 7 -${largo * 0.45}, 0 0 Z`} transform={`translate(60 70) rotate(${g})`} fill="url(#abanico-azul)" stroke="#2f56a6" strokeWidth="0.8" opacity="0.9" />;
        })}
        <path d="M14 72 C 30 66, 44 70, 52 72 M106 72 C 90 66, 76 70, 68 72" fill="none" stroke="#3f66b3" strokeWidth="1.6" strokeLinecap="round" opacity="0.75" />
        <circle cx="60" cy="72" r="5.5" fill="#3f66b3" />
      </g>
    </svg>
  );
}

/** Pareja andina en acuarela, homenaje a vuestras raíces */
export const ParejaAndina = () => <Ilustracion nombre="pareja" className={p.pareja} />;

export { p as piezasRetablo };
