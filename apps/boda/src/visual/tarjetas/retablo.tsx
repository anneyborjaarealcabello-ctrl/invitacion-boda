"use client";

/**
 * Tarjeta E · Retablo (inspirado en los retablos ayacuchanos). La pieza es una IMAGEN del retablo
 * cerrado que eligen los novios (o la de ejemplo): el código no lo dibuja, lo recorta. Con tres marcas
 * (el rectángulo de las puertas, la junta y la manija) funciona con cualquier retablo:
 *  1. Se toca la manija: gira y las hojas ceden un instante.
 *  2. Las dos puertas (recortes de la imagen) se abren hacia los lados en 3D, con canto, dorso y
 *     sombra; la luz entra en la caja y aparecen la foto, los nombres y la fecha (texto real, con la
 *     letra y la tinta elegidas en el editor).
 * En la invitación sustituye al sobre: el retablo cerrado ocupa la pantalla y, abierto, viaja a la
 * portada. Lo de dentro (apartados, música, confirmación…) es el mismo que con las otras tarjetas.
 */
import { useEffect, useId, useImperativeHandle, useRef, useState, type CSSProperties, type Ref } from "react";
import type { Retablo } from "@/contenido/modelo";
import { fotogramasResorte, mezcla } from "../fisica";
import { urlFoto } from "../piezas";
import { fechaCorta, fechaLarga, type Personalizacion } from "./estado";
import { Ajustado, estiloNombres, estiloTexto } from "./tipografia";
import s from "./retablo.module.css";

/** Rectángulo en % de la imagen */
interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}
interface Imagen {
  src: string;
  ancho: number;
  alto: number;
}
export interface ArteRetablo {
  cerrado: Imagen;
  puertas: Rect;
  junta: number;
  manija: { x: number; y: number; r: number };
  /** Cara interior de cada puerta, recortada de una imagen del retablo abierto (solo el ejemplo) */
  dorsos?: { imagen: Imagen; izq: Rect; der: Rect };
}

/** El retablo de ejemplo (imagen aportada por los novios, recortada cerrada y abierta) */
const EJEMPLO: Omit<ArteRetablo, "puertas" | "junta" | "manija"> = {
  cerrado: { src: "/retablo/ejemplo-cerrado.webp", ancho: 620, alto: 880 },
  dorsos: {
    imagen: { src: "/retablo/ejemplo-abierto.webp", ancho: 836, alto: 710 },
    izq: { x: 3.3, y: 4.2, w: 18, h: 91.5 },
    der: { x: 78, y: 3.5, w: 18.7, h: 93.7 },
  },
};

/** La imagen y las marcas guardadas → lo que se pinta (sin imagen propia, el ejemplo) */
export function arteDe(r: Retablo): ArteRetablo {
  if (!r.imagen) return { ...EJEMPLO, puertas: r.puertas, junta: r.junta, manija: r.manija };
  const grande = r.imagen.ancho >= 1000 || r.imagen.alto >= 1000;
  return { cerrado: { src: urlFoto(r.imagen, grande ? 1600 : 800), ancho: r.imagen.ancho, alto: r.imagen.alto }, puertas: r.puertas, junta: r.junta, manija: r.manija };
}

/**
 * Color del fondo sobre el que está fotografiado el retablo (media de las cuatro esquinas): la página
 * toma ese color para que la imagen no se vea como un recuadro.
 */
export function useColorFondo(src: string | null) {
  const [color, setColor] = useState<string | null>(null);
  useEffect(() => {
    if (!src) return setColor(null);
    let vivo = true;
    const img = new Image();
    img.onload = () => {
      try {
        const c = document.createElement("canvas");
        c.width = 16;
        c.height = 16;
        const x = c.getContext("2d");
        if (!x) return;
        x.drawImage(img, 0, 0, 16, 16);
        // media del borde (un anillo un poco hacia dentro): el tono de la pared junto a la pieza
        const d = x.getImageData(0, 0, 16, 16).data;
        const suma = [0, 0, 0];
        let n = 0;
        for (let py = 1; py < 15; py++)
          for (let px = 1; px < 15; px++) {
            if (px > 1 && px < 14 && py > 1 && py < 14) continue;
            for (let i = 0; i < 3; i++) suma[i]! += d[(py * 16 + px) * 4 + i]!;
            n++;
          }
        if (vivo) setColor(`rgb(${suma.map((v) => Math.round(v / n)).join(",")})`);
      } catch {
        // imagen sin permiso de lectura: se queda el papel por defecto
      }
    };
    img.src = src;
    return () => {
      vivo = false;
    };
  }, [src]);
  return color;
}

