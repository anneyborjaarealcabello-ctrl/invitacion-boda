import { describe, expect, it } from "vitest";
import { createInvitationDoc } from "./defaults";
import {
  asciiWord,
  bankCopyText,
  calendarLocation,
  completeness,
  deriveHashtag,
  deriveMonogram,
  mostChosenGift,
  sealInitials,
  showGenericTransferNotice,
  visibleBankAccounts,
} from "./rules";

const doc = () => createInvitationDoc({ names: ["Lucía", "Tomás"] });

describe("monograma (BL-1.5)", () => {
  it("deriva iniciales con '&' por defecto", () => {
    expect(deriveMonogram(doc())).toBe("L & T");
  });
  it("usa el conector propio", () => {
    const d = doc();
    d.couple.connector = "y";
    expect(deriveMonogram(d)).toBe("L y T");
  });
  it("respeta un monograma personalizado", () => {
    const d = doc();
    d.couple.monogram = "LT·27";
    expect(deriveMonogram(d)).toBe("LT·27");
  });
  it("el lacre siempre usa letras", () => {
    const d = doc();
    d.couple.monogram = "♥";
    expect(sealInitials(d)).toBe("LT");
  });
  it("maneja iniciales con tilde y minúsculas", () => {
    expect(deriveMonogram(createInvitationDoc({ names: ["ángela", "óscar"] }))).toBe("Á & Ó");
  });
});

describe("hashtag (BL-1.6 adaptada)", () => {
  it("quita acentos y espacios", () => {
    expect(deriveHashtag(doc())).toBe("#LuciaYTomas");
    expect(deriveHashtag(createInvitationDoc({ names: ["María José", "Íñigo"] }))).toBe("#MariaJoseYInigo");
  });
  it("usa el conector del idioma", () => {
    expect(deriveHashtag(createInvitationDoc({ names: ["Lucía", "Tomás"], lang: "en" }))).toBe("#LuciaAndTomas");
  });
  it("asciiWord elimina símbolos", () => {
    expect(asciiWord("D'Ángelo-Ruiz")).toBe("DAngeloRuiz");
  });
});

describe("regalos (BL-1.9, BL-1.11, BL-8, AT-21)", () => {
  it("sin IBAN ni alias no se muestra la caja bancaria", () => {
    const d = doc();
    d.gifts.accounts = [{ id: "a", holder: "Lucía", iban: " ", alias: "" }];
    expect(visibleBankAccounts(d)).toHaveLength(0);
    d.gifts.accounts = [{ id: "a", holder: "Lucía", iban: "", alias: "LUCIA.TOMAS" }];
    expect(visibleBankAccounts(d)).toHaveLength(1);
  });
  it("copia el IBAN sin espacios", () => {
    expect(
      bankCopyText({ holder: "Lucía Pérez", iban: "ES00 0000 0000 0000 0000 0000", alias: "LUCIA.TOMAS" }),
    ).toBe("Lucía Pérez\nES0000000000000000000000\nLUCIA.TOMAS");
  });
  it("oculta el aviso genérico de transferencia si hay mesa de regalos", () => {
    const d = doc();
    expect(showGenericTransferNotice(d)).toBe(true);
    d.gifts.registry = [{ id: "r1", emoji: "🍽", title: "Cena", amount: "" }];
    expect(showGenericTransferNotice(d)).toBe(false);
    d.gifts.registry = [];
    d.gifts.allowTransferNotice = false;
    expect(showGenericTransferNotice(d)).toBe(false);
  });
  it("'el más elegido' con ≥ 2 avisos y un único máximo", () => {
    expect(mostChosenGift({ cena: 3, vuelos: 1 })).toBe("cena");
    expect(mostChosenGift({ cena: 1, vuelos: 1 })).toBeNull();
    expect(mostChosenGift({ cena: 1 })).toBeNull();
    expect(mostChosenGift({ cena: 2 })).toBe("cena");
    expect(mostChosenGift({})).toBeNull();
    expect(mostChosenGift({ cena: 2, vuelos: 2, hotel: 1 })).toBeNull();
  });
});

describe("agenda (BL-1.8)", () => {
  it("usa lugar y dirección de la ceremonia", () => {
    const d = doc();
    d.ceremony.venue = "Capilla Ejemplo";
    d.ceremony.address = "Calle 1";
    expect(calendarLocation(d)).toBe("Capilla Ejemplo, Calle 1");
    d.ceremony.address = "";
    expect(calendarLocation(d)).toBe("Capilla Ejemplo");
  });
});

describe("checklist de completitud (BL-16)", () => {
  it("documento nuevo sin fecha: todo pendiente", () => {
    expect(Object.values(completeness(doc())).every((v) => v === false)).toBe(true);
  });
  it("marca cada ítem al completarlo", () => {
    const d = createInvitationDoc({ names: ["Lucía", "Tomás"], date: "2027-09-18" });
    d.hero.photo = { id: "p", url: "https://x.test/p.webp", focusX: 50, focusY: 50, alt: "" };
    d.ceremony.venue = "Capilla";
    d.greeting.text = "Hola";
    d.gallery.photos = [{ id: "g", url: "https://x.test/g.webp", focusX: 50, focusY: 50, alt: "" }];
    d.rsvp.notifyEmail = "lucia@example.com";
    expect(Object.values(completeness(d)).every(Boolean)).toBe(true);
  });
  it("canal WhatsApp requiere número; canal 'both' requiere ambos", () => {
    const d = doc();
    d.rsvp.channel = "whatsapp";
    expect(completeness(d).rsvpDestination).toBe(false);
    d.rsvp.whatsappNumber = "+34600000000";
    expect(completeness(d).rsvpDestination).toBe(true);
    d.rsvp.channel = "both";
    expect(completeness(d).rsvpDestination).toBe(false);
    d.rsvp.notifyEmail = "a@b.co";
    expect(completeness(d).rsvpDestination).toBe(true);
  });
});
