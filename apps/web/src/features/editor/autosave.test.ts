import { createInvitationDoc } from "@inv/template-engine";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { ApiResult, SaveBody, SaveResult } from "./api";
import { AutosaveController, BACKOFF_MS, DEBOUNCE_MS, MAX_SERVER_FAILURES, MIN_INTERVAL_MS, RATE_LIMIT_WAIT_MS, type SaveStatus } from "./autosave";
import { setAt } from "./fields";
import type { Snapshot } from "./state";

const T0 = "2026-10-19T12:00:00.000Z";
const base: Snapshot = { doc: createInvitationDoc({ names: ["Lucía", "Tomás"] }), templateId: "dev-aurora", paletteId: "rosa" };
const withText = (text: string): Snapshot => ({ ...base, doc: setAt(base.doc, "greeting.text", text) });

type Reply = ApiResult<SaveResult> | Promise<ApiResult<SaveResult>>;

function setup(replies: Reply[] = []) {
  const calls: { body: SaveBody; keepalive: boolean }[] = [];
  const statuses: SaveStatus[] = [];
  let v = 1;
  const save = vi.fn(async (body: SaveBody, opts?: { keepalive?: boolean }) => {
    calls.push({ body, keepalive: opts?.keepalive === true });
    const next = replies.shift();
    if (next) return next;
    v = body.version + 1;
    return { ok: true as const, data: { slug: "s", version: v, updatedAt: new Date(Date.now()).toISOString(), checkpoint: false } };
  });
  const c = new AutosaveController({ snapshot: base, version: 1, updatedAt: T0 }, { save, onStatus: (s) => statuses.push(s) });
  return { c, calls, statuses, save, last: () => statuses.at(-1) };
}

const fail = (status: number, code: string): ApiResult<SaveResult> => ({ ok: false, error: { status, code } });

beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(new Date(T0));
});
afterEach(() => vi.useRealTimers());

describe("autoguardado · programación", () => {
  it("espera 2 s tras el último cambio y agrupa cambios seguidos en un envío", async () => {
    const { c, calls, last } = setup();
    c.update(withText("a"));
    expect(last()).toEqual({ kind: "pending" });
    await vi.advanceTimersByTimeAsync(1500);
    c.update(withText("ab"));
    await vi.advanceTimersByTimeAsync(1999);
    expect(calls).toHaveLength(0);
    await vi.advanceTimersByTimeAsync(1);
    expect(calls).toHaveLength(1);
    expect(calls[0]?.body).toMatchObject({ saveKind: "auto", version: 1, doc: { greeting: { text: "ab" } } });
    expect(last()).toMatchObject({ kind: "saved" });
    expect(c.hasUnsaved()).toBe(false);
  });

  it("respeta el intervalo mínimo de 5 s entre envíos", async () => {
    const { c, calls } = setup();
    c.update(withText("a"));
    await vi.advanceTimersByTimeAsync(DEBOUNCE_MS);
    expect(calls).toHaveLength(1);
    c.update(withText("b"));
    await vi.advanceTimersByTimeAsync(DEBOUNCE_MS);
    expect(calls).toHaveLength(1); // aún dentro de los 5 s desde el anterior
    await vi.advanceTimersByTimeAsync(MIN_INTERVAL_MS - DEBOUNCE_MS);
    expect(calls).toHaveLength(2);
    expect(calls[1]?.body.version).toBe(2);
  });

  it("una sola petición en vuelo; al terminar se envía solo el último estado", async () => {
    let resolve!: (r: ApiResult<SaveResult>) => void;
    const slow = new Promise<ApiResult<SaveResult>>((r) => (resolve = r));
    const { c, calls, last } = setup([slow]);
    c.update(withText("a"));
    await vi.advanceTimersByTimeAsync(DEBOUNCE_MS);
    expect(last()).toEqual({ kind: "saving" });
    c.update(withText("b"));
    c.update(withText("c"));
    c.flush(); // manual mientras hay una en vuelo: se encola
    expect(calls).toHaveLength(1);
    resolve({ ok: true, data: { slug: "s", version: 2, updatedAt: T0, checkpoint: false } });
    await vi.advanceTimersByTimeAsync(0);
    expect(calls).toHaveLength(2);
    expect(calls[1]?.body).toMatchObject({ saveKind: "manual", version: 2, doc: { greeting: { text: "c" } } });
  });

  it("volver al estado guardado (deshacer) no envía nada y muestra Guardado", async () => {
    const { c, calls, last } = setup();
    c.update(withText("a"));
    c.update(base);
    await vi.advanceTimersByTimeAsync(10_000);
    expect(calls).toHaveLength(0);
    expect(last()).toEqual({ kind: "saved", at: T0 });
  });

  it("Guardar envía de inmediato como manual; sin cambios no envía", async () => {
    const { c, calls, last } = setup();
    c.flush();
    expect(calls).toHaveLength(0);
    expect(last()).toEqual({ kind: "saved", at: T0 });
    c.update(withText("a"));
    c.flush();
    await vi.advanceTimersByTimeAsync(0);
    expect(calls).toHaveLength(1);
    expect(calls[0]?.body.saveKind).toBe("manual");
  });

  it("Guardado solo tras la confirmación del servidor", async () => {
    const { c, statuses } = setup();
    c.update(withText("a"));
    await vi.advanceTimersByTimeAsync(DEBOUNCE_MS);
    expect(statuses.map((s) => s.kind)).toEqual(["pending", "saving", "saved"]);
  });
});

