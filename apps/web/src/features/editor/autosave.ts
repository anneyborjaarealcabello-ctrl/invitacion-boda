/**
 * Autoguardado en servidor (DISENO_TECNICO_FASE4 §8, decisión E-3 modificada).
 *
 * Controlador sin React: recibe cada estado aplicado (`update`) y decide cuándo enviarlo.
 * - Primer envío 2 s después del último cambio; como mucho uno cada 5 s (límites de la API).
 * - Una sola petición en vuelo; al terminar, solo se envía el último estado.
 * - Red caída o 5xx: reintentos con espera creciente (2 s … 60 s); `online()` reintenta ya.
 * - 429: espera y reintenta, sin perder nada (la copia local está al día).
 * - Se detiene ante 409 (conflicto), 401 (sesión caducada), 403 (solo lectura), 400/413 (datos):
 *   nunca sobrescribe sin una decisión explícita (`keepMine`, `useServer`, `retry`).
 * - "Guardado" solo cuando el servidor confirmó exactamente el estado actual.
 */
import type { ApiResult, SaveBody, SaveResult } from "./api";
import { snapshotEquals, type Snapshot } from "./state";

export const DEBOUNCE_MS = 2000;
export const MIN_INTERVAL_MS = 5000;
export const BACKOFF_MS = [2000, 4000, 8000, 16000, 32000, 60000] as const;
export const RATE_LIMIT_WAIT_MS = 30000;
/** Fallos de servidor (5xx) seguidos antes de pedir intervención ("Reintentar") */
export const MAX_SERVER_FAILURES = BACKOFF_MS.length;

export type SaveStatus =
  | { kind: "saved"; at: string }
  | { kind: "pending" }
  | { kind: "saving" }
  | { kind: "offline" }
  | { kind: "rateLimited" }
  | { kind: "error"; code: string; fields?: Record<string, string> }
  | { kind: "conflict" }
  | { kind: "expired" }
  | { kind: "readOnly" };

type PausedKind = "error" | "conflict" | "expired" | "readOnly";

export interface AutosaveDeps {
  save: (body: SaveBody, opts?: { keepalive?: boolean }) => Promise<ApiResult<SaveResult>>;
  onStatus: (s: SaveStatus) => void;
  /** El servidor confirmó `snapshot` con esta versión */
  onSaved?: (result: SaveResult, snapshot: Snapshot) => void;
  now?: () => number;
  setTimer?: (fn: () => void, ms: number) => unknown;
  clearTimer?: (id: unknown) => void;
}

export class AutosaveController {
  private latest: Snapshot;
  private saved: Snapshot;
  private version: number;
  private savedAt: string;
  private inFlight = false;
  private queued: "auto" | "manual" | null = null;
  private timer: unknown = null;
  private lastSentAt = -Infinity;
  private failures = 0;
  private paused: PausedKind | null = null;
  private status: SaveStatus;
  private disposed = false;
  private readonly now: () => number;
  private readonly setTimer: (fn: () => void, ms: number) => unknown;
  private readonly clearTimer: (id: unknown) => void;

  constructor(initial: { snapshot: Snapshot; version: number; updatedAt: string }, private readonly deps: AutosaveDeps) {
    this.latest = initial.snapshot;
    this.saved = initial.snapshot;
    this.version = initial.version;
    this.savedAt = initial.updatedAt;
    this.now = deps.now ?? (() => Date.now());
    this.setTimer = deps.setTimer ?? ((fn, ms) => setTimeout(fn, ms));
    this.clearTimer = deps.clearTimer ?? ((id) => clearTimeout(id as ReturnType<typeof setTimeout>));
    this.status = { kind: "saved", at: initial.updatedAt };
  }

  get currentStatus(): SaveStatus {
    return this.status;
  }

  get serverVersion(): number {
    return this.version;
  }

  /** Hay cambios que el servidor aún no ha confirmado. */
  hasUnsaved(): boolean {
    return !snapshotEquals(this.latest, this.saved);
  }

  /** Nuevo estado aplicado (cada paso de historial). */
  update(snapshot: Snapshot): void {
    this.latest = snapshot;
    if (this.paused) return; // la decisión pendiente manda; la copia local guarda el cambio
    if (!this.hasUnsaved()) {
      this.cancelTimer();
      if (!this.inFlight) this.setStatus({ kind: "saved", at: this.savedAt });
      return;
    }
    if (!this.inFlight && this.status.kind !== "offline" && this.status.kind !== "rateLimited") this.setStatus({ kind: "pending" });
    if (this.failures === 0 && this.status.kind !== "rateLimited") this.schedule(DEBOUNCE_MS);
  }

  /** Botón Guardar / Ctrl+S: envía ya y pide punto de control. */
  flush(): void {
    if (this.paused && this.paused !== "error") return;
    if (!this.hasUnsaved()) {
      this.setStatus({ kind: "saved", at: this.savedAt });
      return;
    }
    this.paused = null;
    this.failures = 0;
    this.cancelTimer();
    void this.send("manual");
  }

  /** "Reintentar" tras un error. */
  retry(): void {
    if (this.paused === "conflict" || this.paused === "expired" || this.paused === "readOnly") return;
    this.paused = null;
    this.failures = 0;
    this.cancelTimer();
    if (this.hasUnsaved()) void this.send("auto");
    else this.setStatus({ kind: "saved", at: this.savedAt });
  }

  /** Volvió la conexión o la pestaña: reintento inmediato si estaba esperando. */
  online(): void {
    if (this.paused || this.inFlight || !this.hasUnsaved()) return;
    if (this.status.kind === "offline" || this.status.kind === "rateLimited" || this.status.kind === "pending") {
      this.failures = 0;
      this.cancelTimer();
      this.schedule(0);
    }
  }

