/**
 * Movimiento físico natural sin librerías: se simula un muelle amortiguado (masa, rigidez,
 * amortiguación) y se convierte en fotogramas clave de la Web Animations API. La animación la
 * ejecuta después el compositor del navegador (solo transform y opacity): fluida y sin JavaScript
 * en cada fotograma. Las mismas cuentas sirven para la gravedad (caídas con aceleración).
 */

export interface Resorte {
  rigidez?: number;
  amortiguacion?: number;
  masa?: number;
  /** Velocidad inicial (unidades/s), p. ej. el impulso del gesto */
  velocidad?: number;
}

const PASO = 1 / 60;

/** Valores de 0 → 1 de un muelle (puede pasarse de 1 y volver: la inercia) y su duración en ms */
export function simularResorte({ rigidez = 170, amortiguacion = 18, masa = 1, velocidad = 0 }: Resorte = {}) {
  let x = 0;
  let v = velocidad;
  const valores = [0];
  for (let i = 0; i < 600; i++) {
    const fuerza = -rigidez * (x - 1) - amortiguacion * v;
    v += (fuerza / masa) * PASO;
    x += v * PASO;
    valores.push(x);
    if (Math.abs(x - 1) < 0.0008 && Math.abs(v) < 0.01 && i > 10) break;
  }
  valores[valores.length - 1] = 1;
  return { valores, duracion: Math.round(valores.length * PASO * 1000) };
}

/**
 * Fotogramas clave a partir de un muelle: `marco(t)` recibe el progreso del muelle (0 → 1, con
 * rebote) y devuelve el fotograma. Se reduce a ≤ 40 fotogramas con interpolación lineal.
 */
export function fotogramasResorte(marco: (t: number) => Keyframe, opciones?: Resorte) {
  const { valores, duracion } = simularResorte(opciones);
  const paso = Math.max(1, Math.ceil(valores.length / 40));
  const fotogramas: Keyframe[] = [];
  for (let i = 0; i < valores.length; i += paso) fotogramas.push({ ...marco(valores[i]!), offset: i / (valores.length - 1) });
  fotogramas.push({ ...marco(1), offset: 1 });
  return { fotogramas, duracion };
}

/** Caída con gravedad (aceleración constante) y giro: fotogramas y duración */
export function fotogramasCaida({ alto, deriva = 0, giro = 0, ms = 900 }: { alto: number; deriva?: number; giro?: number; ms?: number }) {
  const n = 24;
  const fotogramas: Keyframe[] = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    const y = alto * t * t;
    fotogramas.push({ transform: `translate(${(deriva * t).toFixed(1)}px, ${y.toFixed(1)}px) rotate(${(giro * t).toFixed(1)}deg)`, opacity: t > 0.7 ? 1 - (t - 0.7) / 0.3 : 1, offset: t });
  }
  return { fotogramas, duracion: ms };
}

const r = (v: number, d = 2) => Number(v.toFixed(d));
export const mezcla = (a: number, b: number, t: number) => r(a + (b - a) * t, 3);