describe("autoguardado · errores sin perder cambios", () => {
  it("sin conexión: reintenta con espera creciente y al volver la red guarda", async () => {
    const { c, calls, last } = setup([fail(0, "NETWORK"), fail(0, "NETWORK")]);
    c.update(withText("a"));
    await vi.advanceTimersByTimeAsync(DEBOUNCE_MS);
    expect(last()).toEqual({ kind: "offline" });
    expect(c.hasUnsaved()).toBe(true);
    await vi.advanceTimersByTimeAsync(Math.max(BACKOFF_MS[0], MIN_INTERVAL_MS));
    expect(calls).toHaveLength(2);
    expect(last()).toEqual({ kind: "offline" });
    c.online(); // vuelve la red: no espera al siguiente intento
    await vi.advanceTimersByTimeAsync(MIN_INTERVAL_MS);
    expect(calls).toHaveLength(3);
    expect(last()?.kind).toBe("saved");
  });

  it("429: espera y reintenta sin pedir nada", async () => {
    const { c, calls, last } = setup([fail(429, "RATE_LIMITED")]);
    c.update(withText("a"));
    await vi.advanceTimersByTimeAsync(DEBOUNCE_MS);
    expect(last()).toEqual({ kind: "rateLimited" });
    await vi.advanceTimersByTimeAsync(RATE_LIMIT_WAIT_MS);
    expect(calls).toHaveLength(2);
    expect(last()?.kind).toBe("saved");
  });

  it("409: se detiene, no reintenta ni sobrescribe; keepMine sobrescribe con overwrite", async () => {
    const { c, calls, last } = setup([fail(409, "CONFLICT_VERSION")]);
    c.update(withText("mío"));
    await vi.advanceTimersByTimeAsync(DEBOUNCE_MS);
    expect(last()).toEqual({ kind: "conflict" });
    c.update(withText("mío 2"));
    c.flush();
    c.retry();
    await vi.advanceTimersByTimeAsync(120_000);
    expect(calls).toHaveLength(1);
    c.keepMine(7);
    await vi.advanceTimersByTimeAsync(0);
    expect(calls[1]?.body).toMatchObject({ version: 7, overwrite: true, saveKind: "manual", doc: { greeting: { text: "mío 2" } } });
    expect(last()?.kind).toBe("saved");
  });

  it("409: useServer adopta la versión del servidor", async () => {
    const { c, last } = setup([fail(409, "CONFLICT_VERSION")]);
    c.update(withText("mío"));
    await vi.advanceTimersByTimeAsync(DEBOUNCE_MS);
    c.useServer(withText("otro"), 9, "2026-10-19T12:05:00.000Z");
    expect(last()).toEqual({ kind: "saved", at: "2026-10-19T12:05:00.000Z" });
    expect(c.serverVersion).toBe(9);
    expect(c.hasUnsaved()).toBe(false);
  });

  it("401 → sesión caducada; 403 → solo lectura; 400 → error con campos", async () => {
    for (const [reply, kind] of [
      [fail(401, "UNAUTHORIZED"), "expired"],
      [fail(403, "FORBIDDEN"), "readOnly"],
      [{ ok: false, error: { status: 400, code: "VALIDATION", fields: { "doc.ceremony.time": "time" } } }, "error"],
    ] as const) {
      const { c, calls, last } = setup([reply]);
      c.update(withText("a"));
      await vi.advanceTimersByTimeAsync(DEBOUNCE_MS);
      expect(last()?.kind).toBe(kind);
      await vi.advanceTimersByTimeAsync(120_000);
      expect(calls).toHaveLength(1);
      expect(c.hasUnsaved()).toBe(true);
    }
  });

  it("5xx: reintenta y, tras varios fallos, pide Reintentar; retry vuelve a enviar", async () => {
    const { c, calls, last } = setup(Array.from({ length: MAX_SERVER_FAILURES }, () => fail(500, "INTERNAL")));
    c.update(withText("a"));
    await vi.advanceTimersByTimeAsync(DEBOUNCE_MS);
    await vi.advanceTimersByTimeAsync(BACKOFF_MS.reduce((a, b) => a + b, 0) + 60_000);
    expect(calls).toHaveLength(MAX_SERVER_FAILURES);
    expect(last()).toEqual({ kind: "error", code: "INTERNAL" });
    await vi.advanceTimersByTimeAsync(120_000);
    expect(calls).toHaveLength(MAX_SERVER_FAILURES); // pausado
    c.retry();
    await vi.advanceTimersByTimeAsync(0);
    expect(calls).toHaveLength(MAX_SERVER_FAILURES + 1);
    expect(last()?.kind).toBe("saved");
  });

  it("detección temprana: markConflict detiene el autoguardado", async () => {
    const { c, calls, last } = setup();
    c.update(withText("a"));
    c.markConflict();
    await vi.advanceTimersByTimeAsync(10_000);
    expect(calls).toHaveLength(0);
    expect(last()).toEqual({ kind: "conflict" });
  });
});

