"use client";

/**
 * Editor · tarjeta E (Retablo): elegir la imagen del retablo cerrado (de vuestras fotos) y marcar
 * encima las puertas, la junta entre las dos hojas y la manija, arrastrando o con las flechas.
 */
import { useRef, useState } from "react";
import { MARCAS_RETABLO_EJEMPLO, type Retablo } from "@/contenido/modelo";
import { arteDe } from "@/visual/tarjetas/retablo";
import { ElegirDeBiblioteca, refDesde } from "./fotos";
import s from "./editor.module.css";
import r from "./retablo.module.css";

type Asa = "esquina1" | "esquina2" | "junta" | "manija";
const limitar = (v: number, a = 0, b = 100) => Math.min(b, Math.max(a, Math.round(v * 10) / 10));

export function ConfigurarRetablo({ valor, onCambio }: { valor: Retablo; onCambio: (v: Retablo) => void }) {
  const lienzo = useRef<HTMLDivElement>(null);
  const [asa, setAsa] = useState<Asa | null>(null);
  const [elegir, setElegir] = useState(false);
  const arte = arteDe(valor);
  const { puertas: P, junta: J, manija: M } = valor;

  const mover = (cual: Asa, px: number, py: number) => {
    const fin = { x: P.x + P.w, y: P.y + P.h };
    if (cual === "esquina1") {
      const x = limitar(px, 0, fin.x - 4);
      const y = limitar(py, 0, fin.y - 4);
      onCambio({ ...valor, puertas: { x, y, w: limitar(fin.x - x, 1), h: limitar(fin.y - y, 1) }, junta: limitar(J, x + 1, fin.x - 1) });
    } else if (cual === "esquina2") {
      const w = limitar(px - P.x, 4, 100 - P.x);
      onCambio({ ...valor, puertas: { ...P, w, h: limitar(py - P.y, 4, 100 - P.y) }, junta: limitar(J, P.x + 1, P.x + w - 1) });
    } else if (cual === "junta") {
      onCambio({ ...valor, junta: limitar(px, P.x + 1, fin.x - 1) });
    } else {
      onCambio({ ...valor, manija: { ...M, x: limitar(px), y: limitar(py) } });
    }
  };

  const teclas = (cual: Asa) => (e: React.KeyboardEvent) => {
    const d = ({ ArrowLeft: [-0.5, 0], ArrowRight: [0.5, 0], ArrowUp: [0, -0.5], ArrowDown: [0, 0.5] } as Record<string, [number, number]>)[e.key];
    if (!d) return;
    e.preventDefault();
    const punto: Record<Asa, [number, number]> = { esquina1: [P.x, P.y], esquina2: [P.x + P.w, P.y + P.h], junta: [J, P.y], manija: [M.x, M.y] };
    mover(cual, punto[cual][0] + d[0], punto[cual][1] + d[1]);
  };

  const asaProps = (cual: Asa, etiqueta: string) => ({
    type: "button" as const,
    className: r.asa,
    "data-asa": cual,
    "aria-label": `${etiqueta} (muévela con las flechas)`,
    onPointerDown: (e: React.PointerEvent) => {
      e.preventDefault();
      lienzo.current?.setPointerCapture(e.pointerId);
      setAsa(cual);
    },
    onKeyDown: teclas(cual),
  });

  return (
    <div className={r.config} data-testid="config-retablo">
      <p className={s.campo} style={{ margin: 0 }}>
        <span>Imagen del retablo</span>
      </p>
      <p className={s.nota}>
        {valor.imagen ? "Vuestra imagen. " : "Ahora se ve el retablo de ejemplo. "}
        Usad una foto o ilustración del retablo <strong>cerrado</strong> y de frente. Después arrastrad los puntos: los <strong>azules</strong> a las esquinas de las puertas, el <strong>naranja de arriba</strong> a la línea entre las dos puertas y el <strong>naranja del centro</strong> a la manija.
      </p>
      <div className={s.acciones}>
        <button type="button" className={s.botonClaro} onClick={() => setElegir(true)}>
          {valor.imagen ? "Cambiar imagen" : "Elegir o subir imagen"}
        </button>
        {valor.imagen && (
          <button type="button" className={s.mini} onClick={() => onCambio({ imagen: null, ...MARCAS_RETABLO_EJEMPLO })}>
            Volver al de ejemplo
          </button>
        )}
      </div>

      <div
        ref={lienzo}
        className={r.lienzo}
        style={{ aspectRatio: `${arte.cerrado.ancho} / ${arte.cerrado.alto}` }}
        onPointerMove={(e) => {
          if (!asa) return;
          const b = lienzo.current?.getBoundingClientRect();
          if (b) mover(asa, ((e.clientX - b.left) / b.width) * 100, ((e.clientY - b.top) / b.height) * 100);
        }}
        onPointerUp={() => setAsa(null)}
        onPointerCancel={() => setAsa(null)}
      >
        {/* eslint-disable-next-line @next/next/no-img-element -- imagen ya optimizada */}
        <img src={arte.cerrado.src} alt="El retablo cerrado, para marcar sus puertas y su manija" draggable={false} />
        <div className={r.marcaPuertas} style={{ left: `${P.x}%`, top: `${P.y}%`, width: `${P.w}%`, height: `${P.h}%` }} aria-hidden />
        <div className={r.marcaJunta} style={{ left: `${J}%`, top: `${P.y}%`, height: `${P.h}%` }} aria-hidden />
        <div className={r.marcaManija} style={{ left: `${M.x}%`, top: `${M.y}%`, width: `${M.r * 2}%` }} aria-hidden />
        <button {...asaProps("esquina1", "Esquina de arriba a la izquierda de las puertas")} style={{ left: `${P.x}%`, top: `${P.y}%` }} />
        <button {...asaProps("esquina2", "Esquina de abajo a la derecha de las puertas")} style={{ left: `${P.x + P.w}%`, top: `${P.y + P.h}%` }} />
        <button {...asaProps("junta", "Línea entre las dos puertas")} style={{ left: `${J}%`, top: `${P.y + P.h * 0.12}%` }} />
        <button {...asaProps("manija", "Centro de la manija")} style={{ left: `${M.x}%`, top: `${M.y}%` }} />
      </div>

      <label className={s.campo}>
        <span>Tamaño de la manija</span>
        <input type="range" min={2} max={15} step={0.5} value={M.r} onChange={(e) => onCambio({ ...valor, manija: { ...M, r: Number(e.target.value) } })} />
      </label>
      <p className={s.nota}>La foto de dentro del retablo es la «Foto de la tarjeta» (si no elegís ninguna, se usa vuestra foto principal).</p>

      <ElegirDeBiblioteca
        abierto={elegir}
        onCerrar={() => setElegir(false)}
        onElegir={(f) => {
          // nueva imagen: marcas de partida razonables, que luego se ajustan
          onCambio({ imagen: { ...refDesde(f), alt: "Retablo" }, puertas: { x: 12, y: 30, w: 76, h: 60 }, junta: 50, manija: { x: 50, y: 60, r: 5 } });
          setElegir(false);
        }}
      />
    </div>
  );
}
