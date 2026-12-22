"use client";

/**
 * Tema del interior. Las tarjetas A–D usan el interior clásico; la E (Retablo) tiene su propia
 * identidad visual (acuarela azul, papel artesanal, flores del retablo). El tema Retablo no cambia
 * la estructura ni el contenido de ningún apartado: añade sus clases encima de las clásicas, así que
 * todo lo editable y todo lo interactivo sigue igual, y las otras plantillas no se tocan.
 */
import { createContext, useContext } from "react";

type Clases = Readonly<Record<string, string>>;

export const TemaRetablo = createContext(false);
export const useRetablo = () => useContext(TemaRetablo);

const cache = new WeakMap<Clases, WeakMap<Clases, Clases>>();

/** Las clases de un módulo con las del tema Retablo añadidas (solo dentro del tema Retablo) */
export function useClases<T extends Clases>(base: T, retablo: Clases): T {
  const activo = useRetablo();
  if (!activo) return base;
  let porBase = cache.get(base);
  if (!porBase) cache.set(base, (porBase = new WeakMap()));
  let r = porBase.get(retablo);
  if (!r) {
    const m: Record<string, string> = { ...base };
    for (const [k, v] of Object.entries(retablo)) m[k] = base[k] ? `${base[k]} ${v}` : v;
    porBase.set(retablo, (r = m));
  }
  return r as T;
}
