"use client";

/**
 * Controles discretos del interior: la música (pausar, reanudar, volumen, ficha de la pista) y un
 * índice de apartados para moverse con comodidad en el móvil.
 */
import { useEffect, useId, useRef, useState } from "react";
import type { Musica } from "../musica";
import s from "./lujo.module.css";

export function ControlMusica({ musica }: { musica: Musica }) {
  const [abierto, setAbierto] = useState(false);
  const panel = useId();
  const sonando = musica.estado === "sonando";
  const etiqueta = !musica.pista ? "Música no disponible" : sonando ? "Pausar la música" : "Reproducir la música";

  return (
    <div className={s.musica} data-testid="control-musica">
      {abierto && (
        <div id={panel} className={s.musicaPanel} role="group" aria-label="Música">
          {musica.pista && (
            <p className={s.musicaFicha}>
              <span>{musica.pista.titulo}</span>
              <span>
                {musica.pista.autor} · {musica.pista.licencia}
              </span>
            </p>
          )}
          {musica.estado === "bloqueada" && <p className={s.musicaAviso}>El navegador no ha dejado que empiece sola. Pulsa ▶.</p>}
          {musica.estado === "error" && <p className={s.musicaAviso}>La música no está disponible ahora mismo.</p>}
          {musica.volumenAjustable && musica.pista && (
            <label className={s.volumen}>
              <span>Volumen</span>
              <input type="range" min={0} max={1} step={0.05} value={musica.volumen} onChange={(e) => musica.setVolumen(Number(e.target.value))} data-testid="volumen" />
            </label>
          )}
        </div>
      )}
      {/* si el navegador no dejó que empezara al abrir, se ofrece con claridad (una vez, sin tapar nada) */}
      {musica.estado === "bloqueada" && (
        <button type="button" className={s.musicaDesbloquear} onClick={() => musica.alternar()} data-testid="musica-desbloquear">
          <span aria-hidden>♪</span> Tocar para escuchar nuestra canción
        </button>
      )}
      <div className={s.musicaBarra}>
        <button type="button" className={s.musicaBoton} onClick={() => musica.alternar()} aria-label={etiqueta} title={etiqueta} disabled={!musica.pista} data-testid="musica" data-estado={musica.estado}>
          {sonando ? (
            <span className={s.ondas} aria-hidden>
              <span />
              <span />
              <span />
            </span>
          ) : (
            <span aria-hidden>▶</span>
          )}
        </button>
        <button type="button" className={s.musicaMas} aria-expanded={abierto} aria-controls={panel} onClick={() => setAbierto((v) => !v)} data-testid="musica-opciones">
          Música
        </button>
      </div>
    </div>
  );
}

export function Indice({
  secciones,
  onRepetir,
  reducido,
  reducidoSistema,
  onReducido,
  monograma,
}: {
  secciones: readonly { id: string; titulo: string }[];
  onRepetir: () => void;
  reducido: boolean;
  reducidoSistema: boolean;
  onReducido: (v: boolean) => void;
  /** Iniciales de la barra (opcional): por defecto, las de la demostración */
  monograma: string;
}) {
  const [abierto, setAbierto] = useState(false);
  const [visible, setVisible] = useState(false);
  const dialogo = useRef<HTMLDialogElement>(null);
  const tituloId = useId();

  // la barra es secundaria: no aparece mientras se lee hacia abajo; solo al volver hacia arriba
  // (lejos ya de la portada), como un marcapáginas que se ofrece cuando hace falta
  useEffect(() => {
    let ultimo = window.scrollY;
    const f = () => {
      const y = window.scrollY;
      const lejos = y > window.innerHeight * 1.2;
      if (!lejos) setVisible(false);
      else if (y < ultimo - 6) setVisible(true);
      else if (y > ultimo + 6) setVisible(false);
      ultimo = y;
    };
    window.addEventListener("scroll", f, { passive: true });
    return () => window.removeEventListener("scroll", f);
  }, []);

  useEffect(() => {
    const d = dialogo.current;
    if (!d) return;
    if (abierto && !d.open) d.showModal();
    if (!abierto && d.open) d.close();
  }, [abierto]);

  const ir = (id: string) => {
    setAbierto(false);
    const reducido = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    requestAnimationFrame(() => document.getElementById(id)?.scrollIntoView({ behavior: reducido ? "auto" : "smooth", block: "start" }));
  };

  return (
    <>
      <nav className={`${s.barra} ${visible ? s.barraVisible : ""}`} aria-label="Invitación">
        <a href="#portada" className={s.monograma} onClick={(e) => (e.preventDefault(), ir("portada"))}>
          {monograma.replace("·", " · ")}
        </a>
        <button type="button" className={s.botonIndice} onClick={() => setAbierto(true)} data-testid="abrir-indice">
          Índice
        </button>
      </nav>
      <dialog ref={dialogo} className={s.indice} aria-labelledby={tituloId} onClose={() => setAbierto(false)} data-testid="indice">
        <div className={s.indiceCabecera}>
          <p id={tituloId} className={s.indiceTitulo}>
            Índice
          </p>
          <button type="button" className={s.cerrar} onClick={() => setAbierto(false)} aria-label="Cerrar el índice">
            ×
          </button>
        </div>
        <ol className={s.indiceLista}>
          {secciones.map((x, i) => (
            <li key={x.id}>
              <button type="button" onClick={() => ir(x.id)}>
                <span className={s.indiceNumero}>{String(i + 1).padStart(2, "0")}</span>
                {x.titulo}
              </button>
            </li>
          ))}
        </ol>
        <div className={s.indiceOpciones}>
          <button
            type="button"
            className={s.botonTexto}
            onClick={() => {
              setAbierto(false);
              onRepetir();
            }}
            data-testid="repetir"
          >
            Ver de nuevo la apertura
          </button>
          <button type="button" className={s.botonTexto} aria-pressed={reducido} disabled={reducidoSistema} onClick={() => onReducido(!reducido)} data-testid="reducir">
            {reducidoSistema ? "Animaciones reducidas (ajuste del sistema)" : reducido ? "Animaciones reducidas · activarlas" : "Reducir animaciones"}
          </button>

        </div>
      </dialog>
    </>
  );
}
