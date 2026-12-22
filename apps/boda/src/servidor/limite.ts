/**
 * Límite de intentos en memoria (por proceso). Suficiente para una boda: frena envíos automáticos
 * y ataques de fuerza bruta a la contraseña. Cada intento se cuenta en una ventana deslizante.
 */
export function crearLimite({ maximo, ventanaMs }: { maximo: number; ventanaMs: number }) {
  const registro = new Map<string, number[]>();
  const recientes = (clave: string) => (registro.get(clave) ?? []).filter((t) => Date.now() - t < ventanaMs);
  const anotar = (clave: string) => {
    const r = recientes(clave);
    r.push(Date.now());
    registro.set(clave, r);
    if (registro.size > 5000) registro.clear();
  };
  /** Cuenta un intento y dice si todavía se permite */
  const intento = (clave: string) => {
    if (recientes(clave).length >= maximo) return false;
    anotar(clave);
    return true;
  };
  return Object.assign(intento, {
    /** ¿Se ha superado el límite? (sin contar nada) */
    superado: (clave: string) => recientes(clave).length >= maximo,
    /** Contar solo cuando algo sale mal (p. ej., una contraseña equivocada) */
    anotar,
  });
}
