"use client";

/**
 * Piezas compartidas (adaptadas de los prototipos aprobados): cuenta atrás con el motor real,
 * fotografía subida por los novios con su encuadre, visor a pantalla completa y apariciones.
 */
import { countdownState, msToNextSecond, type CountdownState } from "@inv/template-engine";
import { useCallback, useEffect, useId, useRef, useState, type CSSProperties, type RefObject } from "react";
import type { RefFoto } from "@/contenido/modelo";
import s from "./comun.module.css";

// ── cuenta atrás ────────────────────────────────────────────────────────

/** Estado de la cuenta atrás, actualizado cada segundo. `null` hasta montar (sin desajustes de hidratación). */
export function useCuentaAtras(evento: { date: string; time: string; timezone: string }): CountdownState | null {
  const [ahora, setAhora] = useState<number | null>(null);
  useEffect(() => {
    let t: ReturnType<typeof setTimeout> | undefined;
    const tic = () => {
      const n = new Date();
      setAhora(n.getTime());
      t = setTimeout(tic, msToNextSecond(n));
    };
    const visible = () => {
      if (document.visibilityState === "hidden") {
        if (t) clearTimeout(t);
        t = undefined;
      } else if (!t) tic();
    };
    tic();
    document.addEventListener("visibilitychange", visible);
    return () => {
      if (t) clearTimeout(t);
      document.removeEventListener("visibilitychange", visible);
    };
  }, []);
  return ahora === null ? null : countdownState({ event: evento, ceremony: { time: evento.time } }, new Date(ahora));
}

export const dos = (n: number) => String(n).padStart(2, "0");

export function fraseCuentaAtras(e: CountdownState | null): string {
  if (!e) return "";
  if (e.kind === "future") return `Faltan ${e.days} días, ${e.hours} horas y ${e.minutes} minutos para la boda`;
  if (e.kind === "today") return "¡Hoy es el gran día!";
  if (e.kind === "past") return "¡Gracias por acompañarnos!";
  return "Fecha por confirmar";
}

// ── fotografía subida ───────────────────────────────────────────────────

export const urlFoto = (f: RefFoto, ancho: 400 | 800 | 1600) => `/archivos/${f.clave}-${ancho}.webp`;

/**
 * Foto de los novios, recortada según su punto de interés y acercamiento. Versiones de 800 y
 * 1600 px: el navegador elige según la pantalla. `completa` la muestra entera (visor).
 */
export function Foto({ foto, className, style, completa = false, tamanos = "(max-width: 640px) 92vw, 560px", prioridad = false }: { foto: RefFoto; className?: string; style?: CSSProperties; completa?: boolean; tamanos?: string; prioridad?: boolean }) {
  const [cargada, setCargada] = useState(false);
  const grande = foto.ancho >= 1600 || foto.alto >= 1600;
  return (
    <div className={`${s.foto} ${className ?? ""}`} style={{ ["--eu-foto-base" as string]: "#e6ddd0", ...style }} data-foto={foto.clave}>
      <div className={s.fotoLuz} aria-hidden />
      {/* eslint-disable-next-line @next/next/no-img-element -- archivos ya optimizados al subirlos (800/1600 px, WebP) */}
      <img
        className={`${s.fotoImagen} ${completa ? s.fotoCompleta : ""} ${cargada ? s.fotoCargada : ""}`}
        src={urlFoto(foto, 800)}
        srcSet={grande ? `${urlFoto(foto, 800)} 800w, ${urlFoto(foto, 1600)} 1600w` : undefined}
        sizes={grande ? tamanos : undefined}
        width={foto.ancho}
        height={foto.alto}
        alt={foto.alt}
        loading={prioridad ? "eager" : "lazy"}
        decoding="async"
        draggable={false}
        style={completa ? undefined : { objectPosition: `${foto.x}% ${foto.y}%`, transform: foto.zoom > 1 ? `scale(${foto.zoom})` : undefined, transformOrigin: `${foto.x}% ${foto.y}%` }}
        ref={(el) => {
          if (el?.complete && el.naturalWidth > 0) setCargada(true);
        }}
        onLoad={() => setCargada(true)}
      />
    </div>
  );
}

// ── visor a pantalla completa ───────────────────────────────────────────

export function useVisor(fotos: RefFoto[]) {
  const [indice, setIndice] = useState<number | null>(null);
  return {
    indice,
    abrir: (i: number) => setIndice(i),
    cerrar: () => setIndice(null),
    visor: indice === null || fotos.length === 0 ? null : <Visor fotos={fotos} inicial={Math.min(indice, fotos.length - 1)} onCerrar={() => setIndice(null)} />,
  };
}

