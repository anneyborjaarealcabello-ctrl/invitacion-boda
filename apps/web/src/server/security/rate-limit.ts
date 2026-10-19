/**
 * Limitador de frecuencia por clave (ventana deslizante en memoria) — RF-15.
 * Válido para un único proceso (desarrollo y MVP en una instancia). En despliegue con varias
 * instancias se sustituirá por un adaptador con Redis manteniendo la misma interfaz.
 */
export interface RateLimiter {
  /** Registra un intento; devuelve false si se supera el límite. */
  hit(key: string, now?: number): boolean;
}

export function createRateLimiter(opts: { limit: number; windowMs: number; maxKeys?: number }): RateLimiter {
  const hits = new Map<string, number[]>();
  const maxKeys = opts.maxKeys ?? 10_000;

  return {
    hit(key, now = Date.now()) {
      const since = now - opts.windowMs;
      const recent = (hits.get(key) ?? []).filter((t) => t > since);
      if (recent.length >= opts.limit) {
        hits.set(key, recent);
        return false;
      }
      recent.push(now);
      hits.delete(key); // reinsertar para mantener orden de uso
      hits.set(key, recent);
      // Acota la memoria: descarta las claves menos recientes
      while (hits.size > maxKeys) {
        const oldest = hits.keys().next().value;
        if (oldest === undefined) break;
        hits.delete(oldest);
      }
      return true;
    },
  };
}
