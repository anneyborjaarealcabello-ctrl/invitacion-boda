"use client";

/**
 * Fotos en el editor: biblioteca común (las fotos se suben una vez y se usan donde se quiera),
 * subida desde el ordenador o el móvil y encuadre (tocar el punto importante y acercar).
 */
import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { borrarArchivoAccion } from "@/acciones/editor";
import { subirArchivo } from "./subir";
import type { RefFoto } from "@/contenido/modelo";
import { urlFoto } from "@/visual/piezas";
import s from "./editor.module.css";

export interface FotoBiblioteca {
  id: string;
  clave: string;
  ancho: number;
  alto: number;
  nombreOriginal: string;
}

interface Biblioteca {
  fotos: FotoBiblioteca[];
  subir: (archivos: FileList | File[]) => Promise<FotoBiblioteca[]>;
  borrar: (f: FotoBiblioteca) => Promise<void>;
  subiendo: number;
  error: string | null;
}

const Ctx = createContext<Biblioteca | null>(null);
export const useBiblioteca = () => useContext(Ctx)!;

export function ProveedorBiblioteca({ inicial, children, alBorrar }: { inicial: FotoBiblioteca[]; children: ReactNode; alBorrar: (clave: string) => void }) {
  const [fotos, setFotos] = useState(inicial);
  const [subiendo, setSubiendo] = useState(0);
  const [error, setError] = useState<string | null>(null);

  const subir = async (archivos: FileList | File[]) => {
    const lista = Array.from(archivos);
    const nuevas: FotoBiblioteca[] = [];
    setError(null);
    setSubiendo((n) => n + lista.length);
    for (const a of lista) {
      try {
        const r = await subirArchivo(a, "foto");
        if (r.ok && "ancho" in r.datos) nuevas.push({ id: r.datos.id, clave: r.datos.clave, ancho: r.datos.ancho, alto: r.datos.alto, nombreOriginal: a.name });
        else if (!r.ok) setError(`${a.name}: ${r.error}`);
      } catch {
        setError(`${a.name}: no se ha podido subir (¿pesa más de 20 MB o se ha cortado la conexión?).`);
      } finally {
        setSubiendo((n) => n - 1);
      }
    }
    setFotos((f) => [...nuevas, ...f]);
    return nuevas;
  };

  const borrar = async (f: FotoBiblioteca) => {
    await borrarArchivoAccion(f.id);
    setFotos((l) => l.filter((x) => x.id !== f.id));
    alBorrar(f.clave);
  };

  return <Ctx.Provider value={{ fotos, subir, borrar, subiendo, error }}>{children}</Ctx.Provider>;
}

export const refDesde = (f: FotoBiblioteca): RefFoto => ({ clave: f.clave, ancho: f.ancho, alto: f.alto, x: 50, y: 50, zoom: 1, alt: "", pie: "" });

/** Botón «Subir fotos» (varias a la vez; en el móvil abre la galería o la cámara) */
export function SubirFotos({ alSubir, multiple = true, texto = "Subir fotos" }: { alSubir?: (f: FotoBiblioteca[]) => void; multiple?: boolean; texto?: string }) {
  const b = useBiblioteca();
  const input = useRef<HTMLInputElement>(null);
  return (
    <span className={s.acciones}>
      <button type="button" className={s.botonOscuro} onClick={() => input.current?.click()} disabled={b.subiendo > 0}>
        {b.subiendo > 0 ? `Subiendo ${b.subiendo}…` : texto}
      </button>
      <input
        ref={input}
        type="file"
        // sin HEIC: así el iPhone convierte la foto a JPG al subirla
        accept="image/jpeg,image/png,image/webp"
        multiple={multiple}
        hidden
        onChange={async (e) => {
          const archivos = e.target.files;
          if (!archivos?.length) return;
          const nuevas = await b.subir(archivos);
          e.target.value = "";
          alSubir?.(nuevas);
        }}
        data-testid="subir-foto"
      />
    </span>
  );
}

