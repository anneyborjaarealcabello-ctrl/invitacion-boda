"use client";

import { useEffect, useState } from "react";
import type { Contenido } from "@/contenido/modelo";
import { Experiencia } from "@/visual/experiencia";
import { FormularioRsvp } from "./rsvp";
import s from "@/visual/experiencia.module.css";

/**
 * La invitación completa, desde el sobre cerrado, como la verá un invitado. Una etiqueta pequeña
 * recuerda que es la vista previa; solo se ve arriba del todo, para no tapar nada.
 */
export function VistaPrevia({ c, estado, ejemplo = false }: { c: Contenido; estado: "BORRADOR" | "PUBLICADA"; /** apartados vacíos con textos de ejemplo (no se guardan) */ ejemplo?: boolean }) {
  const [arriba, setArriba] = useState(true);
  useEffect(() => {
    const f = () => setArriba(window.scrollY < 40);
    window.addEventListener("scroll", f, { passive: true });
    return () => window.removeEventListener("scroll", f);
  }, []);
  return (
    <Experiencia
      c={c}
      barra={
        <>
          <a href="/admin" className={s.barraPrevia} data-oculta={arriba ? undefined : ""} data-testid="barra-previa" aria-label={`Vista previa${estado === "BORRADOR" ? " del borrador" : ""}: volver al editor`}>
            <span aria-hidden>←</span> <span className={s.barraPreviaTexto}>Vista previa{estado === "BORRADOR" ? " · borrador" : ""}</span>
          </a>
          {/* ver los apartados vacíos con textos de ejemplo (solo aquí; no se guarda nada) */}
          <a href={ejemplo ? "/admin/vista-previa" : "/admin/vista-previa?ejemplo=1"} className={`${s.barraPrevia} ${s.barraEjemplo}`} data-oculta={arriba ? undefined : ""} data-activo={ejemplo ? "" : undefined} data-testid="ver-ejemplo">
            {ejemplo ? "Con textos de ejemplo · quitar" : "Ver con textos de ejemplo"}
          </a>
        </>
      }
      rsvp={<FormularioRsvp c={c} prueba />}
    />
  );
}
