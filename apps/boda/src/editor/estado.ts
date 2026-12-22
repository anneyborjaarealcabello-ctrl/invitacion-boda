"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { guardarAccion } from "@/acciones/editor";
import type { Contenido } from "@/contenido/modelo";

export type EstadoGuardado = "guardado" | "pendiente" | "guardando" | "error" | "conflicto";

/**
 * Contenido del editor con guardado automático: cada cambio se guarda en la base de datos al cabo
 * de un momento. Si algo falla, se reintenta; si otra persona ha guardado antes, se avisa.
 */
export function useContenido(inicial: Contenido, versionInicial: number) {
  const [c, setC] = useState(inicial);
  const [estado, setEstado] = useState<EstadoGuardado>("guardado");
  const [error, setError] = useState<string | null>(null);
  const version = useRef(versionInicial);
  const ultimo = useRef(inicial);
  const temporizador = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const enCurso = useRef(false);

  const guardar = useCallback(async () => {
    if (enCurso.current) {
      temporizador.current = setTimeout(() => void guardar(), 400);
      return;
    }
    enCurso.current = true;
    setEstado("guardando");
    const enviado = ultimo.current;
    try {
      const r = await guardarAccion(enviado, version.current);
      if (r.ok) {
        version.current = r.datos.version;
        setError(null);
        setEstado(ultimo.current === enviado ? "guardado" : "pendiente");
        if (ultimo.current !== enviado) temporizador.current = setTimeout(() => void guardar(), 600);
      } else if (r.error === "conflicto") {
        setEstado("conflicto");
      } else {
        setError(r.error);
        setEstado("error");
      }
    } catch {
      setEstado("error");
      setError("Sin conexión. Lo volveremos a intentar enseguida.");
      temporizador.current = setTimeout(() => void guardar(), 4000);
    } finally {
      enCurso.current = false;
    }
  }, []);

  /** Aplica un cambio y programa el guardado */
  const cambiar = useCallback(
    (f: (x: Contenido) => Contenido) => {
      setC((x) => {
        const nuevo = f(x);
        ultimo.current = nuevo;
        return nuevo;
      });
      setEstado((e) => (e === "conflicto" ? e : "pendiente"));
      if (temporizador.current) clearTimeout(temporizador.current);
      temporizador.current = setTimeout(() => void guardar(), 900);
    },
    [guardar],
  );

  // avisar antes de cerrar la página si queda algo sin guardar
  useEffect(() => {
    const aviso = (e: BeforeUnloadEvent) => {
      if (estado === "pendiente" || estado === "guardando") e.preventDefault();
    };
    window.addEventListener("beforeunload", aviso);
    return () => window.removeEventListener("beforeunload", aviso);
  }, [estado]);

  return { c, cambiar, estado, error, guardarYa: guardar };
}

export type Cambiar = ReturnType<typeof useContenido>["cambiar"];
