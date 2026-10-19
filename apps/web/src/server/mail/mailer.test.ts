import { mkdtemp, readFile, readdir, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { DevFileMailer, assertSendable, createMailer } from "./mailer";

let dir: string;
beforeEach(async () => {
  dir = await mkdtemp(join(tmpdir(), "mail-"));
});
afterEach(async () => {
  await rm(dir, { recursive: true, force: true });
});

const msg = { to: "lucia.tomas+test@example.com", subject: "Su enlace", text: "Hola", template: "magic_link" };

describe("DevFileMailer", () => {
  it("escribe el correo marcado como solo desarrollo", async () => {
    const { id } = await new DevFileMailer(dir).send(msg);
    const files = await readdir(dir);
    expect(files).toEqual([`${id}.json`]);
    const saved = JSON.parse(await readFile(join(dir, files[0]!), "utf8"));
    expect(saved).toMatchObject({ devOnly: true, ...msg });
  });

  it("en desarrollo/test usa el mailer de archivos y en producción falla de forma explícita", () => {
    expect(createMailer({ APP_ENV: "development" })).toBeInstanceOf(DevFileMailer);
    expect(createMailer({ APP_ENV: "test" })).toBeInstanceOf(DevFileMailer);
    expect(() => createMailer({ APP_ENV: "production" })).toThrow(/D-10/);
    expect(() => createMailer({ APP_ENV: "staging" })).toThrow(/D-10/);
  });

  it("rechaza destinatarios inválidos y cabeceras inyectadas", () => {
    expect(() => assertSendable({ ...msg, to: "prueba-invalida" })).toThrow();
    expect(() => assertSendable({ ...msg, subject: "Hola\r\nBcc: x@y.z" })).toThrow();
    expect(() => assertSendable({ ...msg, subject: " " })).toThrow();
    expect(() => assertSendable(msg)).not.toThrow();
  });
});
