import { describe, expect, it } from "vitest";
import { HISTORY_LIMIT, canRedo, canUndo, commit, initHistory, redo, reset, undo, type History } from "./history";

describe("history · casos básicos (AT-07)", () => {
  it("empieza sin pasos", () => {
    const h = initHistory("a");
    expect([canUndo(h), canRedo(h)]).toEqual([false, false]);
  });

  it("deshacer y rehacer con pila vacía no cambia nada (misma referencia)", () => {
    const h = initHistory("a");
    expect(undo(h)).toBe(h);
    expect(redo(h)).toBe(h);
  });

  it("commit, deshacer, rehacer", () => {
    let h = commit(initHistory("Lucía"), "LucíaX");
    expect(h.present).toBe("LucíaX");
    expect(canUndo(h)).toBe(true);
    h = undo(h);
    expect(h.present).toBe("Lucía");
    expect(canRedo(h)).toBe(true);
    h = redo(h);
    expect(h.present).toBe("LucíaX");
    expect(canRedo(h)).toBe(false);
  });

  it("commit sin cambios no añade paso (Object.is o igualdad propia)", () => {
    const h = initHistory({ n: 1 });
    expect(commit(h, h.present)).toBe(h);
    const eq = (a: { n: number }, b: { n: number }) => a.n === b.n;
    expect(commit(h, { n: 1 }, { equals: eq })).toBe(h);
    expect(commit(h, { n: 2 }, { equals: eq }).past).toHaveLength(1);
  });

  it("un cambio nuevo tras deshacer vacía rehacer", () => {
    let h = commit(commit(initHistory(0), 1), 2);
    h = undo(h);
    h = commit(h, 3);
    expect(h.present).toBe(3);
    expect(canRedo(h)).toBe(false);
    expect(h.past).toEqual([0, 1]);
  });

  it("límite: se descarta el paso más antiguo", () => {
    let h = initHistory(0);
    for (let i = 1; i <= HISTORY_LIMIT + 5; i++) h = commit(h, i);
    expect(h.past).toHaveLength(HISTORY_LIMIT);
    expect(h.past[0]).toBe(5);
    expect(commit(commit(initHistory(0), 1, { limit: 1 }), 2, { limit: 1 }).past).toEqual([1]);
  });

  it("reset sustituye el presente y vacía el historial", () => {
    const h = reset(9);
    expect(h).toEqual({ past: [], present: 9, future: [] });
  });

  it("no muta el historial de entrada", () => {
    const h = commit(initHistory(0), 1);
    const frozen = JSON.stringify(h);
    undo(h);
    redo(undo(h));
    commit(h, 2);
    expect(JSON.stringify(h)).toBe(frozen);
  });
});

/** Modelo de referencia trivial: lista de estados y un índice. */
class Model {
  states: number[];
  index = 0;
  constructor(initial: number) {
    this.states = [initial];
  }
  commit(v: number, limit: number) {
    if (v === this.states[this.index]) return;
    this.states = [...this.states.slice(0, this.index + 1), v];
    this.index++;
    const overflow = this.index - limit;
    if (overflow > 0) {
      this.states = this.states.slice(overflow);
      this.index -= overflow;
    }
  }
  undo() {
    if (this.index > 0) this.index--;
  }
  redo() {
    if (this.index < this.states.length - 1) this.index++;
  }
  get present() {
    return this.states[this.index];
  }
}

/** Generador con semilla fija (mulberry32): secuencias reproducibles sin dependencias. */
function rng(seed: number) {
  let a = seed;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

describe("history · propiedades frente a un modelo de referencia", () => {
  it.each([1, 2, 3, 42, 2026])("semilla %i: 2000 operaciones aleatorias coinciden con el modelo", (seed) => {
    const rand = rng(seed);
    const limit = 1 + Math.floor(rand() * 8);
    let h: History<number> = initHistory(0);
    const m = new Model(0);
    for (let i = 0; i < 2000; i++) {
      const r = rand();
      if (r < 0.5) {
        const v = Math.floor(rand() * 6); // valores repetidos: ejercita "commit sin cambios"
        h = commit(h, v, { limit });
        m.commit(v, limit);
      } else if (r < 0.75) {
        h = undo(h);
        m.undo();
      } else {
        h = redo(h);
        m.redo();
      }
      expect(h.present).toBe(m.present);
      expect(canUndo(h)).toBe(m.index > 0);
      expect(canRedo(h)).toBe(m.index < m.states.length - 1);
      expect(h.past.length).toBeLessThanOrEqual(limit);
    }
  });
});