function Visor({ fotos, inicial, onCerrar }: { fotos: RefFoto[]; inicial: number; onCerrar: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  const [i, setI] = useState(inicial);
  const tituloId = useId();
  const inicioX = useRef<number | null>(null);
  const total = fotos.length;
  const mover = useCallback((d: number) => setI((v) => (v + d + total) % total), [total]);

  useEffect(() => {
    const d = ref.current;
    if (d && !d.open) d.showModal();
  }, []);

  const foto = fotos[i]!;
  return (
    <dialog
      ref={ref}
      className={s.visor}
      aria-labelledby={tituloId}
      onClose={onCerrar}
      onKeyDown={(e) => {
        if (e.key === "ArrowRight") mover(1);
        if (e.key === "ArrowLeft") mover(-1);
      }}
      data-testid="visor"
    >
      <div
        className={s.visorInterior}
        onPointerDown={(e) => (inicioX.current = e.clientX)}
        onPointerUp={(e) => {
          if (inicioX.current === null) return;
          const dx = e.clientX - inicioX.current;
          inicioX.current = null;
          if (Math.abs(dx) > 50) mover(dx < 0 ? 1 : -1);
        }}
      >
        <div className={s.visorBarra}>
          <span id={tituloId}>
            Foto {i + 1} de {total}
          </span>
          <button type="button" className={s.visorBoton} onClick={() => ref.current?.close()} aria-label="Cerrar el visor" autoFocus>
            ✕
          </button>
        </div>
        <div className={s.visorFoto}>
          <Foto foto={foto} completa tamanos="(max-width: 900px) 100vw, 900px" style={{ borderRadius: 8 }} />
        </div>
        <div className={s.visorPie}>
          {total > 1 && (
            <button type="button" className={s.visorBoton} onClick={() => mover(-1)} aria-label="Foto anterior">
              ←
            </button>
          )}
          <p style={{ margin: 0, textAlign: "center", flex: 1 }}>{foto.pie}</p>
          {total > 1 && (
            <button type="button" className={s.visorBoton} onClick={() => mover(1)} aria-label="Foto siguiente">
              →
            </button>
          )}
        </div>
      </div>
    </dialog>
  );
}

// ── apariciones al desplazarse ──────────────────────────────────────────

/**
 * Marca la raíz con `data-js` (sin JavaScript todo se ve) y revela los elementos con
 * `data-revelar` cuando entran en pantalla. Una sola vez por elemento.
 */
export function useRevelar(raiz: RefObject<HTMLElement | null>, activo: boolean, clave = "") {
  useEffect(() => {
    const el = raiz.current;
    if (!el || !activo) return;
    el.setAttribute("data-js", "");
    const io = new IntersectionObserver(
      (entradas) => {
        for (const e of entradas) {
          if (e.isIntersecting) {
            e.target.setAttribute("data-visible", "");
            io.unobserve(e.target);
          }
        }
      },
      { rootMargin: "0px 0px -12% 0px", threshold: 0.12 },
    );
    const vigilar = () => el.querySelectorAll("[data-revelar]:not([data-visible])").forEach((n) => io.observe(n));
    vigilar();
    // lo que aparece más tarde (contenido que cambia, apartados nuevos) también se vigila
    const mo = new MutationObserver(vigilar);
    mo.observe(el, { childList: true, subtree: true });
    // red de seguridad: lo que ya ha quedado por encima de la pantalla se muestra siempre
    const repaso = () =>
      el.querySelectorAll<HTMLElement>("[data-revelar]:not([data-visible])").forEach((n) => {
        if (n.getBoundingClientRect().top < window.innerHeight * 0.9) n.setAttribute("data-visible", "");
      });
    let espera = 0;
    const alDesplazar = () => {
      window.clearTimeout(espera);
      espera = window.setTimeout(repaso, 250);
    };
    window.addEventListener("scroll", alDesplazar, { passive: true });
    return () => {
      io.disconnect();
      mo.disconnect();
      window.removeEventListener("scroll", alDesplazar);
      window.clearTimeout(espera);
    };
  }, [raiz, activo, clave]);
}

/** Preferencia de movimiento reducido del sistema. */
export function useMovimientoReducido(): boolean {
  const [r, setR] = useState(false);
  useEffect(() => {
    const m = window.matchMedia("(prefers-reduced-motion: reduce)");
    setR(m.matches);
    const f = () => setR(m.matches);
    m.addEventListener("change", f);
    return () => m.removeEventListener("change", f);
  }, []);
  return r;
}
