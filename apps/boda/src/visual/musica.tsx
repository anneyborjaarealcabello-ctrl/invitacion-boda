"use client";

/**
 * Música ambiental de la invitación (V0.1 · DP-1, DP-2). Mecanismo real con <audio>:
 * - Empieza por defecto al tocar el lacre: `iniciarConGesto()` se llama de forma síncrona dentro
 *   del toque, que es lo que exigen los navegadores para reproducir sonido.
 * - Opción visible «Entrar sin música» (sin ventanas obligatorias).
 * - Entrada con fundido; después, reproducir/pausar y volumen donde el sistema lo permite (en
 *   iPhone/iPad el volumen no se puede cambiar desde una web: se oculta el control).
 * - Si no hay pista, el navegador bloquea el sonido o el archivo falla, la apertura sigue igual y
 *   el control lo dice con claridad. Nunca simula que suena.
 *
 * Música ambiental ≠ playlist colaborativa: esta es la que eligen los novios para la invitación;
 * la playlist recoge sugerencias de los invitados (otra función, fuera de V0.1).
 */
import { useCallback, useEffect, useRef, useState } from "react";

export interface PistaMusica {
  src: string;
  /** Tipo MIME de `src`; si se indica, el navegador elige entre `src` y `alternativa` */
  tipo?: string;
  /** Segundo formato para navegadores que no admiten el primero (p. ej., MP3 si no hay Ogg) */
  alternativa?: { src: string; tipo: string };
  titulo: string;
  autor: string;
  licencia: string;
  atribucion?: string;
  /** Segundo en que empieza a sonar (se salta el silencio inicial); también al volver a empezar */
  inicio?: number;
}

export type EstadoMusica = "sin-pista" | "lista" | "sonando" | "pausada" | "bloqueada" | "error";
export type EstadoTono = "inactivo" | "sonando" | "ok" | "fallo";

declare global {
  interface Window {
    /** Solo pruebas automáticas: sustituye la pista por una señal técnica generada en el navegador */
    __EU_PISTA_PRUEBA__?: string;
  }
}

const VOLUMEN_INICIAL = 0.75;
const FUNDIDO_MS = 1600;

