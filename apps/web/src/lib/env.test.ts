import { describe, expect, it } from "vitest";
import { parseServerEnv } from "./env";

const KEY32 = Buffer.alloc(32, 7).toString("base64");
const base = { DATABASE_URL: "postgresql://u:p@localhost:5432/db" };

describe("variables de entorno", () => {
  it("acepta la configuración mínima de desarrollo", () => {
    const env = parseServerEnv({ ...base });
    expect(env.NODE_ENV).toBe("development");
    expect(env.APP_URL).toBe("http://localhost:3000");
    expect(env.STRIPE_SECRET_KEY).toBeUndefined();
  });

  it("trata las cadenas vacías como ausentes", () => {
    expect(parseServerEnv({ ...base, RESEND_API_KEY: "  " }).RESEND_API_KEY).toBeUndefined();
  });

  it("exige una URL de PostgreSQL", () => {
    expect(() => parseServerEnv({})).toThrow(/DATABASE_URL/);
    expect(() => parseServerEnv({ DATABASE_URL: "mysql://x" })).toThrow(/postgres_url/);
  });

  it("valida la clave de cifrado de 32 bytes", () => {
    expect(parseServerEnv({ ...base, DATA_ENCRYPTION_KEY: KEY32 }).DATA_ENCRYPTION_KEY).toBe(KEY32);
    expect(() => parseServerEnv({ ...base, DATA_ENCRYPTION_KEY: "corta" })).toThrow(/32_bytes/);
  });

  it("en producción exige secretos y https", () => {
    expect(() => parseServerEnv({ ...base, NODE_ENV: "production" })).toThrow(/AUTH_SECRET/);
    expect(() =>
      parseServerEnv({ ...base, NODE_ENV: "production", AUTH_SECRET: "s", DATA_ENCRYPTION_KEY: KEY32 }),
    ).toThrow(/https_in_production/);
    expect(
      parseServerEnv({
        ...base,
        NODE_ENV: "production",
        AUTH_SECRET: "s",
        DATA_ENCRYPTION_KEY: KEY32,
        APP_URL: "https://app.example.com",
      }).APP_URL,
    ).toBe("https://app.example.com");
  });

  it("los errores no incluyen valores secretos", () => {
    expect(() => parseServerEnv({ DATABASE_URL: "mysql://usuario:CLAVE_SECRETA@h/db" })).toThrow(
      /^(?!.*CLAVE_SECRETA).*$/s,
    );
  });
});
