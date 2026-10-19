import { describe, expect, it, vi } from "vitest";
import type { Mailer } from "../mail/mailer";
import {
  MAGIC_LINK_PROVIDER_ID,
  buildMagicLinkEmail,
  deliverMagicLink,
  localeFromMagicLinkUrl,
  magicLinkProvider,
  normalizeMagicLinkIdentifier,
} from "./magic-link";

const ORIGIN = "http://localhost:3000";
const link = (callback?: string) =>
  `http://localhost:3000/api/auth/callback/magic-link?${callback ? `callbackUrl=${encodeURIComponent(callback)}&` : ""}token=abc&email=a%40b.co`;

function fakeMailer() {
  const send = vi.fn<Mailer["send"]>(async () => ({ id: "1" }));
  return { mailer: { send } satisfies Mailer, send };
}

describe("enlace mágico", () => {
  it("deduce el idioma del callbackUrl", () => {
    expect(localeFromMagicLinkUrl(link("http://localhost:3000/en/panel"))).toBe("en");
    expect(localeFromMagicLinkUrl(link("/en"))).toBe("en");
    expect(localeFromMagicLinkUrl(link("http://localhost:3000/panel"))).toBe("es");
    expect(localeFromMagicLinkUrl(link("/english"))).toBe("es");
    expect(localeFromMagicLinkUrl(link())).toBe("es");
    expect(localeFromMagicLinkUrl("no es url")).toBe("es");
  });

  it("construye el correo traducido con el enlace escapado", () => {
    const es = buildMagicLinkEmail({ url: link(), locale: "es", minutes: 15 });
    expect(es.subject).toMatch(/enlace/);
    expect(es.text).toContain(link());
    expect(es.text).toContain("15 minutos");
    expect(es.html).toContain("&amp;email=a%40b.co");
    expect(es.html).not.toMatch(/&email=/);
    const en = buildMagicLinkEmail({ url: link(), locale: "en", minutes: 15 });
    expect(en.text).toContain("15 minutes");
  });

  it("envía solo si el email pertenece a una pareja", async () => {
    const { mailer, send } = fakeMailer();
    const sent = await deliverMagicLink(
      { email: "pareja@example.test", url: link("/en/panel") },
      { mailer, isCoupleEmail: async () => true, appOrigin: ORIGIN },
    );
    expect(sent).toBe("sent");
    expect(send).toHaveBeenCalledWith(
      expect.objectContaining({ to: "pareja@example.test", template: "magic_link", subject: expect.stringMatching(/sign in/) }),
    );
  });

  it("no envía nada a emails desconocidos (sin revelar si existen)", async () => {
    const { mailer, send } = fakeMailer();
    const r = await deliverMagicLink({ email: "x@example.test", url: link() }, { mailer, isCoupleEmail: async () => false, appOrigin: ORIGIN });
    expect(r).toBe("skipped");
    expect(send).not.toHaveBeenCalled();
  });

  it("no envía un enlace que apunte a otro dominio (inyección de Host)", async () => {
    const { mailer, send } = fakeMailer();
    const evil = link().replace("http://localhost:3000", "https://atacante.test");
    const r = await deliverMagicLink({ email: "pareja@example.test", url: evil }, { mailer, isCoupleEmail: async () => true, appOrigin: ORIGIN });
    expect(r).toBe("rejected");
    expect(send).not.toHaveBeenCalled();
    // mismo host con otro puerto o esquema también es otro origen
    for (const other of ["http://localhost:3001", "https://localhost:3000"]) {
      expect(await deliverMagicLink({ email: "p@example.test", url: link().replace(ORIGIN, other) }, { mailer, isCoupleEmail: async () => true, appOrigin: ORIGIN })).toBe("rejected");
    }
  });

  it("normaliza y valida el identificador", () => {
    expect(normalizeMagicLinkIdentifier("  Lucia.Tomas@Example.TEST ")).toBe("lucia.tomas@example.test");
    expect(() => normalizeMagicLinkIdentifier("a@b.co,c@d.co")).toThrow();
    expect(() => normalizeMagicLinkIdentifier("prueba-invalida")).toThrow();
    expect(() => normalizeMagicLinkIdentifier(`${"a".repeat(250)}@b.co`)).toThrow();
  });

  it("el proveedor caduca en 15 minutos y delega en deliverMagicLink", async () => {
    const { mailer, send } = fakeMailer();
    const p = magicLinkProvider(() => ({ mailer, isCoupleEmail: async () => true, appOrigin: ORIGIN }));
    expect(p.id).toBe(MAGIC_LINK_PROVIDER_ID);
    expect(p.maxAge).toBe(900);
    await p.sendVerificationRequest({ identifier: "a@b.co", url: link() } as never);
    expect(send).toHaveBeenCalledOnce();
  });
});
