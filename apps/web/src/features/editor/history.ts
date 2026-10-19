/**
 * Historial genérico para deshacer/rehacer (F-043; DISENO_TECNICO_FASE4 §4.5, decisión E-2).
 *
 * Inmutable y sin dependencias: cada operación devuelve un historial nuevo. Las instantáneas
 * comparten estructura con las anteriores (actualizaciones inmutables), así que guardar muchas
 * cuesta poco. Sin React, temporizadores ni E/S.
 *
 * Reglas:
 * - `commit` con un valor idéntico (misma referencia o igualdad indicada) no añade paso.
 * - Un cambio nuevo vacía `future` (ya no se puede rehacer).
 * - Como mucho `limit` pasos atrás: al superarlo se descarta el más antiguo.
 * - `undo`/`redo` sin pasos devuelven el mismo historial.
 */
export interface History<T> {
  readonly past: readonly T[];
  readonly present: T;
  readonly future: readonly T[];
}

export const HISTORY_LIMIT = 100;

export function initHistory<T>(present: T): History<T> {
  return { past: [], present, future: [] };
}

export function commit<T>(
  h: History<T>,
  next: T,
  opts: { limit?: number; equals?: (a: T, b: T) => boolean } = {},
): History<T> {
  const equals = opts.equals ?? Object.is;
  if (equals(h.present, next)) return h;
  const limit = opts.limit ?? HISTORY_LIMIT;
  const past = [...h.past, h.present];
  return { past: past.length > limit ? past.slice(past.length - limit) : past, present: next, future: [] };
}

export function canUndo<T>(h: History<T>): boolean {
  return h.past.length > 0;
}

export function canRedo<T>(h: History<T>): boolean {
  return h.future.length > 0;
}

export function undo<T>(h: History<T>): History<T> {
  if (h.past.length === 0) return h;
  const previous = h.past[h.past.length - 1] as T;
  return { past: h.past.slice(0, -1), present: previous, future: [h.present, ...h.future] };
}

export function redo<T>(h: History<T>): History<T> {
  if (h.future.length === 0) return h;
  const [next, ...rest] = h.future as [T, ...T[]];
  return { past: [...h.past, h.present], present: next, future: rest };
}

/** Sustituye el presente sin crear paso (p. ej. cargar la versión del servidor) y vacía todo. */
export function reset<T>(present: T): History<T> {
  return initHistory(present);
}
