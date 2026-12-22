"use client";

/**
 * Tarjetas · las cuatro tarjetas con su presentación propia (prueba aislada).
 *
 *  A · Fotografía  — presentación cinematográfica: la foto aparece de la oscuridad con un avance de
 *                    cámara lento y una luz cálida que la cruza; los nombres llegan desenfocados y se
 *                    asientan. Después, la foto «respira» muy despacio.
 *  B · Monograma   — la tarjeta se incorpora con inercia (de inclinada a plana) mientras la luz
 *                    recorre el pan de oro; el relieve en seco dibuja sombras reales. Después, el
 *                    reflejo sigue al puntero (o deriva despacio en el móvil) e inclina la tarjeta.
 *  C · Caligrafía  — el arco con la foto se abre; los nombres se escriben al ritmo de una pluma, después
 *                    el conector y una rúbrica, y por último los datos.
 *  D · Capas       — el sello se parte y cae con gravedad, la faja se suelta y cae por su peso, y la
 *                    vitela se levanta curvándose desde abajo (papel flexible, no una lámina rígida).
 *
 * Todas: breves (≈ 3–4,5 s), saltables y repetibles. Con movimiento reducido, el estado final directo.
 */
import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { fotogramasCaida, fotogramasResorte, mezcla } from "../fisica";
import { Vara } from "../flores";
import { Foto } from "../piezas";
import { VELO_SOBRE } from "./cara3d";
import { FAJAS, PAPELES, fechaCorta, fechaLarga, monograma, partesFecha, type Personalizacion, type TarjetaId } from "./estado";
import { FUENTES } from "./fuentes";
import { TarjetaE } from "./retablo";
import { Ajustado, estiloConector, estiloNombres, estiloTexto } from "./tipografia";
import s from "./tarjetas.module.css";

export interface PropsTarjeta {
  p: Personalizacion;
  /** «animar»: presentación completa; «final»: estado final sin movimiento */
  modo: "animar" | "final";
  onFin?: () => void;
  /** Entrada propia (llega desde abajo). Sin ella, la tarjeta ya está colocada (p. ej. al salir del sobre 3D) */
  entrada?: boolean;
}

// ── utilidades de animación ─────────────────────────────────────────────

/**
 * Animador de una secuencia: se crea dentro del efecto y se detiene en su limpieza, de modo que
 * una secuencia interrumpida (saltar, cambiar de tarjeta) no sigue lanzando pasos.
 */
function crearAnimador() {
  const lista: Animation[] = [];
  let activo = true;
  const anima = (el: Element | null | undefined, fotogramas: Keyframe[], opciones: KeyframeAnimationOptions) => {
    if (!el || !activo) return Promise.resolve();
    const a = el.animate(fotogramas, { fill: "both", ...opciones });
    lista.push(a);
    // si se cancela, la promesa se resuelve igualmente (nunca queda un rechazo sin atender)
    return a.finished.then(
      () => undefined,
      () => undefined,
    );
  };
  const espera = (ms: number) => new Promise<void>((ok) => window.setTimeout(ok, ms));
  return {
    anima,
    espera,
    vivo: () => activo,
    detener: () => {
      activo = false;
      lista.forEach((a) => a.cancel());
    },
  };
}

type Animador = ReturnType<typeof crearAnimador>;

const reducido = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/** Entrada común: la tarjeta llega desde abajo y se asienta con un muelle (como al sacarla del sobre) */
function entrada(anima: Animador["anima"], el: Element | null) {
  const r = fotogramasResorte((t) => ({ transform: `translateY(${mezcla(7, 0, t)}%) rotate(${mezcla(-2.2, 0, t)}deg)`, opacity: Math.min(1, t * 2.2) }), { rigidez: 55, amortiguacion: 10 });
  return anima(el, r.fotogramas, { duration: Math.min(r.duracion, 1300), easing: "linear" });
}

const NOMBRE_TARJETA: Record<TarjetaId, string> = { A: "fotografía", B: "monograma en oro", C: "caligrafía", D: "faja, sello y vitela", E: "retablo" };