/**
 * La misma imagen del retablo sin la pared: desde los bordes se vuelven transparentes los píxeles del
 * color de la pared (relleno por contigüidad, así la madera clara de dentro no se toca), con un borde
 * suave. Mientras se calcula, o si no se puede, se usa la imagen tal cual.
 */
function useSinPared(src: string) {
  const [url, setUrl] = useState<string | null>(null);
  useEffect(() => {
    let vivo = true;
    let creada: string | null = null;
    setUrl(null);
    const img = new Image();
    img.onload = () => {
      try {
        const escala = Math.min(1, 1100 / Math.max(img.naturalWidth, img.naturalHeight));
        const w = Math.round(img.naturalWidth * escala);
        const h = Math.round(img.naturalHeight * escala);
        const c = document.createElement("canvas");
        c.width = w;
        c.height = h;
        const x = c.getContext("2d", { willReadFrequently: true });
        if (!x) return;
        x.drawImage(img, 0, 0, w, h);
        const datos = x.getImageData(0, 0, w, h);
        const d = datos.data;
        // color de la pared: media del borde
        const pared = [0, 0, 0];
        let n = 0;
        const sumar = (i: number) => {
          for (let k = 0; k < 3; k++) pared[k]! += d[i * 4 + k]!;
          n++;
        };
        for (let px = 0; px < w; px++) {
          sumar(px);
          sumar((h - 1) * w + px);
        }
        for (let py = 0; py < h; py++) {
          sumar(py * w);
          sumar(py * w + w - 1);
        }
        for (let k = 0; k < 3; k++) pared[k]! /= n;
        // la pared no es de un solo tono (luz, viñeta): se avanza de un píxel a su vecino si se parecen
        // entre sí (LOCAL) y no se alejan demasiado del tono medio de la pared (GLOBAL)
        const aPared = (i: number) => Math.hypot(d[i * 4]! - pared[0]!, d[i * 4 + 1]! - pared[1]!, d[i * 4 + 2]! - pared[2]!);
        const entre = (i: number, j: number) => Math.hypot(d[i * 4]! - d[j * 4]!, d[i * 4 + 1]! - d[j * 4 + 1]!, d[i * 4 + 2]! - d[j * 4 + 2]!);
        const LOCAL = 13;
        const GLOBAL = 85;
        const fondo = new Uint8Array(w * h);
        const pila: number[] = [];
        const semilla = (i: number) => {
          if (!fondo[i] && aPared(i) < GLOBAL) {
            fondo[i] = 1;
            pila.push(i);
          }
        };
        for (let px = 0; px < w; px++) {
          semilla(px);
          semilla((h - 1) * w + px);
        }
        for (let py = 0; py < h; py++) {
          semilla(py * w);
          semilla(py * w + w - 1);
        }
        const vecino = (i: number, j: number) => {
          if (!fondo[j] && entre(i, j) < LOCAL && aPared(j) < GLOBAL) {
            fondo[j] = 1;
            pila.push(j);
          }
        };
        while (pila.length) {
          const i = pila.pop()!;
          const px = i % w;
          if (px > 0) vecino(i, i - 1);
          if (px < w - 1) vecino(i, i + 1);
          if (i >= w) vecino(i, i - w);
          if (i < w * (h - 1)) vecino(i, i + w);
        }
        // transparencia con borde suave: cada píxel según cuánta pared tiene alrededor (radio 2)
        for (let py = 0; py < h; py++)
          for (let px = 0; px < w; px++) {
            const i = py * w + px;
            let total = 0;
            let n2 = 0;
            for (let dy = -2; dy <= 2; dy++)
              for (let dx = -2; dx <= 2; dx++) {
                const yy = py + dy;
                const xx = px + dx;
                if (yy < 0 || yy >= h || xx < 0 || xx >= w) continue;
                total += fondo[yy * w + xx]!;
                n2++;
              }
            if (total) d[i * 4 + 3] = Math.round(255 * (1 - total / n2));
          }
        x.putImageData(datos, 0, 0);
        c.toBlob((b) => {
          if (!b || !vivo) return;
          creada = URL.createObjectURL(b);
          setUrl(creada);
        }, "image/png");
      } catch {
        // imagen sin permiso de lectura: se queda la original
      }
    };
    img.src = src;
    return () => {
      vivo = false;
      if (creada) URL.revokeObjectURL(creada);
    };
  }, [src]);
  return url;
}