export function useMusica(pistaAprobada: PistaMusica | null, volumenInicial = VOLUMEN_INICIAL) {
  const audio = useRef<HTMLAudioElement>(null);
  const fundido = useRef<ReturnType<typeof setInterval> | undefined>(undefined);
  const [pista, setPista] = useState<PistaMusica | null>(pistaAprobada);
  const [estado, setEstado] = useState<EstadoMusica>(pistaAprobada ? "lista" : "sin-pista");
  const [conMusica, setConMusica] = useState(true);
  const [volumen, setVolumenEstado] = useState(volumenInicial);
  const [volumenAjustable, setVolumenAjustable] = useState(true);
  const [tono, setTono] = useState<EstadoTono>("inactivo");

  // Señal técnica inyectada por las pruebas (nunca en uso normal)
  useEffect(() => {
    const prueba = window.__EU_PISTA_PRUEBA__;
    if (prueba) {
      setPista({ src: prueba, titulo: "Señal técnica de prueba", autor: "Generada en el navegador", licencia: "—" });
      setEstado("lista");
    }
  }, []);

  // ¿Se puede cambiar el volumen? (iOS lo ignora: siempre vale 1)
  useEffect(() => {
    const a = audio.current;
    if (!a) return;
    a.volume = 0.5;
    setVolumenAjustable(Math.abs(a.volume - 0.5) < 0.01);
    a.volume = volumenInicial;
  }, [pista, volumenInicial]);

  const pararFundido = () => {
    if (fundido.current) clearInterval(fundido.current);
    fundido.current = undefined;
  };

  const fundirHasta = useCallback((objetivo: number) => {
    const a = audio.current;
    if (!a) return;
    pararFundido();
    const inicio = performance.now();
    const desde = a.volume;
    fundido.current = setInterval(() => {
      const t = Math.min(1, (performance.now() - inicio) / FUNDIDO_MS);
      a.volume = desde + (objetivo - desde) * t;
      if (t >= 1) pararFundido();
    }, 50);
  }, []);

  /** Debe llamarse de forma síncrona dentro del toque del lacre. Nunca lanza errores. */
  const iniciarConGesto = useCallback(() => {
    const a = audio.current;
    if (!a || !pista || !conMusica) return;
    try {
      if (volumenAjustable) a.volume = 0;
      // sin el silencio inicial de la canción: se oye nada más abrir el sobre
      if (pista.inicio && a.currentTime < pista.inicio) {
        try {
          a.currentTime = pista.inicio;
        } catch {
          // si aún no se puede saltar, empieza desde el principio
        }
      }
      const p = a.play();
      void p
        ?.then(() => {
          if (volumenAjustable) fundirHasta(volumen);
        })
        .catch(() => setEstado("bloqueada"));
    } catch {
      setEstado("bloqueada");
    }
  }, [pista, conMusica, volumenAjustable, volumen, fundirHasta]);

  const alternar = useCallback(() => {
    const a = audio.current;
    if (!a || !pista) return;
    if (a.paused) {
      a.volume = volumen;
      a.play().catch(() => setEstado("bloqueada"));
    } else {
      pararFundido();
      a.pause();
    }
  }, [pista, volumen]);

  const setVolumen = useCallback((v: number) => {
    setVolumenEstado(v);
    pararFundido();
    if (audio.current) audio.current.volume = v;
  }, []);

  /** Prueba del dispositivo: un tono técnico de 2 s generado en el navegador (no es la música). */
  const probarTono = useCallback(() => {
    try {
      const t = new Audio(tonoTecnico());
      t.volume = 0.4;
      setTono("sonando");
      t.addEventListener("ended", () => setTono("ok"), { once: true });
      t.play().catch(() => setTono("fallo"));
    } catch {
      setTono("fallo");
    }
  }, []);

  useEffect(() => () => pararFundido(), []);

  // Con varios formatos, el error llega al último <source> (el <audio> no lo recibe)
  const fallo = () => setEstado("error");
  const elemento = pista ? (
    <audio
      ref={audio}
      src={pista.tipo ? undefined : pista.src}
      preload="auto"
      loop={!pista.inicio}
      data-testid="audio-musica"
      onLoadedMetadata={(e) => {
        // deja la canción ya colocada en su inicio, para que el toque del lacre solo tenga que darle al play
        if (pista.inicio && e.currentTarget.paused && e.currentTarget.currentTime < pista.inicio) e.currentTarget.currentTime = pista.inicio;
      }}
      onEnded={(e) => {
        // vuelve a empezar donde empieza a sonar (no desde el silencio)
        e.currentTarget.currentTime = pista.inicio ?? 0;
        void e.currentTarget.play().catch(() => undefined);
      }}
      onPlaying={() => setEstado("sonando")}
      onPause={() => setEstado((e) => (e === "error" ? e : "pausada"))}
      onError={fallo}
      hidden
    >
      {pista.tipo && <source src={pista.src} type={pista.tipo} onError={pista.alternativa ? undefined : fallo} />}
      {pista.tipo && pista.alternativa && <source src={pista.alternativa.src} type={pista.alternativa.tipo} onError={fallo} />}
    </audio>
  ) : null;

  return { pista, estado, conMusica, setConMusica, iniciarConGesto, alternar, volumen, setVolumen, volumenAjustable, tono, probarTono, elemento };
}

export type Musica = ReturnType<typeof useMusica>;

/** Tono técnico: acorde suave (do–mi) de 2 s con entrada y salida, en WAV PCM generado al momento. */
function tonoTecnico(): string {
  const frecuencia = 44100;
  const segundos = 2;
  const n = frecuencia * segundos;
  const datos = new DataView(new ArrayBuffer(44 + n * 2));
  const texto = (o: number, s: string) => [...s].forEach((c, i) => datos.setUint8(o + i, c.charCodeAt(0)));
  texto(0, "RIFF");
  datos.setUint32(4, 36 + n * 2, true);
  texto(8, "WAVE");
  texto(12, "fmt ");
  datos.setUint32(16, 16, true);
  datos.setUint16(20, 1, true);
  datos.setUint16(22, 1, true);
  datos.setUint32(24, frecuencia, true);
  datos.setUint32(28, frecuencia * 2, true);
  datos.setUint16(32, 2, true);
  datos.setUint16(34, 16, true);
  texto(36, "data");
  datos.setUint32(40, n * 2, true);
  for (let i = 0; i < n; i++) {
    const t = i / frecuencia;
    const envolvente = Math.min(1, t / 0.15, (segundos - t) / 0.6);
    const muestra = (Math.sin(2 * Math.PI * 523.25 * t) + 0.7 * Math.sin(2 * Math.PI * 659.25 * t)) * 0.25 * envolvente;
    datos.setInt16(44 + i * 2, Math.max(-1, Math.min(1, muestra)) * 32767, true);
  }
  let binario = "";
  const bytes = new Uint8Array(datos.buffer);
  for (let i = 0; i < bytes.length; i += 0x8000) binario += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return `data:audio/wav;base64,${btoa(binario)}`;
}
