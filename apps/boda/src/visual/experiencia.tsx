"use client";

/**
 * La invitación tal como la vive un invitado (y la vista previa del editor):
 *  1. El sobre 3D aprobado (sin cambios de estructura ni de apertura). Su tarjeta lleva impresa la
 *     cara inicial de la tarjeta elegida (A, B, C o D) y el lacre, vuestras iniciales.
 *  2. Al tocar el lacre empieza la música (vuestra canción o la del catálogo), si la hay.
 *  3. La cámara se acerca a la tarjeta; en ese instante la tarjeta de la página (la misma composición)
 *     la releva exactamente en el mismo sitio y tamaño, la mesa se desvanece y la tarjeta se desliza
 *     hasta su sitio en la portada. Es la misma pieza de principio a fin: nada «salta».
 *  4. El interior con los apartados visibles, el índice, la música continua y el formulario.
 * YouTube: nunca suena solo ni de fondo; el reproductor oficial se abre visible cuando se pide.
 */
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { SECCIONES, apartadosVisibles, estaActivo, estadoApartado, fechaLarga, type Contenido } from "@/contenido/modelo";
import { ControlMusica, Indice } from "./interior/controles";
import { Interior, TITULO_INDICE, listaPagina } from "./interior/interior";
import d from "./interior/lujo.module.css";
import v from "./interior/v2.module.css";
import { useMusica, type PistaMusica } from "./musica";
import { useMovimientoReducido, useRevelar, useVisor } from "./piezas";
import type { Sobre3D } from "./sobre3d/escena";
import { caraTerminada } from "./tarjetas/cara3d";
import { PAPELES, monograma, personalizacionDe, type Personalizacion } from "./tarjetas/estado";
import { TARJETAS } from "./tarjetas/tarjetas";
import { RetabloVivo, type ControlRetablo } from "./tarjetas/retablo";
import r from "./tarjetas/retablo.module.css";
import { TemaRetablo } from "./interior/tema";
import tr from "./interior/retablo/lujo.module.css";
import { FUENTES } from "./tarjetas/fuentes";
import s from "./experiencia.module.css";

type Etapa = "sobre" | "tarjeta" | "interior";
/** Lo que tarda la tarjeta 3D en viajar hasta su sitio en la portada */
const VIAJE_MS = 2200;
/** Relevo: la tarjeta de la página aparece encima de la 3D y la mesa se funde con la portada */
const RELEVO_MS = 1500;

/** La pista de música ambiental según lo elegido en el editor (YouTube no es música ambiental) */
export function pistaDe(c: Contenido): PistaMusica | null {
  const m = c.musica;
  if (m.modo === "propia" && m.propia)
    return { src: `/archivos/${m.propia.clave}`, titulo: m.propia.titulo || "Nuestra canción", autor: m.propia.autor, licencia: "Uso autorizado por los novios", inicio: m.propia.inicio };
  if (m.modo === "catalogo")
    return {
      src: "/musica/air-bach.ogg",
      tipo: "audio/ogg",
      alternativa: { src: "/musica/air-bach.mp3", tipo: "audio/mpeg" },
      titulo: "Air (Suite orquestal n.º 3, BWV 1068)",
      autor: "J. S. Bach · United States Air Force Band",
      licencia: "Dominio público",
    };
  return null;
}

/** El papel de cada tarjeta: al terminar su animación, la mesa toma este color y la tarjeta se funde con la página */
function papelDe(p: Personalizacion) {
  if (p.tarjeta === "C") return PAPELES.find((x) => x.id === p.papel)?.color ?? "#e9d6cf";
  if (p.tarjeta === "E") return "#f3eee6";
  return p.tarjeta === "B" ? "#f3eee4" : p.tarjeta === "A" ? "#f5efe6" : "#f4efe6";
}

/** Oro de cada acabado (sombra, cuerpo, brillo) y un tono legible sobre papel */
const ORO: Record<Personalizacion["acabado"], [string, string, string, string]> = {
  champan: ["#8a6a36", "#c9a96e", "#ecdcb2", "#83632f"],
  oroRosa: ["#87554a", "#c99686", "#efcfc2", "#87554a"],
  plata: ["#6f7275", "#b4b8bc", "#e4e6e8", "#5f6265"],
  oroViejo: ["#6b4f22", "#b08c4c", "#e2c98e", "#6b4f22"],
};

