import { describe, expect, it } from "vitest";
import { DEFAULT_TEXTS, coupleDisplayName, createInvitationDoc, textOr } from "./defaults";
import { LANGS } from "./schema";

describe("defaults (BL-1.1)", () => {
  it("vacío = texto por defecto", () => {
    expect(textOr("", "Nos casamos")).toBe("Nos casamos");
    expect(textOr("   ", "Nos casamos")).toBe("Nos casamos");
    expect(textOr("¡Sí, quiero!", "Nos casamos")).toBe("¡Sí, quiero!");
  });

  it("todos los idiomas tienen los mismos textos por defecto", () => {
    const keys = Object.keys(DEFAULT_TEXTS.es).sort();
    for (const lang of LANGS) expect(Object.keys(DEFAULT_TEXTS[lang]).sort()).toEqual(keys);
  });

  it("nombre de la pareja para mostrar", () => {
    const d = createInvitationDoc({ names: ["Lucía", "Tomás"] });
    expect(coupleDisplayName(d)).toBe("Lucía & Tomás");
    d.couple.connector = "y";
    expect(coupleDisplayName(d)).toBe("Lucía y Tomás");
    expect(DEFAULT_TEXTS.es.calendarSummary(coupleDisplayName(d))).toBe("Boda de Lucía y Tomás");
  });

  it("acepta zona horaria propia", () => {
    const d = createInvitationDoc({ names: ["A", "B"], timezone: "America/Mexico_City", lang: "en" });
    expect(d.event.timezone).toBe("America/Mexico_City");
    expect(d.lang).toBe("en");
  });
});
