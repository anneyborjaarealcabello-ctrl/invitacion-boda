"use client";

import { useState } from "react";
import { fechaLarga, type Contenido, type RefFoto } from "@/contenido/modelo";
import { Foto } from "../piezas";
import { personalizacionDe } from "../tarjetas/estado";
import { estiloConector, estiloNombres } from "../tarjetas/tipografia";
import { Ajustado } from "../tarjetas/tipografia";
import s from "./primer-plano.module.css";

/** La foto del primer plano: la principal; si no hay, la primera de la galería o de la historia */
export function fotoPrincipal(c: Contenido): RefFoto | null {
  return c.portada ?? c.fotos.lista[0] ?? c.historia.capitulos.find((x) => x.foto)?.foto ?? c.diseno.foto ?? null;
}

/**
 * El primer momento del interior: la foto de los novios a pantalla completa con un avance de
 * cámara lento, y sus nombres en la letra elegida. Solo usa datos reales (nombres, fecha, lugar).
 */
export function PrimerPlano({ c, foto }: { c: Contenido; foto: RefFoto }) {
  const p = { ...personalizacionDe(c), tinta: "#fbf7f0", tamano: Math.min(1.15, personalizacionDe(c).tamano * 1.05) };
  return (
    <section className={s.primerPlano} data-revelar="plano" aria-label={`${c.novios.nombreA} y ${c.novios.nombreB}`} data-testid="primer-plano">
      <div className={s.foto}>
        <Foto foto={foto} tamanos="100vw" style={{ position: "absolute", inset: 0 }} />
      </div>
      <div className={s.velo} aria-hidden />
      <div className={s.textos}>
        {c.diseno.frase && (
          <p className={s.antes} style={{ ["--n" as string]: 0 }}>
            {c.diseno.frase}
          </p>
        )}
        <p className={s.nombres} style={{ ["--n" as string]: 1 }} aria-hidden>
          <Ajustado clave={`pp|${p.nombreA}|${p.nombreB}|${p.fuenteNombres}`} style={{ ...estiloNombres(p, 13), color: "#fbf7f0", textAlign: "center" }} ancho={0.94}>
            {p.nombreA}
            <span style={{ ...estiloConector(p, 13), color: "#fbf7f0", margin: "0 0.3em" }}>{p.conector}</span>
            {p.nombreB}
          </Ajustado>
        </p>
        <p className={s.dato} style={{ ["--n" as string]: 2 }}>
          {fechaLarga(c.fecha.dia)}
        </p>
        {c.novios.lugar && (
          <p className={s.lugar} style={{ ["--n" as string]: 3 }}>
            {c.novios.lugar}
          </p>
        )}
      </div>
    </section>
  );
}

/**
 * «Nuestra canción» con YouTube: una pieza de la página (no una ventana encima). El reproductor
 * oficial solo se carga si el invitado lo pide, y se ve; no suena solo ni de fondo.
 */
export function CancionYoutube({ id, titulo }: { id: string; titulo: string }) {
  const [abierto, setAbierto] = useState(false);
  return (
    <div className={s.cancion} data-revelar data-testid="cancion-youtube">
      {abierto ? (
        <iframe
          className={s.marco}
          src={`https://www.youtube-nocookie.com/embed/${id}?rel=0&playsinline=1&autoplay=1`}
          title={titulo || "Nuestra canción en YouTube"}
          allow="autoplay; encrypted-media; picture-in-picture"
          allowFullScreen
          referrerPolicy="strict-origin-when-cross-origin"
        />
      ) : (
        <div className={s.disco}>
          <div className={s.discoInterior}>
            <span className={s.nota} aria-hidden>
              ♪
            </span>
            {titulo && <p className={s.tituloCancion}>{titulo}</p>}
            <button type="button" className={s.escuchar} onClick={() => setAbierto(true)} data-testid="escuchar-youtube">
              Escuchar en YouTube
            </button>
          </div>
        </div>
      )}
      <p className={s.aviso}>Se reproduce con el reproductor oficial de YouTube.</p>
    </div>
  );
}