/** Elegir una foto de la biblioteca (diálogo) */
export function ElegirDeBiblioteca({ abierto, onCerrar, onElegir }: { abierto: boolean; onCerrar: () => void; onElegir: (f: FotoBiblioteca) => void }) {
  const b = useBiblioteca();
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    if (abierto && ref.current && !ref.current.open) ref.current.showModal();
    if (!abierto && ref.current?.open) ref.current.close();
  }, [abierto]);
  return (
    <dialog ref={ref} className={s.dialogo} onClose={onCerrar} aria-label="Vuestras fotos">
      <div style={{ display: "grid", gap: 12 }}>
        <div className={s.acciones} style={{ justifyContent: "space-between" }}>
          <h2 className={s.bloqueTitulo}>Vuestras fotos</h2>
          <button type="button" className={s.mini} onClick={onCerrar}>
            Cerrar
          </button>
        </div>
        <SubirFotos texto="Subir nuevas" alSubir={(n) => n[0] && n.length === 1 && onElegir(n[0])} />
        {b.error && <p className={s.error}>{b.error}</p>}
        {b.fotos.length === 0 ? (
          <p className={s.ayuda}>Todavía no hay fotos. Subid las que queráis: quedan guardadas aquí para usarlas en cualquier apartado.</p>
        ) : (
          <div className={s.biblioteca}>
            {b.fotos.map((f) => (
              <button key={f.id} type="button" className={s.miniatura} onClick={() => onElegir(f)} aria-label={`Elegir ${f.nombreOriginal}`}>
                {/* eslint-disable-next-line @next/next/no-img-element -- miniatura ya optimizada */}
                <img src={`/archivos/${f.clave}-400.webp`} alt="" loading="lazy" />
              </button>
            ))}
          </div>
        )}
      </div>
    </dialog>
  );
}

/**
 * Hueco para una foto en un sitio concreto (tarjeta A, un capítulo, la portada…): elegir, cambiar,
 * quitar y encuadrar. El encuadre se hace tocando el punto que debe quedar siempre a la vista.
 */
export function SelectorFoto({ valor, onCambio, etiqueta, proporcion = "4 / 5" }: { valor: RefFoto | null; onCambio: (f: RefFoto | null) => void; etiqueta: string; proporcion?: string }) {
  const [elegir, setElegir] = useState(false);
  const caja = useRef<HTMLDivElement>(null);
  const arrastrando = useRef(false);

  const fijarPunto = (clientX: number, clientY: number) => {
    const r = caja.current?.getBoundingClientRect();
    if (!r || !valor) return;
    const x = Math.round(Math.min(100, Math.max(0, ((clientX - r.left) / r.width) * 100)));
    const y = Math.round(Math.min(100, Math.max(0, ((clientY - r.top) / r.height) * 100)));
    onCambio({ ...valor, x, y });
  };

  return (
    <div className={s.selectorFoto}>
      {valor ? (
        <div
          ref={caja}
          className={s.encuadre}
          style={{ aspectRatio: proporcion }}
          onPointerDown={(e) => {
            arrastrando.current = true;
            e.currentTarget.setPointerCapture(e.pointerId);
            fijarPunto(e.clientX, e.clientY);
          }}
          onPointerMove={(e) => arrastrando.current && fijarPunto(e.clientX, e.clientY)}
          onPointerUp={() => (arrastrando.current = false)}
          role="img"
          aria-label={`${etiqueta}: toca el punto que debe quedar siempre a la vista`}
        >
          {/* eslint-disable-next-line @next/next/no-img-element -- vista del encuadre */}
          <img src={urlFoto(valor, 800)} alt="" style={{ objectPosition: `${valor.x}% ${valor.y}%`, transform: `scale(${valor.zoom})`, transformOrigin: `${valor.x}% ${valor.y}%` }} />
          <span className={s.punto} style={{ left: `${valor.x}%`, top: `${valor.y}%` }} aria-hidden />
        </div>
      ) : (
        <div className={s.vacio} style={{ aspectRatio: proporcion }}>
          Sin foto
        </div>
      )}
      <div style={{ display: "grid", gap: 10 }}>
        <p className={s.campo} style={{ margin: 0 }}>
          <span>{etiqueta}</span>
        </p>
        <div className={s.acciones}>
          <button type="button" className={s.botonClaro} onClick={() => setElegir(true)}>
            {valor ? "Cambiar foto" : "Elegir o subir foto"}
          </button>
          {valor && (
            <button type="button" className={s.mini} onClick={() => onCambio(null)}>
              Quitar
            </button>
          )}
        </div>
        {valor && (
          <>
            <p className={s.nota}>Toca o arrastra sobre la foto para marcar lo más importante (por ejemplo, vuestras caras).</p>
            <label className={s.campo}>
              <span>Acercar ({Math.round(valor.zoom * 100)} %)</span>
              <input type="range" min={1} max={2.5} step={0.05} value={valor.zoom} onChange={(e) => onCambio({ ...valor, zoom: Number(e.target.value) })} />
            </label>
            <label className={s.campo}>
              <span>Descripción (para quien no puede ver la foto)</span>
              <input value={valor.alt} maxLength={200} placeholder="Por ejemplo: Borja y Anne en la playa" onChange={(e) => onCambio({ ...valor, alt: e.target.value })} />
            </label>
          </>
        )}
      </div>
      <ElegirDeBiblioteca
        abierto={elegir}
        onCerrar={() => setElegir(false)}
        onElegir={(f) => {
          onCambio({ ...refDesde(f), alt: valor?.alt ?? "", pie: valor?.pie ?? "" });
          setElegir(false);
        }}
      />
    </div>
  );
}
