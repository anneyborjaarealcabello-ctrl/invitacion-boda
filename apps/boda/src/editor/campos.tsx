"use client";

/** Campos sencillos del editor: texto, texto largo, hora, fecha y listas que se pueden ordenar */
import type { ReactNode } from "react";
import s from "./editor.module.css";

export function Texto({ etiqueta, valor, onCambio, max, ancho, placeholder, tipo = "text", ayuda }: { etiqueta: string; valor: string; onCambio: (v: string) => void; max?: number; ancho?: boolean; placeholder?: string; tipo?: "text" | "url" | "time" | "date" | "tel"; ayuda?: string }) {
  return (
    <label className={`${s.campo} ${ancho ? s.campoAncho : ""}`}>
      <span>{etiqueta}</span>
      <input type={tipo} value={valor} maxLength={max} placeholder={placeholder} onChange={(e) => onCambio(e.target.value)} autoComplete="off" />
      {ayuda && <small>{ayuda}</small>}
    </label>
  );
}

export function TextoLargo({ etiqueta, valor, onCambio, max, placeholder, filas = 4 }: { etiqueta: string; valor: string; onCambio: (v: string) => void; max?: number; placeholder?: string; filas?: number }) {
  return (
    <label className={`${s.campo} ${s.campoAncho}`}>
      <span>{etiqueta}</span>
      <textarea value={valor} maxLength={max} rows={filas} placeholder={placeholder} onChange={(e) => onCambio(e.target.value)} />
    </label>
  );
}

export function Bloque({ titulo, ayuda, children }: { titulo: string; ayuda?: ReactNode; children: ReactNode }) {
  return (
    <section className={s.bloque}>
      <h2 className={s.bloqueTitulo}>{titulo}</h2>
      {ayuda && <p className={s.ayuda}>{ayuda}</p>}
      {children}
    </section>
  );
}

/** Lista de elementos con añadir, quitar y mover */
export function Lista<T extends { id: string }>({ elementos, onCambio, nuevo, nombre, max, render }: { elementos: T[]; onCambio: (l: T[]) => void; nuevo: () => T; nombre: string; max: number; render: (e: T, cambiar: (parcial: Partial<T>) => void, i: number) => ReactNode }) {
  const mover = (i: number, d: -1 | 1) => {
    const j = i + d;
    if (j < 0 || j >= elementos.length) return;
    const l = [...elementos];
    [l[i], l[j]] = [l[j]!, l[i]!];
    onCambio(l);
  };
  return (
    <div style={{ display: "grid", gap: 12 }}>
      <ol className={s.lista}>
        {elementos.map((e, i) => (
          <li key={e.id} className={s.elemento}>
            <div className={s.elementoCabecera}>
              <span>
                {nombre} {i + 1}
              </span>
              <span className={s.acciones}>
                <button type="button" className={s.mini} onClick={() => mover(i, -1)} disabled={i === 0} aria-label={`Subir ${nombre} ${i + 1}`}>
                  ↑
                </button>
                <button type="button" className={s.mini} onClick={() => mover(i, 1)} disabled={i === elementos.length - 1} aria-label={`Bajar ${nombre} ${i + 1}`}>
                  ↓
                </button>
                <button
                  type="button"
                  className={s.mini}
                  onClick={() => {
                    if (window.confirm(`¿Quitar ${nombre.toLowerCase()} ${i + 1}?`)) onCambio(elementos.filter((x) => x.id !== e.id));
                  }}
                  aria-label={`Quitar ${nombre} ${i + 1}`}
                >
                  Quitar
                </button>
              </span>
            </div>
            {render(e, (parcial) => onCambio(elementos.map((x) => (x.id === e.id ? { ...x, ...parcial } : x))), i)}
          </li>
        ))}
      </ol>
      {elementos.length < max && (
        <p>
          <button type="button" className={s.botonClaro} onClick={() => onCambio([...elementos, nuevo()])}>
            + Añadir {nombre.toLowerCase()}
          </button>
        </p>
      )}
    </div>
  );
}