  /** Detección temprana: otra versión en el servidor con cambios locales pendientes. */
  markConflict(): void {
    this.pause("conflict", { kind: "conflict" });
  }

  /** "Usar la versión del otro dispositivo": se adopta la del servidor. */
  useServer(snapshot: Snapshot, version: number, updatedAt: string): void {
    this.cancelTimer();
    this.paused = null;
    this.failures = 0;
    this.latest = snapshot;
    this.saved = snapshot;
    this.version = version;
    this.savedAt = updatedAt;
    this.setStatus({ kind: "saved", at: updatedAt });
  }

  /** "Mantener mis cambios": se guardan encima de la versión actual del servidor (con punto de control previo). */
  keepMine(serverVersion: number): void {
    this.cancelTimer();
    this.paused = null;
    this.failures = 0;
    this.version = serverVersion;
    void this.send("manual", true);
  }

  /** Último intento al cerrar la página (cuerpo pequeño; si no, queda la copia local). */
  pagehide(maxBytes: number): void {
    if (this.paused || this.inFlight || !this.hasUnsaved()) return;
    const body = this.body("auto");
    if (new TextEncoder().encode(JSON.stringify(body)).length > maxBytes) return;
    void this.deps.save(body, { keepalive: true });
  }

  /** El editor se desmonta: no se programan más envíos (un envío en vuelo sí actualiza la versión). */
  dispose(): void {
    this.disposed = true;
    this.cancelTimer();
  }

  /**
   * El editor se vuelve a montar con el mismo controlador. En desarrollo, el modo estricto de React
   * desmonta y monta los efectos una vez (y Fast Refresh puede repetirlo): sin esto, el controlador
   * quedaba desechado y no volvía a guardar.
   */
  resume(): void {
    if (!this.disposed) return;
    this.disposed = false;
    if (!this.paused && !this.inFlight && this.hasUnsaved()) this.schedule(DEBOUNCE_MS);
  }

  // ── interno ──────────────────────────────────────────────────────────────

  private body(kind: "auto" | "manual", overwrite = false): SaveBody {
    const s = this.latest;
    return { templateId: s.templateId, paletteId: s.paletteId, doc: s.doc, version: this.version, saveKind: kind, ...(overwrite ? { overwrite: true } : {}) };
  }

  private schedule(delay: number): void {
    this.cancelTimer();
    const wait = Math.max(delay, this.lastSentAt + MIN_INTERVAL_MS - this.now(), 0);
    this.timer = this.setTimer(() => {
      this.timer = null;
      void this.send("auto");
    }, wait);
  }

  private cancelTimer(): void {
    if (this.timer !== null) this.clearTimer(this.timer);
    this.timer = null;
  }

  private async send(kind: "auto" | "manual", overwrite = false): Promise<void> {
    if (this.disposed) return;
    if (this.inFlight) {
      this.queued = kind === "manual" || this.queued === "manual" ? "manual" : "auto";
      return;
    }
    if (!overwrite && !this.hasUnsaved()) return;
    const snapshot = this.latest;
    this.inFlight = true;
    this.lastSentAt = this.now();
    this.setStatus({ kind: "saving" });
    const r = await this.deps.save(this.body(kind, overwrite));
    this.inFlight = false;

    if (r.ok) {
      // Lo que el servidor confirmó se registra siempre (aunque el editor se haya desmontado
      // entretanto): si vuelve a montarse, el siguiente guardado usa la versión correcta
      this.failures = 0;
      this.version = r.data.version;
      this.saved = snapshot;
      this.savedAt = r.data.updatedAt;
      if (this.disposed) return;
      this.deps.onSaved?.(r.data, snapshot);
      const queued = this.queued;
      this.queued = null;
      if (this.hasUnsaved()) {
        this.setStatus({ kind: "pending" });
        if (queued === "manual") void this.send("manual");
        else this.schedule(DEBOUNCE_MS);
      } else {
        this.setStatus({ kind: "saved", at: this.savedAt });
      }
      return;
    }

    this.queued = null;
    if (this.disposed) return;
    const { code, status } = r.error;
    if (status === 409 || code === "CONFLICT_VERSION") return this.pause("conflict", { kind: "conflict" });
    if (status === 401) return this.pause("expired", { kind: "expired" });
    if (status === 403 || status === 404) return this.pause("readOnly", { kind: "readOnly" });
    if (status === 400 || status === 413) return this.pause("error", { kind: "error", code, ...(r.error.fields ? { fields: r.error.fields } : {}) });
    if (status === 429) {
      this.setStatus({ kind: "rateLimited" });
      this.schedule(RATE_LIMIT_WAIT_MS);
      return;
    }
    // Red (status 0) o 5xx: reintento con espera creciente
    const delay = BACKOFF_MS[Math.min(this.failures, BACKOFF_MS.length - 1)] as number;
    this.failures++;
    if (code === "NETWORK" || status === 0) {
      this.setStatus({ kind: "offline" });
      this.schedule(delay);
      return;
    }
    if (this.failures >= MAX_SERVER_FAILURES) return this.pause("error", { kind: "error", code });
    this.setStatus({ kind: "error", code });
    this.schedule(delay);
  }

  private pause(kind: PausedKind, status: SaveStatus): void {
    this.cancelTimer();
    this.paused = kind;
    this.setStatus(status);
  }

  private setStatus(s: SaveStatus): void {
    this.status = s;
    this.deps.onStatus(s);
  }
}
