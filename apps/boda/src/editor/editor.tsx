"use client";

/** Editor privado: índice de hojas a la izquierda y la hoja elegida; todo se guarda solo */
import { useEffect, useState } from "react";
import type { Contenido } from "@/contenido/modelo";
import { useContenido } from "./estado";
import { ProveedorBiblioteca, type FotoBiblioteca } from "./fotos";
import { HojaApartados, HojaConfirmaciones, HojaDiseno, HojaFotos, HojaHistoria, HojaInformacion, HojaLugares, HojaMusica, HojaTextos } from "./hojas";
import s from "./editor.module.css";
import { detectarInicio } from "./silencio";

const HOJAS = [
  { id: "diseno", nombre: "Tarjeta y letras", Hoja: HojaDiseno },
  { id: "textos", nombre: "Textos", Hoja: HojaTextos },
  { id: "historia", nombre: "Nuestra historia", Hoja: HojaHistoria },
  { id: "fotos", nombre: "Fotos", Hoja: HojaFotos },
  { id: "lugares", nombre: "Lugares y horarios", Hoja: HojaLugares },
  { id: "informacion", nombre: "Información práctica", Hoja: HojaInformacion },
  { id: "musica", nombre: "Música", Hoja: HojaMusica },
  { id: "apartados", nombre: "Apartados", Hoja: HojaApartados },
  { id: "confirmaciones", nombre: "Confirmaciones", Hoja: HojaConfirmaciones },
] as const;

const TEXTO_GUARDADO = {
  guardado: "Todo guardado ✓",
  pendiente: "Guardando…",
  guardando: "Guardando…",
  error: "No se ha podido guardar",
  conflicto: "Cambiado desde otro dispositivo",
};

/** Quita una foto borrada de todos los sitios donde se usaba */
function sinFoto(c: Contenido, clave: string): Contenido {
  const fuera = <T extends { clave: string } | null>(f: T) => (f && f.clave === clave ? null : f);
  return {
    ...c,
    portada: fuera(c.portada),
    presentacion: { ...c.presentacion, foto: fuera(c.presentacion.foto) },
    diseno: { ...c.diseno, foto: fuera(c.diseno.foto), retablo: { ...c.diseno.retablo, imagen: fuera(c.diseno.retablo.imagen) } },
    historia: { ...c.historia, capitulos: c.historia.capitulos.map((x) => ({ ...x, foto: fuera(x.foto) })) },
    fotos: { ...c.fotos, lista: c.fotos.lista.filter((x) => x.clave !== clave) },
    ceremonia: { ...c.ceremonia, foto: fuera(c.ceremonia.foto) },
    banquete: { ...c.banquete, foto: fuera(c.banquete.foto) },
  };
}

export function Editor({ inicial, version, biblioteca }: { inicial: Contenido; version: number; biblioteca: FotoBiblioteca[] }) {
  const { c, cambiar, estado, error } = useContenido(inicial, version);
  const [hoja, setHoja] = useState<(typeof HOJAS)[number]["id"]>("diseno");
  const actual = HOJAS.find((h) => h.id === hoja) ?? HOJAS[0];

  // la primera vez que hay canción propia, se mide dónde empieza a sonar (para saltar el silencio
  // inicial): así la música se oye nada más abrir el sobre, sin tener que tocar nada más
  const propia = c.musica.propia;
  useEffect(() => {
    if (!propia || propia.analizada) return;
    let vivo = true;
    const guardar = (inicio?: number) =>
      vivo && cambiar((x) => (x.musica.propia?.clave === propia.clave ? { ...x, musica: { ...x.musica, propia: { ...x.musica.propia, inicio: inicio ?? x.musica.propia.inicio, analizada: true } } } : x));
    detectarInicio(`/archivos/${propia.clave}`).then(guardar, () => guardar());
    return () => {
      vivo = false;
    };
    // solo cuando cambia el archivo
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [propia?.clave, propia?.analizada]);

  // la hoja abierta se recuerda en la dirección (#fotos, #musica…)
  useEffect(() => {
    const h = window.location.hash.slice(1);
    if (HOJAS.some((x) => x.id === h)) setHoja(h as typeof hoja);
  }, []);

  return (
    <ProveedorBiblioteca inicial={biblioteca} alBorrar={(clave) => cambiar((x) => sinFoto(x, clave))}>
      <div className={s.editor}>
        <nav className={s.indice} aria-label="Partes de la invitación">
          {HOJAS.map((h) => (
            <button
              key={h.id}
              type="button"
              aria-current={h.id === hoja ? "true" : undefined}
              onClick={() => {
                setHoja(h.id);
                window.history.replaceState(null, "", `#${h.id}`);
                window.scrollTo({ top: 0 });
              }}
              data-hoja={h.id}
            >
              {h.nombre}
            </button>
          ))}
          <p className={s.guardado} data-estado={estado} role="status" aria-live="polite" data-testid="estado-guardado">
            {TEXTO_GUARDADO[estado]}
          </p>
        </nav>
        <div className={s.hoja}>
          {estado === "conflicto" && (
            <p className={s.error} role="alert">
              La invitación se ha cambiado desde otro dispositivo (¿estáis editando los dos a la vez?). Para no perder nada,{" "}
              <button type="button" className={s.mini} onClick={() => window.location.reload()}>
                recarga la página
              </button>{" "}
              y repite tu último cambio.
            </p>
          )}
          {estado === "error" && error && (
            <p className={s.error} role="alert">
              {error}
            </p>
          )}
          <header>
            <p className={s.antetitulo}>Editor</p>
            <h1 className={s.tituloHoja}>{actual.nombre}</h1>
          </header>
          <actual.Hoja c={c} cambiar={cambiar} />
        </div>
      </div>
    </ProveedorBiblioteca>
  );
}
