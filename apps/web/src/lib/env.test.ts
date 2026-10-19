import { describe, expect, it } from "vitest";
import { parseServerEnv } from "./env";

const KEY32 = Buffer.alloc(32, 7).toString("base64");
const base = { DATABASE_URL: "postgresql://u:p@localhost:5432/db", AUTH_SECRET: "s".repeat(32) };
const prod = {
  ...base,
  APP_ENV: "production",
  DATA_ENCRYPTION_KEY: KEY32,
  RESEND_API_KEY: "re_x",
  APP_URL: "https://app.example.com",
  PRIVACY_POLICY_URL: "https://app.example.com/privacidad",
  PRIVACY_POLICY_VERSION: "2027-01",
};

describe("variables de entorno", () => {
  it("acepta la configuración mínima de desarrollo", () => {
    const env = parseServerEnv({ ...base });
    expect(env.APP_ENV).toBe("development");
    expect(env.APP_URL).toBe("http://localhost:3000");
    expect(env.STRIPE_SECRET_KEY).toBeUndefined();
  });

  it("trata las cadenas vacías como ausentes", () => {
    expect(parseServerEnv({ ...base, RESEND_API_KEY: "  " }).RESEND_API_KEY).toBeUndefined();
  });

  it("exige una URL de PostgreSQL", () => {
    expect(() => parseServerEnv({ AUTH_SECRET: "s" })).toThrow(/DATABASE_URL/);
    expect(() => parseServerEnv({ ...base, DATABASE_URL: "mysql://x" })).toThrow(/postgres_url/);
  });

  it("exige AUTH_SECRET en cualquier entorno", () => {
    expect(() => parseServerEnv({ DATABASE_URL: base.DATABASE_URL })).toThrow(/AUTH_SECRET/);
  });

  it("valida la clave de cifrado de 32 bytes", () => {
    expect(parseServerEnv({ ...base, DATA_ENCRYPTION_KEY: KEY32 }).DATA_ENCRYPTION_KEY).toBe(KEY32);
    expect(() => parseServerEnv({ ...base, DATA_ENCRYPTION_KEY: "corta" })).toThrow(/32_bytes/);
  });

  it("una build de producción en local (NODE_ENV=production, APP_ENV=test) no exige servicios reales", () => {
    expect(parseServerEnv({ ...base, NODE_ENV: "production", APP_ENV: "test" }).APP_ENV).toBe("test");
  });

  it("APP_ENV=production exige secretos, proveedor de correo y https", () => {
    expect(() => parseServerEnv({ ...prod, DATA_ENCRYPTION_KEY: undefined })).toThrow(/DATA_ENCRYPTION_KEY/);
    expect(() => parseServerEnv({ ...prod, RESEND_API_KEY: undefined })).toThrow(/RESEND_API_KEY/);
    // Sin política de privacidad publicada no se puede operar en producción (F-165)
    expect(() => parseServerEnv({ ...prod, PRIVACY_POLICY_URL: undefined })).toThrow(/PRIVACY_POLICY_URL/);
    expect(() => parseServerEnv({ ...prod, PRIVACY_POLICY_VERSION: undefined })).toThrow(/PRIVACY_POLICY_VERSION/);
    expect(() => parseServerEnv({ ...prod, PRIVACY_POLICY_URL: "javascript:alert(1)" })).toThrow(/url/);
    expect(() => parseServerEnv({ ...prod, APP_URL: "http://app.example.com" })).toThrow(/https_in_production/);
    expect(parseServerEnv(prod).APP_URL).toBe("https://app.example.com");
  });

  it("los errores no incluyen valores secretos", () => {
    expect(() => parseServerEnv({ ...base, DATABASE_URL: "mysql://usuario:CLAVE_SECRETA@h/db" })).toThrow(
      /^(?!.*CLAVE_SECRETA).*$/s,
    );
  });
});
