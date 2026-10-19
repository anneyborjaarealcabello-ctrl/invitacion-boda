import { createInvitationDoc } from "@inv/template-engine";
import { describe, expect, it } from "vitest";
import type { KeyValueStorage } from "../wizard/draft";
import { BACKUP_MAX_AGE_MS, backupKey, clearBackup, loadBackup, saveBackup } from "./backup";
import type { Snapshot } from "./state";

function memory(): KeyValueStorage & { data: Map<string, string> } {
  const data = new Map<string, string>();
  return { data, getItem: (k) => data.get(k) ?? null, setItem: (k, v) => void data.set(k, v), removeItem: (k) => void data.delete(k) };
}

const NOW = Date.UTC(2026, 9, 19, 12);
const snap: Snapshot = { doc: createInvitationDoc({ names: ["Lucía", "Tomás"] }), templateId: "dev-aurora", paletteId: "rosa" };

describe("copia local del editor", () => {
  it("guarda y recupera, sin clave ni cookie", () => {
    const s = memory();
    saveBackup(s, "lucia-y-tomas", { snapshot: snap, sheetDraft: null, baseVersion: 3, updatedAt: NOW });
    const raw = s.data.get(backupKey("lucia-y-tomas")) ?? "";
    expect(raw).not.toMatch(/editKey|EditKey|#k=|inv_edit/);
    expect(loadBackup(s, "lucia-y-tomas", NOW + 1000)).toEqual({ snapshot: snap, sheetDraft: null, baseVersion: 3, updatedAt: NOW });
  });

  it("caduca a los 30 días y se elimina", () => {
    const s = memory();
    saveBackup(s, "x", { snapshot: snap, sheetDraft: null, baseVersion: 1, updatedAt: NOW });
    expect(loadBackup(s, "x", NOW + BACKUP_MAX_AGE_MS + 1)).toBeNull();
    expect(s.data.size).toBe(0);
  });

  it("descarta datos corruptos, manipulados o con campos inesperados", () => {
    const s = memory();
    for (const bad of [
      "{no json",
      JSON.stringify({ v: 1, snapshot: snap, sheetDraft: null, baseVersion: 1, updatedAt: NOW, editKey: "A".repeat(22) }),
      JSON.stringify({ v: 1, snapshot: { ...snap, templateId: "otra" }, sheetDraft: null, baseVersion: 1, updatedAt: NOW }),
      JSON.stringify({ v: 2, snapshot: snap, sheetDraft: null, baseVersion: 1, updatedAt: NOW }),
      JSON.stringify({ v: 1, snapshot: snap, sheetDraft: null, baseVersion: 1, updatedAt: NOW + 3_600_000 }),
    ]) {
      s.data.set(backupKey("x"), bad);
      expect(loadBackup(s, "x", NOW)).toBeNull();
      expect(s.data.has(backupKey("x"))).toBe(false);
    }
  });

  it("fallos de almacenamiento ⇒ sin copia, sin romper", () => {
    const broken: KeyValueStorage = {
      getItem: () => {
        throw new Error("denied");
      },
      setItem: () => {
        throw new Error("quota");
      },
      removeItem: () => {
        throw new Error("denied");
      },
    };
    expect(() => saveBackup(broken, "x", { snapshot: snap, sheetDraft: null, baseVersion: 1, updatedAt: NOW })).not.toThrow();
    expect(loadBackup(broken, "x", NOW)).toBeNull();
    expect(() => clearBackup(broken, "x")).not.toThrow();
    expect(loadBackup(null, "x", NOW)).toBeNull();
  });
});
