import { describe, expect, it } from "vitest";
import en from "../messages/en.json";
import es from "../messages/es.json";

function keys(obj: object, prefix = ""): string[] {
  return Object.entries(obj).flatMap(([k, v]) =>
    v && typeof v === "object" ? keys(v, `${prefix}${k}.`) : [`${prefix}${k}`],
  );
}

describe("mensajes i18n", () => {
  it("es y en tienen exactamente las mismas claves", () => {
    expect(keys(en).sort()).toEqual(keys(es).sort());
  });

  it("hay traducción para cada mensaje de validación de fecha del motor", () => {
    for (const code of ["date_format", "date_nonexistent", "date_too_early", "date_too_late"]) {
      expect(es.fields).toHaveProperty(code);
    }
  });
});
