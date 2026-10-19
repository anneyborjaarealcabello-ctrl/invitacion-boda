import { createInvitationDoc } from "@inv/template-engine";
import { describe, expect, it } from "vitest";
import {
  DRAFT_MAX_AGE_MS,
  DRAFT_STORAGE_KEY,
  clearDraft,
  hasMeaningfulContent,
  loadDraft,
  saveDraft,
  type KeyValueStorage,
} from "./draft";
import { initialWizardState, type WizardState } from "./wizard";

const REF = "00000000-0000-4000-8000-000000000001";

function memoryStorage(initial: Record<string, string> = {}): KeyValueStorage & { data: Record<string, string> } {
  const data = { ...initial };
  return {
    data,
    getItem: (k) => data[k] ?? null,
    setItem: (k, v) => {
      data[k] = v;
    },
    removeItem: (k) => {
      delete data[k];
    },
  };
}

const state = (): WizardState => ({
  ...initialWizardState({ timezone: "Europe/Madrid", clientRef: REF }),
  names: ["Lucía", "Tomás"],
  date: "2027-09-18",
  step: "style",
});

describe("borrador local (AT-11, F-015)", () => {
  it("guarda y recupera el mismo estado", () => {
    const st = memoryStorage();
    expect(saveDraft(st, state(), 1000)).toBe(true);
    const r = loadDraft(st, 2000);
    expect(r).toEqual({ status: "found", state: state(), savedAt: 1000 });
  });

  it("localStorage contiene los nombres (AT-01) y nunca secretos", () => {
    const st = memoryStorage();
    saveDraft(st, state());
    const raw = st.data[DRAFT_STORAGE_KEY] ?? "";
    expect(raw).toContain("Lucía");
    expect(raw.toLowerCase()).not.toContain("editkey");
  });

  it("sin borrador ⇒ none", () => {
    expect(loadDraft(memoryStorage())).toEqual({ status: "none" });
    expect(loadDraft(null)).toEqual({ status: "none" });
  });

  it("JSON corrupto ⇒ descartado y eliminado", () => {
    const st = memoryStorage({ [DRAFT_STORAGE_KEY]: "{no json" });
    expect(loadDraft(st)).toEqual({ status: "discarded", reason: "invalid" });
    expect(st.data[DRAFT_STORAGE_KEY]).toBeUndefined();
  });

  it("otra versión ⇒ descartado", () => {
    const st = memoryStorage({ [DRAFT_STORAGE_KEY]: JSON.stringify({ v: 0, savedAt: 1, state: {} }) });
    expect(loadDraft(st)).toEqual({ status: "discarded", reason: "version" });
  });

  it("migra un borrador v1 a v2 conservando su contenido y su diseño", () => {
    const v1state: Record<string, unknown> = { ...state(), step: "style", templateId: "dev-noche", paletteId: "negro" };
    delete v1state.revealIndex;
    delete v1state.galleryCategory;
    delete v1state.galleryColor;
    const st = memoryStorage({ [DRAFT_STORAGE_KEY]: JSON.stringify({ v: 1, savedAt: 1000, state: v1state }) });
    const r = loadDraft(st, 2000);
    expect(r.status).toBe("found");
    if (r.status === "found") {
      expect(r.state.names).toEqual(["Lucía", "Tomás"]);
      expect([r.state.templateId, r.state.paletteId, r.state.step]).toEqual(["dev-noche", "negro", "style"]);
      expect([r.state.revealIndex, r.state.galleryCategory, r.state.galleryColor]).toEqual([0, null, null]);
    }
    // Un v1 manipulado sigue rechazándose tras migrar
    const bad = memoryStorage({ [DRAFT_STORAGE_KEY]: JSON.stringify({ v: 1, savedAt: 1000, state: { ...v1state, editKey: "x" } }) });
    expect(loadDraft(bad, 2000).status).toBe("discarded");
  });

  it("filtros de galería inválidos ⇒ descartado", () => {
    const st = memoryStorage({ [DRAFT_STORAGE_KEY]: JSON.stringify({ v: 2, savedAt: Date.now(), state: { ...state(), galleryColor: "fucsia" } }) });
    expect(loadDraft(st).status).toBe("discarded");
  });

  it("datos manipulados ⇒ descartado (estilo inexistente, campos extra, documento inválido)", () => {
    for (const bad of [
      { ...state(), templateId: "no-existe" },
      { ...state(), editKey: "x" },
      { ...state(), baseDoc: { foo: 1 } },
      { ...state(), names: ["x".repeat(41), "y"] },
      { ...state(), timezone: "Marte/Olympus" },
    ]) {
      const st = memoryStorage({ [DRAFT_STORAGE_KEY]: JSON.stringify({ v: 2, savedAt: Date.now(), state: bad }) });
      expect(loadDraft(st).status).toBe("discarded");
    }
  });

  it("acepta un documento de servidor válido", () => {
    const st = memoryStorage();
    const s = { ...state(), baseDoc: createInvitationDoc({ names: ["Lucía", "Tomás"] }), server: { slug: "lucia-y-tomas", version: 2 } };
    saveDraft(st, s, 1);
    expect(loadDraft(st, 2).status).toBe("found");
  });

  it("caduca a los 30 días (D-8)", () => {
    const st = memoryStorage();
    saveDraft(st, state(), 0);
    expect(loadDraft(st, DRAFT_MAX_AGE_MS).status).toBe("found");
    expect(loadDraft(st, DRAFT_MAX_AGE_MS + 1)).toEqual({ status: "discarded", reason: "expired" });
  });

  it("almacenamiento que lanza errores no rompe la app", () => {
    const broken: KeyValueStorage = {
      getItem: () => {
        throw new Error("SecurityError");
      },
      setItem: () => {
        throw new Error("QuotaExceeded");
      },
      removeItem: () => {
        throw new Error("x");
      },
    };
    expect(loadDraft(broken)).toEqual({ status: "none" });
    expect(saveDraft(broken, state())).toBe(false);
    expect(() => clearDraft(broken)).not.toThrow();
  });

  it("solo se ofrece reanudar si hay algún nombre", () => {
    expect(hasMeaningfulContent(initialWizardState({ clientRef: REF }))).toBe(false);
    expect(hasMeaningfulContent(state())).toBe(true);
  });
});