/** Variables de diseño del interior: la letra de los novios en los titulares y el oro del acabado */
function estiloRaiz(p: Personalizacion): React.CSSProperties {
  const n = FUENTES[p.fuenteNombres];
  const caligrafia = n.tipo === "caligrafia";
  const [o1, o2, o3, ot] = ORO[p.acabado];
  return {
    ["--fuente-titulos" as string]: caligrafia ? n.familia : "var(--serif)",
    ["--titulo-estilo" as string]: caligrafia ? "normal" : "italic",
    ["--titulo-escala" as string]: caligrafia ? Math.min(1.35, n.escala * 1.12) : 1,
    ["--tinta-novios" as string]: p.tinta,
    ["--oro-1" as string]: o1,
    ["--oro-2" as string]: o2,
    ["--oro-3" as string]: o3,
    ["--oro-texto" as string]: ot,
  };
}

/** Monograma de la barra: «B · A», o el que hayan escrito los novios tal cual (p. ej. «B&A») */
function monogramaBarra(p: Personalizacion) {
  const m = monograma(p);
  return /^[A-Za-zÁÉÍÓÚÑáéíóúñ]{2}$/.test(m) ? [...m].join("·") : m;
}

/**
 * Portada: la tarjeta como pieza protagonista sobre papel claro con luz de mañana. La tarjeta 3D viaja
 * hasta ESTE hueco (mismo sitio y tamaño) y la de la página aparece encima con un fundido: es la misma
 * pieza, no se mueve ni cambia de tamaño. La D llega cerrada (como en 3D) y se abre aquí.
 * Al bajar, la tarjeta se aleja despacio y se desvanece mientras el interior sube por encima.
 */
function Portada({ p, etapa, titulo, hueco, papel }: { p: Personalizacion; papel?: string | null; etapa: Etapa; titulo: React.RefObject<HTMLHeadingElement | null>; hueco: React.RefObject<HTMLDivElement | null> }) {
  const Tarjeta = TARJETAS[p.tarjeta];
  return (
    <header id="portada" className={`${d.portada} ${s.portada}`} style={{ ["--papel" as string]: papel ?? papelDe(p) } as React.CSSProperties} data-testid="portada" data-tarjeta-portada={p.tarjeta}>
      <h1 ref={titulo} tabIndex={-1} className={v.soloLectores}>
        {p.nombreA} y {p.nombreB}. {fechaLarga(p.fecha)}
        {p.lugar ? `, ${p.lugar}` : ""}
      </h1>
      <div ref={hueco} className={s.hueco} data-relevo={etapa === "tarjeta" ? "" : undefined}>
        <div className={s.flota}>{etapa !== "sobre" && <Tarjeta p={p} modo={p.tarjeta === "D" ? "animar" : "final"} entrada={false} />}</div>
      </div>
      <p className={s.desliza} aria-hidden>
        Desliza
      </p>
    </header>
  );
}