/** Estilo de fondo que muestra solo el rectángulo `r` (en %) de la imagen `src` */
function recorte(src: string, r: Rect): CSSProperties {
  const pos = (a: number, t: number) => (t >= 100 ? 0 : (a / (100 - t)) * 100);
  return {
    backgroundImage: `url("${src}")`,
    backgroundSize: `${(100 * 100) / r.w}% ${(100 * 100) / r.h}%`,
    backgroundPosition: `${pos(r.x, r.w)}% ${pos(r.y, r.h)}%`,
  };
}

const pct = (v: number) => `${v}%`;

/** Columnas de las hojitas que caen (en % del ancho) */
const PETALOS = [14, 32, 58, 76, 88, 46];

/** Hojas de la rama: [x, y, giro] sobre un tallo curvo (viewBox 100×300), como las de las puertas */
const HOJAS_RAMA: [number, number, number][] = [
  [40, 262, -128], [46, 236, -52], [36, 206, -132], [46, 178, -48], [34, 150, -136], [44, 122, -44], [33, 96, -140], [42, 70, -40], [35, 46, -150],
];
const HOJA = "M0 0 C 7 -7.5, 20 -8, 30 0 C 20 8, 7 7.5, 0 0 Z";

/** Rama pintada en azul cobalto, con aguada y bordes de pincel (el estilo de las puertas del retablo) */
function RamaAzul({ className }: { className?: string }) {
  const id = useId().replace(/:/g, "");
  return (
    <svg className={className} viewBox="0 0 100 300" aria-hidden>
      <defs>
        <linearGradient id={`${id}g`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#6f8fc6" />
          <stop offset="0.55" stopColor="#9db4dc" />
          <stop offset="1" stopColor="#d3e0f1" />
        </linearGradient>
        <filter id={`${id}p`} x="-15%" y="-15%" width="130%" height="130%">
          <feTurbulence type="fractalNoise" baseFrequency="0.09" numOctaves="2" seed="4" />
          <feDisplacementMap in="SourceGraphic" scale="2.6" />
          <feGaussianBlur stdDeviation="0.3" />
        </filter>
      </defs>
      <g filter={`url(#${id}p)`}>
        <path d="M44 298 C 38 240, 48 190, 38 130 S 40 60, 36 30" fill="none" stroke="#7f9bcd" strokeWidth="2.4" strokeLinecap="round" opacity="0.8" />
        {HOJAS_RAMA.map(([x, y, g], i) => (
          <path key={i} d={HOJA} transform={`translate(${x} ${y}) rotate(${g}) scale(${1.7 - i * 0.07})`} fill={`url(#${id}g)`} stroke="#7f9bcd" strokeWidth="0.5" opacity="0.92" />
        ))}
        <path d={HOJA} transform="translate(36 30) rotate(-90) scale(1.1)" fill={`url(#${id}g)`} stroke="#7f9bcd" strokeWidth="0.5" />
        {[[58, 214], [22, 170], [56, 140], [22, 82], [52, 58]].map(([x, y], i) => (
          <circle key={i} cx={x} cy={y} r={3.2 - (i % 2) * 0.8} fill="#8aa5d3" opacity="0.7" />
        ))}
      </g>
    </svg>
  );
}

function geometria(a: ArteRetablo) {
  const P = a.puertas;
  const J = Math.min(P.x + P.w - 1, Math.max(P.x + 1, a.junta));
  const k = a.cerrado.ancho / a.cerrado.alto;
  const rx = a.manija.r;
  const ry = a.manija.r * k;
  const anchoI = J - P.x;
  const anchoD = P.x + P.w - J;
  return {
    P,
    J,
    anchoD,
    caraIzq: { x: P.x, y: P.y, w: anchoI, h: P.h },
    caraDer: { x: J, y: P.y, w: anchoD, h: P.h },
    anchoIzq: (anchoI / P.w) * 100,
    anchoDer: (anchoD / P.w) * 100,
    manija: { x: a.manija.x - rx, y: a.manija.y - ry, w: 2 * rx, h: 2 * ry },
    /** La manija pintada se tapa (zona) con madera de justo encima (parche): al separarse las hojas no queda partida */
    zonaManija: { x: a.manija.x - rx * 1.25, y: a.manija.y - ry * 1.25, w: rx * 2.5, h: ry * 2.5 },
    parche: { x: a.manija.x - rx * 1.25, y: a.manija.y - ry * 1.25 - ry * 2.7, w: rx * 2.5, h: ry * 2.5 },
    enPuerta: (r: Rect, lado: "izq" | "der"): CSSProperties => {
      const x0 = lado === "izq" ? P.x : J;
      const w = lado === "izq" ? anchoI : anchoD;
      return { left: pct(((r.x - x0) / w) * 100), top: pct(((r.y - P.y) / P.h) * 100), width: pct((r.w / w) * 100), height: pct((r.h / P.h) * 100) };
    },
  };
}

/** Ángulo final de las puertas: abiertas hacia los lados sin salirse mucho de la pieza */
const ABIERTA = 112;
const MANIJA = (g: number) => `translateZ(0.6cqw) rotate(${g}deg)`;

export interface ControlRetablo {
  /** Abre las puertas; se resuelve cuando ya están abiertas */
  abrir: () => Promise<void>;
}

/**
 * El retablo, cerrado o abierto. Se adapta al hueco que lo contiene (proporción de tarjeta 1 : 1,414)
 * sin deformar la imagen.
 */
export function RetabloVivo({ p, abierto: abiertoInicial, control, onToque, conBoton = false }: { p: Personalizacion; abierto: boolean; control?: Ref<ControlRetablo>; onToque?: () => void; conBoton?: boolean }) {
  const arte = arteDe(p.retablo);
  const g = geometria(arte);
  const src = arte.cerrado.src;
  const sinPared = useSinPared(src);
  const k = arte.cerrado.ancho / arte.cerrado.alto;
  const r = {
    izq: useRef<HTMLDivElement>(null),
    der: useRef<HTMLDivElement>(null),
    sombraIzq: useRef<HTMLSpanElement>(null),
    sombraDer: useRef<HTMLSpanElement>(null),
    manija: useRef<HTMLSpanElement>(null),
    penumbra: useRef<HTMLSpanElement>(null),
  };
  const [tocado, setTocado] = useState(false);
  const animaciones = useRef<Animation[]>([]);
  const abriendo = useRef<Promise<void> | null>(null);
  useEffect(() => () => animaciones.current.forEach((a) => a.cancel()), []);

  const abrir = () => {
    if (abriendo.current) return abriendo.current;
    abriendo.current = (async () => {
      const anima = (el: Element | null, f: Keyframe[], o: KeyframeAnimationOptions) => {
        if (!el) return Promise.resolve();
        const a = el.animate(f, { fill: "both", ...o });
        animaciones.current.push(a);
        return a.finished.then(
          () => undefined,
          () => undefined,
        );
      };
      if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
        await Promise.all([
          anima(r.izq.current, [{ transform: `rotateY(${-ABIERTA}deg)` }], { duration: 1 }),
          anima(r.der.current, [{ transform: `rotateY(${ABIERTA}deg)` }], { duration: 1 }),
          anima(r.penumbra.current, [{ opacity: 0 }], { duration: 1 }),
        ]);
        return;
      }
      // 1 · la manija gira y las hojas ceden un instante
      await anima(r.manija.current, [{ transform: MANIJA(0) }, { transform: MANIJA(98), offset: 0.8 }, { transform: MANIJA(90) }], { duration: 560, easing: "cubic-bezier(.5,0,.3,1)" });
      void anima(r.izq.current, [{ transform: "rotateY(0deg)" }, { transform: "rotateY(-3deg)" }, { transform: "rotateY(-1.5deg)" }], { duration: 260, easing: "ease-out" });
      await anima(r.der.current, [{ transform: "rotateY(0deg)" }, { transform: "rotateY(3deg)" }, { transform: "rotateY(1.5deg)" }], { duration: 260, easing: "ease-out" });
      await new Promise((ok) => window.setTimeout(ok, 160));
      // 2 · las puertas se abren con un muelle amortiguado
      const abre = (lado: 1 | -1) => fotogramasResorte((t) => ({ transform: `rotateY(${mezcla(lado * 1.5, lado * ABIERTA, t)}deg)` }), { rigidez: 24, amortiguacion: 7.5 });
      const aI = abre(-1);
      const aD = abre(1);
      const dur = (d: number) => Math.min(d, 2400);
      void anima(r.sombraIzq.current, [{ opacity: 0 }, { opacity: 0.8 }], { duration: 900, easing: "ease-in" });
      void anima(r.sombraDer.current, [{ opacity: 0 }, { opacity: 0.8 }], { duration: 900, delay: 70, easing: "ease-in" });
      void anima(r.penumbra.current, [{ opacity: 1 }, { opacity: 0 }], { duration: 1600, delay: 150, easing: "cubic-bezier(.3,0,.2,1)" });
      void anima(r.izq.current, aI.fotogramas, { duration: dur(aI.duracion), easing: "linear" });
      await anima(r.der.current, aD.fotogramas, { duration: dur(aD.duracion), easing: "linear", delay: 70 });
    })();
    return abriendo.current;
  };
  useImperativeHandle(control, () => ({ abrir }));

  const abierto = abiertoInicial;
  const hoja = (lado: "izq" | "der") => (
    <div ref={r[lado]} className={`${s.puerta} ${s[lado]}`} style={{ width: pct(lado === "izq" ? g.anchoIzq : g.anchoDer), transform: abierto ? `rotateY(${lado === "izq" ? -ABIERTA : ABIERTA}deg)` : undefined }}>
      {arte.dorsos ? <div className={s.dorso} style={recorte(arte.dorsos.imagen.src, arte.dorsos[lado])} aria-hidden /> : <div className={`${s.dorso} ${s.dorsoLiso}`} aria-hidden />}
      <span className={s.canto} aria-hidden />
      <div className={s.cara} style={recorte(src, lado === "izq" ? g.caraIzq : g.caraDer)} aria-hidden>
        <span className={s.parche} style={{ ...recorte(src, g.parche), ...g.enPuerta(g.zonaManija, lado) }} />
        <span ref={lado === "izq" ? r.sombraIzq : r.sombraDer} className={s.sombraCara} style={abierto ? { opacity: 0.8 } : undefined} />
      </div>
      {lado === "der" && (
        <span
          ref={r.manija}
          className={s.manija}
          style={{ ...recorte(src, g.manija), left: pct(((arte.manija.x - g.J) / g.anchoD) * 100), top: pct(((arte.manija.y - g.P.y) / g.P.h) * 100), width: pct((g.manija.w / g.anchoD) * 100), transform: abierto ? MANIJA(90) : undefined }}
          aria-hidden
        />
      )}
    </div>
  );

  const foto = p.fotoRetablo;
  const nombres = `${p.nombreA} ${p.conector} ${p.nombreB}`;
  const titular = p.frase.trim() || nombres;
  const difuminar = `difuminar${useId().replace(/:/g, "")}`;
  const m = arte.manija;
  return (
    <div className={s.caja}>
      <div className={s.pieza} style={{ width: `min(80%, ${(96 * k * 1.414).toFixed(2)}cqw)` }}>
        {/* eslint-disable-next-line @next/next/no-img-element -- imagen del retablo (ya optimizada al subirla) */}
        <img src={sinPared ?? src} alt="" width={arte.cerrado.ancho} height={arte.cerrado.alto} draggable={false} data-sin-pared={sinPared ? "" : undefined} />
        <div className={s.vano} style={{ left: pct(g.P.x), top: pct(g.P.y), width: pct(g.P.w), height: pct(g.P.h) }}>
          <div className={s.interior}>
            {/* vida dentro de la casita, con el mismo pincel azul de las puertas: aguada, ramas y hojitas que caen */}
            <span className={s.acuarela} aria-hidden />
            <RamaAzul className={s.ramaIzq} />
            <RamaAzul className={s.ramaDer} />
            {PETALOS.map((x, i) => (
              <span key={i} className={s.petalo} style={{ left: `${x}%`, animationDelay: `${i * 1.7}s`, animationDuration: `${9 + (i % 3) * 2.5}s` }} aria-hidden />
            ))}
            {/* contornos de la foto suavizados (solo el borde: lo de dentro, como las caras, no se toca) */}
            <svg width="0" height="0" style={{ position: "absolute" }} aria-hidden>
              <filter id={difuminar} x="-5%" y="-5%" width="110%" height="110%">
                <feGaussianBlur in="SourceAlpha" stdDeviation="3.5" result="borde" />
                <feComposite in="SourceGraphic" in2="borde" operator="in" />
              </filter>
            </svg>
            {foto ? (
              // la foto suelta, sin marco ni fondo: si es un recorte sin fondo (PNG), se ve solo a la pareja
              // eslint-disable-next-line @next/next/no-img-element -- archivos ya optimizados al subirlos (800/1600 px, WebP)
              <img className={s.silueta} style={{ filter: `url(#${difuminar})` }} src={urlFoto(foto, 800)} srcSet={foto.ancho >= 1600 || foto.alto >= 1600 ? `${urlFoto(foto, 800)} 800w, ${urlFoto(foto, 1600)} 1600w` : undefined} sizes="(max-width: 760px) 60vw, 360px" width={foto.ancho} height={foto.alto} alt={foto.alt} draggable={false} />
            ) : (
              <span className={s.sinFoto} aria-hidden />
            )}
            {/* titular: la frase de la tarjeta («Nos casamos») o, si no hay, los nombres */}
            <Ajustado clave={`${titular}|${p.fuenteNombres}|${p.tamano}|${p.espaciado}`} className={s.nombres} style={estiloNombres(p, 12)} ancho={0.94}>
              {titular}
            </Ajustado>
            {/* división: dos filetes y, en medio, dos anillos entrelazados en la tinta de la tarjeta */}
            <span className={s.division} aria-hidden>
              <span className={s.filete} style={{ background: `linear-gradient(90deg, transparent, ${p.tinta})` }} />
              <svg className={s.anillos} viewBox="0 0 40 22">
                <circle cx="15" cy="12" r="8" fill="none" stroke={p.tinta} strokeWidth="1.3" opacity="0.8" />
                <circle cx="25" cy="12" r="8" fill="none" stroke={p.tinta} strokeWidth="1.3" opacity="0.8" />
                <path d="M25 2.6 l1.6 1.8 -1.6 1.8 -1.6 -1.8 Z" fill={p.tinta} opacity="0.75" />
              </svg>
              <span className={s.filete} style={{ background: `linear-gradient(90deg, ${p.tinta}, transparent)` }} />
            </span>
            <p className={s.fecha} style={{ ...estiloTexto(p, "antes", 1.9), opacity: 0.9 }}>
              {fechaCorta(p.fecha)}
            </p>
          </div>
          <span ref={r.penumbra} className={s.penumbra} style={abierto ? { opacity: 0 } : undefined} aria-hidden />
        </div>
        <div className={s.puertas} style={{ left: pct(g.P.x), top: pct(g.P.y), width: pct(g.P.w), height: pct(g.P.h) }}>
          {hoja("izq")}
          {hoja("der")}
        </div>
        {conBoton && !abierto && !tocado && (
          <>
            <span className={s.halo} style={{ left: pct(m.x), top: pct(m.y), width: pct(m.r * 2.6) }} aria-hidden />
            <button
              type="button"
              className={s.boton}
              style={{ left: pct(m.x), top: pct(m.y), width: pct(m.r * 2.6) }}
              onClick={() => {
                setTocado(true);
                onToque?.();
              }}
              aria-label={`Girar la manija y abrir la invitación de ${nombres}`}
              data-testid="manija"
            />
          </>
        )}
      </div>
    </div>
  );
}

/** Tarjeta E en la página (portada) y en el editor: con «animar», empieza cerrada y se abre sola */
export function TarjetaE({ p, modo, onFin }: { p: Personalizacion; modo: "animar" | "final"; onFin?: () => void; entrada?: boolean }) {
  const control = useRef<ControlRetablo>(null);
  useEffect(() => {
    if (modo !== "animar") return;
    let vivo = true;
    const t = window.setTimeout(() => void control.current?.abrir().then(() => vivo && onFin?.()), 900);
    return () => {
      vivo = false;
      window.clearTimeout(t);
    };
    // la secuencia solo se lanza al montar (cada repetición monta la tarjeta de nuevo)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return (
    <figure className={s.soporte} aria-label={`Tarjeta retablo: ${p.nombreA} ${p.conector} ${p.nombreB}, ${fechaLarga(p.fecha)}${p.lugar ? `, ${p.lugar}` : ""}`} data-tarjeta="E">
      <RetabloVivo p={p} abierto={modo === "final"} control={control} />
    </figure>
  );
}