function Marco({ tipo, p, children, refTarjeta, style }: { tipo: TarjetaId; p: Personalizacion; children: ReactNode; refTarjeta?: React.Ref<HTMLDivElement>; style?: CSSProperties }) {
  return (
    <figure className={s.soporte} aria-label={`Tarjeta ${NOMBRE_TARJETA[tipo]}: ${p.nombreA} ${p.conector} ${p.nombreB}, ${fechaLarga(p.fecha)}, ${p.lugar}`}>
      <div ref={refTarjeta} className={`${s.tarjeta} ${s[`t${tipo}`]}`} style={style} data-tarjeta={tipo}>
        {children}
        <span className={s.grano} aria-hidden />
      </div>
    </figure>
  );
}

const claveNombres = (p: Personalizacion, ...partes: string[]) => [...partes, p.fuenteNombres, p.fuenteTexto, p.tamano, p.espaciado].join("|");

// ── A · Fotografía ──────────────────────────────────────────────────────

export function TarjetaA({ p, modo, onFin, entrada: conEntrada = true }: PropsTarjeta) {
  const r = { tarjeta: useRef<HTMLDivElement>(null), foto: useRef<HTMLDivElement>(null), velo: useRef<HTMLDivElement>(null), luz: useRef<HTMLDivElement>(null), antes: useRef<HTMLParagraphElement>(null), nombres: useRef<HTMLDivElement>(null), fecha: useRef<HTMLParagraphElement>(null), lugar: useRef<HTMLParagraphElement>(null) };
  const [respira, setRespira] = useState(modo === "final");
  // la foto aparece desde la luz del papel (un velo marfil que se disuelve), nunca desde la oscuridad
  const velo = conEntrada ? 1 : VELO_SOBRE;

  useEffect(() => {
    if (modo !== "animar") return;
    const { anima, vivo, detener } = crearAnimador();
    const sube = [{ opacity: 0, transform: "translateY(6px)" }, { opacity: 1, transform: "none" }];
    if (conEntrada) void entrada(anima, r.tarjeta.current);
    void anima(r.velo.current, [{ opacity: velo }, { opacity: 0 }], { duration: 2200, delay: 250, easing: "cubic-bezier(.4,0,.2,1)" });
    // avance de cámara: la foto se acerca desde más lejos y algo más alta, y se asienta
    void anima(r.foto.current, [{ transform: "scale(1.17) translateY(-2%)" }, { transform: "scale(1) translateY(0)" }], { duration: 4600, easing: "cubic-bezier(.2,.6,.2,1)" });
    void anima(r.luz.current, [{ transform: "translateX(-110%)", opacity: 0 }, { opacity: 0.55, offset: 0.4 }, { transform: "translateX(110%)", opacity: 0 }], { duration: 2800, delay: 700, easing: "cubic-bezier(.45,0,.25,1)" });
    void anima(r.antes.current, sube, { duration: 800, delay: 1500, easing: "ease-out" });
    void anima(r.nombres.current, [{ opacity: 0, transform: "scale(1.07)", filter: "blur(8px)" }, { opacity: 1, transform: "none", filter: "blur(0)" }], { duration: 2000, delay: 1700, easing: "cubic-bezier(.2,.7,.2,1)" });
    void anima(r.fecha.current, sube, { duration: 800, delay: 3000, easing: "ease-out" });
    void anima(r.lugar.current, sube, { duration: 800, delay: 3150, easing: "ease-out" }).then(() => {
      if (!vivo()) return;
      setRespira(true);
      onFin?.();
    });
    return detener;
    // la secuencia solo se lanza al montar (cada repetición monta la tarjeta de nuevo)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const base = FUENTES[p.fuenteNombres].tipo === "caligrafia" ? 15 : 13;
  return (
    <Marco tipo="A" p={p} refTarjeta={r.tarjeta}>
      {/* una aguada azul de acuarela detrás de la foto, y la foto con bordes de pincel sobre el marfil */}
      <span className={s.aAguada} aria-hidden />
      <div className={s.aFoto}>
        <div className={`${s.aCapa} ${respira ? s.respira : ""}`}>
          <div ref={r.foto} className={s.aCapa}>
            {p.foto ? <Foto foto={p.foto} tamanos="(max-width: 760px) 80vw, 420px" style={{ position: "absolute", inset: 0 }} prioridad /> : <div className={s.aSinFoto} aria-hidden />}
          </div>
        </div>
        <div className={s.aVineta} aria-hidden />
        <div ref={r.velo} className={s.aVelo} style={{ opacity: modo === "animar" ? velo : 0 }} aria-hidden />
        <div ref={r.luz} className={s.aLuz} style={{ opacity: 0 }} aria-hidden />
      </div>
      <Filete p={p} inset="3.2%" />
      <p ref={r.antes} style={estiloTexto(p, "antes", 0.95)} className={`${s.linea} ${s.aAntes}`}>
        {p.frase}
      </p>
      <div ref={r.nombres} className={s.aNombres}>
        <Ajustado clave={claveNombres(p, "a", p.nombreA)} className={s.aNombreA} style={{ ...estiloNombres(p, base), textAlign: "left" }} ancho={0.86}>
          {p.nombreA}
        </Ajustado>
        <span className={`${s.metal} ${s[`metal_${p.acabado}`]} ${s.aY}`} style={{ ...estiloConector(p, base * 1.05), color: undefined, opacity: 1 }}>
          {p.conector}
        </span>
        <Ajustado clave={claveNombres(p, "b", p.nombreB)} className={s.aNombreB} style={{ ...estiloNombres(p, base), textAlign: "right" }} ancho={0.86}>
          {p.nombreB}
        </Ajustado>
      </div>
      <div ref={r.fecha} className={s.aFecha}>
        <FechaPartida p={p} />
      </div>
      <p ref={r.lugar} style={estiloTexto(p, "lugar", 0.95)} className={`${s.linea} ${s.aLugar}`}>
        {p.lugar}
      </p>
    </Marco>
  );
}

/** Filete de pan de oro alrededor de la tarjeta (hueco por dentro) */
function Filete({ p, inset = "5%", doble = false }: { p: Personalizacion; inset?: string; doble?: boolean }) {
  const clase = `${s.filete} ${s.metalFondo} ${s[`metal_${p.acabado}`]}`;
  return (
    <>
      <span className={clase} style={{ inset }} aria-hidden />
      {doble && <span className={`${clase} ${s.fileteFino}`} style={{ inset: `calc(${inset} + 1.8cqw)` }} aria-hidden />}
    </>
  );
}

/** La fecha compuesta: «SÁBADO | 26 | JUNIO 2027», con el día como protagonista entre dos filetes de oro */
function FechaPartida({ p, escala = 1 }: { p: Personalizacion; escala?: number }) {
  const f = partesFecha(p.fecha);
  const t = FUENTES[p.fuenteTexto];
  const lado: CSSProperties = { ...estiloTexto(p, "antes", 0.92 * escala), opacity: 0.9, lineHeight: 1.2 };
  const raya = `${s.fpRaya} ${s.metalFondo} ${s[`metal_${p.acabado}`]}`;
  return (
    <div className={s.fechaPartida}>
      <span style={lado} className={s.fpLado}>
        {f.semana}
      </span>
      <span className={raya} aria-hidden />
      <span className={s.fpDia} style={{ fontFamily: t.familia, color: p.tinta, fontSize: `${11 * escala}cqw` }}>
        {f.num}
      </span>
      <span className={raya} aria-hidden />
      <span style={lado} className={s.fpLado}>
        {f.mes}
        <br />
        {f.anio}
      </span>
    </div>
  );
}

// ── B · Monograma en oro ────────────────────────────────────────────────

export function TarjetaB({ p, modo, onFin, entrada: conEntrada = true }: PropsTarjeta) {
  const r = { tarjeta: useRef<HTMLDivElement>(null), inclinacion: useRef<HTMLDivElement>(null), medalla: useRef<HTMLDivElement>(null), textos: useRef<HTMLDivElement>(null) };
  const puntero = useRef(false);

  /** La luz (posición del reflejo, 0–1) se fija como variables CSS: el oro y el relieve la siguen */
  const luz = (x: number, y: number) => {
    r.tarjeta.current?.style.setProperty("--lx", x.toFixed(3));
    r.tarjeta.current?.style.setProperty("--ly", y.toFixed(3));
  };

  useEffect(() => {
    const { anima, vivo, detener } = crearAnimador();
    let marco = 0;
    const t0 = performance.now();
    // deriva lenta del reflejo cuando nadie mueve el puntero (como una luz natural que cambia)
    const derivar = (t: number) => {
      if (!vivo()) return;
      if (!puntero.current) {
        const k = (t - t0) / 1000;
        luz(0.6 + Math.sin(k * 0.5) * 0.2, 0.42 + Math.cos(k * 0.37) * 0.12);
      }
      marco = requestAnimationFrame(derivar);
    };
    if (modo === "animar") {
      // de inclinada a plana con inercia, mientras la luz cruza el oro
      const plano = fotogramasResorte((t) => ({ transform: `perspective(1400px) rotateX(${mezcla(18, 0, t)}deg) translateY(${mezcla(6, 0, t)}%)`, opacity: Math.min(1, t * 2) }), { rigidez: 42, amortiguacion: 9 });
      if (conEntrada) void anima(r.inclinacion.current, plano.fotogramas, { duration: Math.min(plano.duracion, 1900), easing: "linear" });
      const inicio = performance.now();
      const barrido = (t: number) => {
        if (!vivo()) return;
        const k = Math.min(1, (t - inicio) / 2300);
        const e = k < 0.5 ? 2 * k * k : 1 - (-2 * k + 2) ** 2 / 2;
        luz(mezcla(-0.15, 0.8, e), mezcla(0.85, 0.36, e));
        marco = requestAnimationFrame(k < 1 ? barrido : derivar);
      };
      marco = requestAnimationFrame(barrido);
      void anima(r.medalla.current, [{ opacity: 0, transform: "scale(1.04)" }, { opacity: 1, transform: "none" }], { duration: 1200, delay: 250, easing: "cubic-bezier(.2,.7,.2,1)" });
      void anima(r.textos.current, [{ opacity: 0, transform: "translateY(10px)" }, { opacity: 1, transform: "none" }], { duration: 1100, delay: 1150, easing: "cubic-bezier(.2,.7,.2,1)" }).then(() => vivo() && onFin?.());
    } else {
      luz(0.62, 0.4);
      if (!reducido()) marco = requestAnimationFrame(derivar);
    }
    return () => {
      detener();
      cancelAnimationFrame(marco);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const mover = (e: React.PointerEvent) => {
    if (e.pointerType === "touch" || reducido()) return;
    const b = e.currentTarget.getBoundingClientRect();
    const x = (e.clientX - b.left) / b.width;
    const y = (e.clientY - b.top) / b.height;
    puntero.current = true;
    luz(x, y);
    r.tarjeta.current?.style.setProperty("--incl", `rotateX(${((0.5 - y) * 7).toFixed(2)}deg) rotateY(${((x - 0.5) * 9).toFixed(2)}deg)`);
  };
  const salir = () => {
    puntero.current = false;
    r.tarjeta.current?.style.setProperty("--incl", "rotateX(0deg)");
  };

  const mono = monograma(p);
  const n = FUENTES[p.fuenteNombres];
  const base = n.tipo === "caligrafia" ? 14 : 15;
  return (
    <div className={s.zonaLuz} onPointerMove={mover} onPointerLeave={salir}>
      <div ref={r.inclinacion} className={s.bInclinacion}>
        <Marco tipo="B" p={p} refTarjeta={r.tarjeta}>
          <div className={s.bOrla} aria-hidden />
          <Filete p={p} inset="7.5%" doble />
          {/* el monograma grande, estampado en seco (solo relieve, sin tinta), detrás de los nombres */}
          <span className={s.bRelieve} style={{ fontFamily: n.familia, textTransform: n.mayusculas ? "uppercase" : "none", fontSize: `${(n.tipo === "caligrafia" ? 64 * n.escala : 46) * Math.min(1, 2.2 / Math.max(2, mono.length))}cqw` }} aria-hidden>
            {mono}
          </span>
          <div ref={r.medalla} className={s.bMedalla} aria-hidden>
            <span className={s.bAro} />
            <span className={`${s.metal} ${s[`metal_${p.acabado}`]} ${s.bMono}`} style={{ fontFamily: n.familia, fontSize: `${((n.tipo === "caligrafia" ? 9 * n.escala : 6) * 2.2) / Math.max(2.2, mono.length)}cqw`, letterSpacing: n.tipo === "caligrafia" ? "-0.04em" : "0.06em", textTransform: n.mayusculas ? "uppercase" : "none" }}>
              {mono}
            </span>
          </div>
          <div ref={r.textos} className={s.bTextos}>
            <p style={estiloTexto(p, "antes", 0.95)} className={`${s.linea} ${s.bAntes}`}>
              {p.frase}
            </p>
            <Ajustado clave={claveNombres(p, p.nombreA)} style={{ ...estiloNombres(p, base), textAlign: "center" }} ancho={0.78}>
              {p.nombreA}
            </Ajustado>
            <span className={`${s.linea} ${s.metal} ${s[`metal_${p.acabado}`]} ${s.bY}`} style={{ ...estiloConector(p, base * 0.95), color: undefined, opacity: 1 }}>
              {p.conector}
            </span>
            <Ajustado clave={claveNombres(p, p.nombreB)} style={{ ...estiloNombres(p, base), textAlign: "center" }} ancho={0.78}>
              {p.nombreB}
            </Ajustado>
            <div className={s.bFecha}>
              <FechaPartida p={p} escala={0.95} />
            </div>
            <p style={estiloTexto(p, "lugar", 0.95)} className={s.linea}>
              {p.lugar}
            </p>
          </div>
        </Marco>
      </div>
    </div>
  );
}

// ── C · Caligrafía ──────────────────────────────────────────────────────

export function TarjetaC({ p, modo, onFin, entrada: conEntrada = true }: PropsTarjeta) {
  const r = { tarjeta: useRef<HTMLDivElement>(null), antes: useRef<HTMLParagraphElement>(null), a: useRef<HTMLDivElement>(null), y: useRef<HTMLDivElement>(null), b: useRef<HTMLDivElement>(null), rubrica: useRef<SVGPathElement>(null), arco: useRef<HTMLDivElement>(null), datos: useRef<HTMLDivElement>(null) };
  const [escribiendo, setEscribiendo] = useState(modo === "animar");

  useEffect(() => {
    if (modo !== "animar") return;
    const { anima, vivo, detener } = crearAnimador();
    // ritmo de pluma: ~95 ms por letra, entre 1,1 y 2,4 s por nombre
    const dur = (t: string) => Math.min(2400, Math.max(1100, t.length * 95));
    const escribir = (el: Element | null, ms: number, retraso: number) =>
      anima(el, [{ maskPosition: "100% 0", WebkitMaskPosition: "100% 0" } as Keyframe, { maskPosition: "0% 0", WebkitMaskPosition: "0% 0" } as Keyframe], { duration: ms, delay: retraso, easing: "cubic-bezier(.42,.08,.58,.98)" });
    const dA = dur(p.nombreA);
    const dB = dur(p.nombreB);
    if (conEntrada) void entrada(anima, r.tarjeta.current);
    // el arco se abre de abajo arriba, como una ventana que se ilumina
    void anima(r.arco.current, [{ opacity: 0, clipPath: "inset(100% 0 0 0)" }, { opacity: 1, clipPath: "inset(0 0 0 0)" }], { duration: 1500, delay: 250, easing: "cubic-bezier(.65,0,.25,1)" });
    void anima(r.antes.current, [{ opacity: 0 }, { opacity: 1 }], { duration: 700, delay: 450 });
    void escribir(r.a.current, dA, 800);
    void escribir(r.y.current, 450, 800 + dA + 120);
    void escribir(r.b.current, dB, 800 + dA + 650);
    const finNombres = 800 + dA + 650 + dB;
    void anima(r.rubrica.current, [{ strokeDashoffset: 1, opacity: 0 }, { strokeDashoffset: 0.97, opacity: 0.55, offset: 0.03 }, { strokeDashoffset: 0, opacity: 0.55 }], { duration: 1100, delay: finNombres - 100, easing: "cubic-bezier(.45,.05,.4,1)" });
    void anima(r.datos.current, [{ opacity: 0, transform: "translateY(6px)" }, { opacity: 1, transform: "none" }], { duration: 900, delay: finNombres + 450, easing: "ease-out" }).then(() => {
      if (!vivo()) return;
      setEscribiendo(false);
      onFin?.();
    });
    return detener;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const papel = PAPELES.find((x) => x.id === p.papel)?.color ?? "#e9d6cf";
  const n = FUENTES[p.fuenteNombres];
  const base = n.tipo === "caligrafia" ? 15 : 13.5;
  const tinta = escribiendo ? s.escribe : "";
  const mono = monograma(p);
  return (
    <Marco tipo="C" p={p} refTarjeta={r.tarjeta} style={{ ["--papel" as string]: papel, ["--tinta" as string]: p.tinta } as CSSProperties}>
      {/* aguadas de acuarela que se intensifican en las esquinas, y dos varas de flores azules */}
      <span className={s.cAcuarela} aria-hidden />
      <Vara semilla={9} className={s.cFlores2} vaiven={false} flores={14} hojas={1} />
      <span className={s.cArcoFilete} aria-hidden />
      <div ref={r.arco} className={s.cArco}>
        {p.foto ? (
          <Foto foto={p.foto} tamanos="(max-width: 760px) 60vw, 280px" style={{ position: "absolute", inset: 0 }} prioridad />
        ) : (
          <span className={`${s.metal} ${s[`metal_${p.acabado}`]} ${s.cMono}`} style={{ fontFamily: n.familia, textTransform: n.mayusculas ? "uppercase" : "none" }} aria-hidden>
            {mono}
          </span>
        )}
      </div>
      <Vara semilla={5} className={s.cFlores} vaiven={false} />
      <div className={s.cTextos}>
        <p ref={r.antes} style={estiloTexto(p, "antes", 0.95)} className={s.linea}>
          {p.frase}
        </p>
        <div ref={r.a} className={`${s.cNombre} ${tinta}`}>
          <Ajustado clave={claveNombres(p, p.nombreA)} style={{ ...estiloNombres(p, base), textAlign: "center" }} ancho={0.8}>
            {p.nombreA}
          </Ajustado>
        </div>
        <div ref={r.y} className={`${s.cConector} ${tinta}`}>
          <span className={`${s.metal} ${s[`metal_${p.acabado}`]}`} style={{ ...estiloConector(p, base * 0.8), color: undefined, opacity: 1 }}>
            {p.conector}
          </span>
        </div>
        <div ref={r.b} className={`${s.cNombre} ${tinta}`}>
          <Ajustado clave={claveNombres(p, p.nombreB)} style={{ ...estiloNombres(p, base), textAlign: "center" }} ancho={0.8}>
            {p.nombreB}
          </Ajustado>
        </div>
        <svg className={s.cRubrica} viewBox="0 0 200 24" aria-hidden focusable="false">
          <path ref={r.rubrica} d="M4 16 C 40 4, 70 22, 100 13 S 160 4, 196 12" fill="none" stroke={p.tinta} strokeWidth="1.1" strokeLinecap="round" pathLength={1} strokeDasharray="1" strokeDashoffset={0} opacity="0.55" />
        </svg>
        <div ref={r.datos}>
          <p style={estiloTexto(p, "fecha", 0.85)} className={s.linea}>
            {fechaLarga(p.fecha)}
          </p>
          <p style={estiloTexto(p, "lugar", 0.95)} className={s.linea}>
            {p.lugar}
          </p>
        </div>
      </div>
    </Marco>
  );
}

// ── D · Capas: faja, sello y vitela ─────────────────────────────────────

const TIRAS = 10;
/** Reparto de la curvatura de la vitela: el borde inferior se curva antes que la parte alta */
const PESOS = (() => {
  const w = Array.from({ length: TIRAS }, (_, k) => (k + 1) ** 2.2);
  const t = w.reduce((a, b) => a + b, 0);
  return w.map((x) => x / t);
})();

/** Vitela articulada en tiras anidadas: cada tira gira un poco sobre la anterior (curvatura real) */
function Vitela({ tiras, texto }: { tiras: React.MutableRefObject<(HTMLDivElement | null)[]>; texto: string }) {
  const anidar = (k: number): ReactNode => (
    <div
      ref={(el) => {
        tiras.current[k] = el;
      }}
      className={s.dTira}
    >
      {k === 2 && <span className={s.dVitelaTexto}>{texto}</span>}
      {k + 1 < TIRAS && anidar(k + 1)}
    </div>
  );
  return <div className={s.dVitela}>{anidar(0)}</div>;
}

export function TarjetaD({ p, modo, onFin, entrada: conEntrada = true }: PropsTarjeta) {
  const r = { tarjeta: useRef<HTMLDivElement>(null), sello: useRef<HTMLDivElement>(null), selloI: useRef<HTMLDivElement>(null), selloD: useRef<HTMLDivElement>(null), fajaI: useRef<HTMLDivElement>(null), fajaD: useRef<HTMLDivElement>(null), vitela: useRef<HTMLDivElement>(null), interior: useRef<HTMLDivElement>(null) };
  const tiras = useRef<(HTMLDivElement | null)[]>([]);
  const [desvelada, setDesvelada] = useState(modo === "final");

  useEffect(() => {
    if (modo !== "animar") return;
    const { anima, espera, vivo, detener } = crearAnimador();
    let marco = 0;
    void (async () => {
      if (conEntrada) await entrada(anima, r.tarjeta.current);
      await espera(conEntrada ? 350 : 500);
      if (!vivo()) return;
      // el sello cede un instante bajo el pulgar y se parte
      await anima(r.sello.current, [{ transform: "translate(-50%, -50%) scale(1)" }, { transform: "translate(-50%, -50%) scale(.93)", offset: 0.5 }, { transform: "translate(-50%, -50%) scale(1)" }], { duration: 280, easing: "ease-out" });
      const caeI = fotogramasCaida({ alto: 260, deriva: -46, giro: -38, ms: 950 });
      const caeD = fotogramasCaida({ alto: 300, deriva: 52, giro: 31, ms: 1000 });
      void anima(r.selloI.current, caeI.fotogramas, { duration: caeI.duracion, easing: "linear" });
      void anima(r.selloD.current, caeD.fotogramas, { duration: caeD.duracion, easing: "linear" });
      await espera(120);
      // la faja se suelta: cada mitad cede hacia fuera con un muelle y cae por su peso
      const suelta = (lado: 1 | -1) => fotogramasResorte((t) => ({ transform: `translateX(${mezcla(0, lado * 9, t)}%) rotate(${mezcla(0, lado * 5, t)}deg)` }), { rigidez: 90, amortiguacion: 9 });
      const fI = suelta(-1);
      const fD = suelta(1);
      void anima(r.fajaI.current, fI.fotogramas, { duration: Math.min(fI.duracion, 600), easing: "linear" });
      await anima(r.fajaD.current, fD.fotogramas, { duration: Math.min(fD.duracion, 600), easing: "linear" });
      const cI = fotogramasCaida({ alto: 520, deriva: -70, giro: -24, ms: 1050 });
      const cD = fotogramasCaida({ alto: 560, deriva: 80, giro: 20, ms: 1100 });
      void anima(r.fajaI.current, cI.fotogramas.map((f) => ({ ...f, transform: `translateX(-9%) rotate(-5deg) ${String(f.transform)}` })), { duration: cI.duracion, easing: "linear" });
      void anima(r.fajaD.current, cD.fotogramas.map((f) => ({ ...f, transform: `translateX(9%) rotate(5deg) ${String(f.transform)}` })), { duration: cD.duracion, easing: "linear" });
      await espera(380);
      if (!vivo()) return;
      void anima(r.interior.current, [{ filter: "blur(1.4px)" }, { filter: "blur(0)" }], { duration: 1500, delay: 300, easing: "ease-out" });
      // la vitela se levanta desde abajo, curvándose (muelle sobre el ángulo total)
      await new Promise<void>((ok) => {
        let x = 0;
        let v = 0;
        let ultimo = performance.now();
        const paso = (t: number) => {
          if (!vivo()) return ok();
          const dt = Math.min(0.033, (t - ultimo) / 1000);
          ultimo = t;
          for (let i = 0; i < 4; i++) {
            const a = -26 * (x - 1) - 7.2 * v;
            v += (a * dt) / 4;
            x += (v * dt) / 4;
          }
          const total = x * 182;
          tiras.current.forEach((el, k) => el?.style.setProperty("transform", `rotateX(${(total * (PESOS[k] ?? 0)).toFixed(2)}deg)`));
          if (r.vitela.current) r.vitela.current.style.opacity = String(Math.max(0, Math.min(1, 1.6 - x * 1.4)));
          if (x > 0.98 && Math.abs(v) < 0.05) return ok();
          marco = requestAnimationFrame(paso);
        };
        marco = requestAnimationFrame(paso);
      });
      if (!vivo()) return;
      setDesvelada(true);
      onFin?.();
    })();
    return () => {
      detener();
      cancelAnimationFrame(marco);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const mono = monograma(p);
  const n = FUENTES[p.fuenteNombres];
  const faja = FAJAS.find((x) => x.id === p.faja)?.color ?? "#5e1f2b";
  const base = n.tipo === "caligrafia" ? 13 : 13;
  const sello = (
    <span className={`${s.dSelloCara} ${s.metalFondo} ${s[`metal_${p.acabado}`]}`}>
      <span className={s.dSelloMono} style={{ fontFamily: n.familia, textTransform: n.mayusculas ? "uppercase" : "none", fontSize: n.tipo === "caligrafia" ? `${8 * n.escala}cqw` : "5.6cqw" }}>
        {mono}
      </span>
    </span>
  );
  return (
    <Marco tipo="D" p={p} refTarjeta={r.tarjeta} style={{ ["--faja" as string]: faja } as CSSProperties}>
      <span className={`${s.dMarco} ${s.metalFondo} ${s[`metal_${p.acabado}`]}`} aria-hidden />
      <div ref={r.interior} className={s.dInterior}>
        {/* el conector gigante en oro, casi transparente, une los dos nombres por detrás */}
        <span className={`${s.metal} ${s[`metal_${p.acabado}`]} ${s.dY}`} style={{ fontFamily: n.tipo === "caligrafia" ? n.familia : FUENTES[p.fuenteTexto].familia, fontStyle: n.tipo === "caligrafia" ? "normal" : "italic" }} aria-hidden>
          {p.conector}
        </span>
        <span className={`${s.metal} ${s[`metal_${p.acabado}`]} ${s.dMono}`} style={{ fontFamily: n.familia, textTransform: n.mayusculas ? "uppercase" : "none", fontSize: n.tipo === "caligrafia" ? `${9 * n.escala}cqw` : "6cqw" }} aria-hidden>
          {mono}
        </span>
        <p style={estiloTexto(p, "antes", 0.95)} className={s.linea}>
          {p.frase}
        </p>
        <Ajustado clave={claveNombres(p, p.nombreA)} className={s.dNombreA} style={{ ...estiloNombres(p, base * 1.12), textAlign: "left" }} ancho={0.8}>
          {p.nombreA}
        </Ajustado>
        <Ajustado clave={claveNombres(p, p.nombreB)} className={s.dNombreB} style={{ ...estiloNombres(p, base * 1.12), textAlign: "right" }} ancho={0.8}>
          {p.nombreB}
        </Ajustado>
        <div className={s.dFecha}>
          <FechaPartida p={p} escala={0.9} />
        </div>
        <p style={estiloTexto(p, "lugar", 0.95)} className={s.linea}>
          {p.lugar}
        </p>
      </div>
      {!desvelada && (
        <div className={s.dCapas} data-capas>
          <div ref={r.vitela} className={s.dVitelaCaja} aria-hidden>
            <Vitela tiras={tiras} texto={fechaCorta(p.fecha)} />
          </div>
          <div ref={r.fajaI} className={`${s.dFaja} ${s.dFajaI}`} aria-hidden />
          <div ref={r.fajaD} className={`${s.dFaja} ${s.dFajaD}`} aria-hidden />
          <div ref={r.sello} className={s.dSello} aria-hidden>
            <div ref={r.selloI} className={`${s.dSelloMitad} ${s.dSelloI}`}>
              {sello}
            </div>
            <div ref={r.selloD} className={`${s.dSelloMitad} ${s.dSelloD}`}>
              {sello}
            </div>
          </div>
        </div>
      )}
    </Marco>
  );
}

export const TARJETAS: Record<TarjetaId, (props: PropsTarjeta) => React.JSX.Element> = { A: TarjetaA, B: TarjetaB, C: TarjetaC, D: TarjetaD, E: TarjetaE };
