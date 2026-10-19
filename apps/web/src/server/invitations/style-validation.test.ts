import { createInvitationDoc, type InvitationDoc } from "@inv/template-engine";
import { describe, expect, it } from "vitest";
import { styleFieldErrors } from "./invitations";

const doc = (patch: (d: InvitationDoc) => void = () => {}) => {
  const d = createInvitationDoc({ names: ["Lucía", "Tomás"] });
  patch(d);
  return d;
};

describe("validación de estilo en servidor (§11)", () => {
  it("documento sin ajustes ⇒ sin errores", () => {
    expect(styleFieldErrors(doc(), "dev-aurora", "rosa")).toEqual({});
  });

  it("fuentes fuera de la lista cerrada ⇒ error", () => {
    const d = doc((x) => {
      x.theme.titleFont = "Comic Sans";
      x.theme.bodyFont = "lato";
    });
    expect(styleFieldErrors(d, "dev-aurora", "rosa")).toEqual({ "doc.theme.titleFont": "invalid" });
  });

  it("colores: solo tokens conocidos y con contraste AA en la paleta resultante", () => {
    expect(styleFieldErrors(doc((x) => (x.theme.colors = { "--inv-bg": "#000000" })), "dev-aurora", "rosa")).toEqual({ "doc.theme.colors.--inv-bg": "invalid" });
    expect(styleFieldErrors(doc((x) => (x.theme.colors = { title: "#FBF4F2" })), "dev-aurora", "rosa")).toEqual({ "doc.theme.colors": "low_contrast" });
    expect(styleFieldErrors(doc((x) => (x.theme.colors = { title: "#1F3A5F" })), "dev-aurora", "rosa")).toEqual({});
    // El mismo color claro es legible en un diseño oscuro
    expect(styleFieldErrors(doc((x) => (x.theme.colors = { title: "#F5F0E6" })), "dev-noche", "azul")).toEqual({});
  });

  it("formato solo en campos permitidos", () => {
    const d = doc((x) => (x.textStyles = { "greeting.text": { bold: true }, "rsvp.title": { bold: true } }));
    expect(styleFieldErrors(d, "dev-aurora", "rosa")).toEqual({ "doc.textStyles.rsvp.title": "invalid" });
  });
});