export function Experiencia({ c, rsvp, barra, previa = false }: { c: Contenido; rsvp: ReactNode; barra?: ReactNode; /** vista previa de los novios: se marcan los apartados pendientes */ previa?: boolean }) {
  const p = useMemo(() => personalizacionDe(c), [c]);
  const pista = useMemo(() => pistaDe(c), [c]);
  const musica = useMusica(pista, c.musica.volumen);
  const visibles = useMemo(() => apartadosVisibles(c), [c]);
  const pendientes = useMemo(() => (previa ? SECCIONES.filter((id) => estaActivo(c, id) && !estadoApartado(c, id).completo) : undefined), [c, previa]);
  const sistemaReducido = useMovimientoReducido();
  const [reducidoManual, setReducidoManual] = useState(false);
  const reducido = sistemaReducido || reducidoManual;
  const [etapa, setEtapa] = useState<Etapa>("sobre");
  const [fase, setFase] = useState<string>("cargando");
  const [sinWebGL, setSinWebGL] = useState(false);
  const [vuelta, setVuelta] = useState(0);
  const lienzo = useRef<HTMLCanvasElement>(null);
  const sobre = useRef<Sobre3D | null>(null);
  const raiz = useRef<HTMLDivElement>(null);
  const hueco = useRef<HTMLDivElement>(null);
  const titulo = useRef<HTMLHeadingElement>(null);
  const visor = useVisor(c.fotos.lista);
  // tarjeta E: en lugar del sobre, el retablo cerrado; al abrirse viaja a la portada
  const esRetablo = p.tarjeta === "E";
  const retablo = useRef<ControlRetablo>(null);
  const escenaRetablo = useRef<HTMLDivElement>(null);
  useRevelar(raiz, etapa === "interior", `${vuelta}|${visibles.join(",")}`);

  const pSobre = useRef(p);
  pSobre.current = p;
  const toque = useRef(musica.iniciarConGesto);
  toque.current = musica.iniciarConGesto;

  const reducidoRef = useRef(reducido);
  reducidoRef.current = reducido;
  const llegar = useCallback(() => {
    setEtapa("interior");
    requestAnimationFrame(() => titulo.current?.focus({ preventScroll: true }));
  }, []);
  // relevo: la tarjeta 3D ya está en el sitio de la portada; la de la página aparece encima
  const entrar = useCallback(() => {
    if (reducidoRef.current) return llegar();
    setEtapa((e) => (e === "sobre" ? "tarjeta" : e));
  }, [llegar]);
  useEffect(() => {
    if (etapa !== "tarjeta") return;
    const t = window.setTimeout(llegar, RELEVO_MS);
    return () => window.clearTimeout(t);
  }, [etapa, llegar]);

  // siempre desde el principio: el navegador no debe devolver una posición anterior de la página
  useEffect(() => {
    if ("scrollRestoration" in window.history) window.history.scrollRestoration = "manual";
    window.scrollTo(0, 0);
  }, []);

  // ── escena 3D aprobada, con la cara de la tarjeta elegida ──
  // sigue viva durante el relevo (debajo de la tarjeta de la página) y se libera al llegar a la portada
  const enEscena = etapa !== "interior" && !esRetablo;
  useEffect(() => {
    if (esRetablo && etapa === "sobre") setFase("cerrado");
  }, [esRetablo, etapa, vuelta]);
  useEffect(() => {
    if (!enEscena) return;
    let vivo = true;
    let instancia: Sobre3D | null = null;
    (async () => {
      const prueba = document.createElement("canvas");
      if (!prueba.getContext("webgl2") && !prueba.getContext("webgl")) {
        setSinWebGL(true);
        return;
      }
      const { crearSobre3D } = await import("./sobre3d/escena");
      if (!vivo || !lienzo.current) return;
      const modesto = window.innerWidth < 700 || ((navigator as Navigator & { deviceMemory?: number }).deviceMemory ?? 8) <= 4;
      const q = pSobre.current;
      try {
        instancia = await crearSobre3D(lienzo.current, {
          textos: { antes: q.frase, nombreA: q.nombreA, nombreB: q.nombreB, fecha: fechaLarga(q.fecha), lugar: q.lugar },
          iniciales: monograma(q),
          cara: () => caraTerminada(q),
          calidad: modesto ? "media" : "alta",
          onToque: () => toque.current(),
          onFase: (f) => {
            if (!vivo) return;
            setFase(f);
            if (f === "abierto")
              window.setTimeout(() => {
                if (!vivo) return;
                // la tarjeta viaja exactamente al hueco de la portada (a la vista detrás de la capa)
                const r = hueco.current?.getBoundingClientRect();
                if (!r || r.width === 0) return entrar();
                void instancia?.llevarA({ x: r.left, y: r.top, w: r.width, h: r.height }, VIAJE_MS).then(() => vivo && entrar());
              }, 250);
          },
        });
        if (!vivo) instancia.destruir();
        else sobre.current = instancia;
      } catch {
        if (vivo) setSinWebGL(true);
      }
    })();
    return () => {
      vivo = false;
      instancia?.destruir();
      sobre.current = null;
    };
  }, [enEscena, vuelta, entrar]);

  useEffect(() => {
    const html = document.documentElement;
    html.style.overflow = etapa === "interior" ? "" : "hidden";
    if (etapa === "sobre") window.scrollTo(0, 0);
    return () => {
      html.style.overflow = "";
    };
  }, [etapa]);

  useEffect(() => {
    if (etapa === "interior") return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") saltar();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  async function abrirRetablo() {
    if (fase !== "cerrado") return;
    toque.current();
    setFase("abriendo");
    await retablo.current?.abrir();
    if (reducidoRef.current) return llegar();
    setFase("abierto");
    // el retablo abierto viaja exactamente al hueco de la portada
    const el = escenaRetablo.current;
    const a = el?.getBoundingClientRect();
    const b = hueco.current?.getBoundingClientRect();
    if (el && a && b && a.width > 0 && b.width > 0) {
      const k = b.width / a.width;
      await el
        .animate([{ transform: "none" }, { transform: `translate(${b.left - a.left}px, ${b.top - a.top}px) scale(${k})` }], { duration: 1300, easing: "cubic-bezier(.5,0,.25,1)", fill: "forwards" })
        .finished.catch(() => undefined);
    }
    entrar();
  }

  function abrirConBoton() {
    if (fase !== "cerrado") return;
    if (esRetablo) return void abrirRetablo();
    sobre.current?.abrir();
  }

  function saltar() {
    if (etapa === "interior") return;
    if (etapa === "sobre" && (fase === "cerrado" || fase === "cargando")) toque.current();
    llegar();
  }

  function repetir() {
    window.scrollTo(0, 0);
    setFase("cargando");
    setVuelta((x) => x + 1);
    setEtapa("sobre");
  }

  const cerrado = fase === "cerrado";
  const juntos = `${c.novios.nombreA} & ${c.novios.nombreB}`;
  const oculto = etapa !== "interior";

  return (
    <TemaRetablo.Provider value={esRetablo}>
    <div ref={raiz} className={`${d.raiz} ${esRetablo ? tr.raiz : ""} ${reducido ? d.reducido : ""}`} style={estiloRaiz(p)} data-etapa={etapa} data-reducido={reducido ? "" : undefined} data-testid="invitacion">
      {musica.elemento}
      {barra}

      <div className={d.invitacion} inert={oculto ? true : undefined} aria-hidden={oculto ? true : undefined}>
        <Interior key={vuelta} c={c} visibles={visibles} abrirFoto={visor.abrir} portada={<Portada p={p} etapa={etapa} titulo={titulo} hueco={hueco} />} rsvp={rsvp} pendientes={pendientes} />
      </div>

      {oculto && (
        <div className={`${d.capaSobre} ${etapa === "tarjeta" ? s.capaSeVa : ""}`} role="dialog" aria-modal="true" aria-label={`Invitación de boda de ${juntos}`} data-testid="capa-sobre">
          {esRetablo ? (
            <div key={vuelta} className={r.capa} data-testid="retablo" data-fase={fase}>
              <div ref={escenaRetablo} className={r.escena}>
                <RetabloVivo p={p} abierto={false} control={retablo} conBoton onToque={() => void abrirRetablo()} />
              </div>
            </div>
          ) : !sinWebGL ? (
            <canvas key={vuelta} ref={lienzo} className={d.lienzo} data-testid="lienzo-3d" data-fase={fase} role="img" aria-label="Un sobre de algodón cerrado con un lacre de cera azul, sobre una mesa de lino" />
          ) : (
            <div className={d.sinWebGL}>
              <p>Tu navegador no puede mostrar el sobre en 3D.</p>
              <button type="button" className={d.botonPrincipal} onClick={() => (toque.current(), entrar())}>
                Abrir la invitación
              </button>
            </div>
          )}
          {fase === "cargando" && !sinWebGL && !esRetablo && (
            <p className={d.cargando} role="status">
              Preparando la invitación…
            </p>
          )}
          <div className={d.pieSobre} data-oculto={!cerrado || etapa !== "sobre" ? "" : undefined}>
            <p className={d.pista}>{esRetablo ? "Toca la manija para abrir" : "Toca el lacre para abrir"}</p>
            <div className={d.accionesSobre}>
              <button type="button" className={d.botonPrincipal} onClick={abrirConBoton} disabled={!cerrado} data-testid="abrir">
                Abrir
              </button>
              {pista && (
                <button type="button" className={d.botonTexto} aria-pressed={!musica.conMusica} onClick={() => musica.setConMusica(!musica.conMusica)} data-testid="sin-musica">
                  {musica.conMusica ? "Entrar sin música" : "Sin música · activarla"}
                </button>
              )}
            </div>
          </div>
          <button type="button" className={d.saltar} onClick={saltar} data-testid="saltar">
            Saltar
          </button>
        </div>
      )}


      {etapa === "interior" && (
        <>
          <Indice
            secciones={[
              ...listaPagina(c, visibles).map((id) => ({ id, titulo: id === "ceremonia" && visibles.includes("banquete") ? "Ceremonia y celebración" : TITULO_INDICE[id] })),
              ...(c.musica.modo === "youtube" && c.musica.youtube ? [{ id: "cancion", titulo: "Nuestra canción" }] : []),
            ]}
            onRepetir={repetir}
            reducido={reducido}
            reducidoSistema={sistemaReducido}
            onReducido={setReducidoManual}
            monograma={monogramaBarra(p)}
          />
          {pista && <ControlMusica musica={musica} />}
        </>
      )}
      {visor.visor}
    </div>
    </TemaRetablo.Provider>
  );
}