describe("autoguardado · al cerrar la página", () => {
  it("envía con keepalive si cabe; si no, no envía (queda la copia local)", () => {
    const a = setup();
    a.c.update(withText("a"));
    a.c.pagehide(60 * 1024);
    expect(a.calls[0]?.keepalive).toBe(true);
    const b = setup();
    b.c.update(withText("x".repeat(1400)));
    b.c.pagehide(100);
    expect(b.calls).toHaveLength(0);
  });

  it("modo estricto de React: desmontar y volver a montar (dispose → resume) sigue guardando", async () => {
    const { c, calls, last } = setup();
    c.dispose(); // React ejecuta la limpieza del efecto…
    c.resume(); // …y lo vuelve a montar con el mismo controlador
    c.update(withText("a"));
    await vi.advanceTimersByTimeAsync(DEBOUNCE_MS);
    expect(calls).toHaveLength(1);
    expect(last()?.kind).toBe("saved");
    c.update(withText("b"));
    c.flush(); // el botón Guardar también funciona
    await vi.advanceTimersByTimeAsync(0);
    expect(calls).toHaveLength(2);
  });

  it("resume reanuda un cambio pendiente que quedó sin enviar al desmontar", async () => {
    const { c, calls } = setup();
    c.update(withText("a"));
    c.dispose();
    await vi.advanceTimersByTimeAsync(10_000);
    expect(calls).toHaveLength(0);
    c.resume();
    await vi.advanceTimersByTimeAsync(DEBOUNCE_MS);
    expect(calls).toHaveLength(1);
  });

  it("un guardado confirmado mientras el editor estaba desmontado actualiza la versión (sin 409 después)", async () => {
    let resolve!: (r: ApiResult<SaveResult>) => void;
    const slow = new Promise<ApiResult<SaveResult>>((r) => (resolve = r));
    const { c, calls } = setup([slow]);
    c.update(withText("a"));
    await vi.advanceTimersByTimeAsync(DEBOUNCE_MS);
    c.dispose();
    resolve({ ok: true, data: { slug: "s", version: 2, updatedAt: T0, checkpoint: false } });
    await vi.advanceTimersByTimeAsync(0);
    expect(c.serverVersion).toBe(2);
    expect(c.hasUnsaved()).toBe(false);
    c.resume();
    c.update(withText("b"));
    await vi.advanceTimersByTimeAsync(MIN_INTERVAL_MS);
    expect(calls[1]?.body.version).toBe(2);
  });

  it("dispose cancela lo programado", async () => {
    const { c, calls } = setup();
    c.update(withText("a"));
    c.dispose();
    await vi.advanceTimersByTimeAsync(10_000);
    expect(calls).toHaveLength(0);
  });
});
