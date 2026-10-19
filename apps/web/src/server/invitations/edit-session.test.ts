import { describe, expect, it } from "vitest";
import {
  EDIT_SESSION_ABSOLUTE_MS,
  EDIT_SESSION_IDLE_MS,
  EDIT_SESSION_RENEW_BELOW_MS,
  clearEditCookie,
  editCookieName,
  issueEditSession,
  readEditCookie,
  renewEditSession,
  serializeEditCookie,
  sessionMatches,
  signEditSession,
  verifyEditSession,
} from "./edit-session";

const SECRET = "test-secret-de-al-menos-32-caracteres!!";
const HASH = "a".repeat(64);
const INV = { id: "inv_1", editKeyHash: HASH };
const T0 = Date.UTC(2026, 9, 19, 12);
const HTTP = { https: false };

const sign = (p = issueEditSession(INV.id, HASH, T0)) => signEditSession(p, SECRET);

describe("cookie de sesión de edición · firma y caducidad (E-4)", () => {
  it("emite, firma y verifica", () => {
    const p = verifyEditSession(sign(), SECRET, T0 + 1000);
    expect(p).toMatchObject({ v: 1, inv: "inv_1", iat: T0, exp: T0 + EDIT_SESSION_IDLE_MS });
    expect(p && sessionMatches(p, INV)).toBe(true);
  });

  it("rechaza cualquier manipulación del contenido o de la firma", () => {
    const value = sign();
    const [body, sig] = value.split(".") as [string, string];
    const forged = Buffer.from(JSON.stringify({ ...JSON.parse(Buffer.from(body, "base64url").toString()), inv: "otra" })).toString("base64url");
    for (const bad of [
      `${forged}.${sig}`,
      `${body}.${sig.slice(0, -2)}AA`,
      `${body}.`,
      body,
      `${body}.${sig}.extra`,
      "",
      "x".repeat(600),
    ]) {
      expect(verifyEditSession(bad, SECRET, T0)).toBeNull();
    }
    expect(verifyEditSession(null, SECRET, T0)).toBeNull();
  });

  it("otra clave secreta (rotación de AUTH_SECRET) invalida la cookie", () => {
    expect(verifyEditSession(sign(), `${SECRET}-rotado`, T0)).toBeNull();
  });

  it("caduca por inactividad", () => {
    expect(verifyEditSession(sign(), SECRET, T0 + EDIT_SESSION_IDLE_MS - 1)).not.toBeNull();
    expect(verifyEditSession(sign(), SECRET, T0 + EDIT_SESSION_IDLE_MS)).toBeNull();
  });

  it("caduca por el máximo absoluto aunque la caducidad deslizante sea posterior", () => {
    const p = { ...issueEditSession(INV.id, HASH, T0), exp: T0 + EDIT_SESSION_ABSOLUTE_MS + 1000 };
    expect(verifyEditSession(sign(p), SECRET, T0 + EDIT_SESSION_ABSOLUTE_MS)).toBeNull();
  });

  it("rechaza una emisión en el futuro y una versión de formato desconocida", () => {
    expect(verifyEditSession(sign(issueEditSession(INV.id, HASH, T0 + 3_600_000)), SECRET, T0)).toBeNull();
    const v2 = { ...issueEditSession(INV.id, HASH, T0), v: 2 } as unknown as ReturnType<typeof issueEditSession>;
    expect(verifyEditSession(sign(v2), SECRET, T0)).toBeNull();
  });

  it("no sirve para otra invitación ni tras cambiar la clave de edición", () => {
    const p = issueEditSession(INV.id, HASH, T0);
    expect(sessionMatches(p, { id: "inv_2", editKeyHash: HASH })).toBe(false);
    expect(sessionMatches(p, { id: INV.id, editKeyHash: "b".repeat(64) })).toBe(false);
  });
});

describe("renovación deslizante", () => {
  it("no renueva si queda margen suficiente", () => {
    const p = issueEditSession(INV.id, HASH, T0);
    expect(renewEditSession(p, T0 + 1000)).toBeNull();
  });

  it("renueva cuando queda poco, hasta el máximo absoluto", () => {
    const p = issueEditSession(INV.id, HASH, T0);
    const now = p.exp - EDIT_SESSION_RENEW_BELOW_MS + 1;
    expect(renewEditSession(p, now)).toMatchObject({ iat: T0, exp: now + EDIT_SESSION_IDLE_MS });
    const nearEnd = T0 + EDIT_SESSION_ABSOLUTE_MS - 1000;
    const late = { ...p, exp: nearEnd + 500 };
    expect(renewEditSession(late, nearEnd)).toMatchObject({ exp: T0 + EDIT_SESSION_ABSOLUTE_MS });
    const atEnd = { ...p, exp: T0 + EDIT_SESSION_ABSOLUTE_MS };
    expect(renewEditSession(atEnd, T0 + EDIT_SESSION_ABSOLUTE_MS - 1)).toBeNull();
  });
});

describe("cabecera Set-Cookie y lectura", () => {
  it("atributos seguros y ruta limitada a la invitación", () => {
    const c = serializeEditCookie("lucia-y-tomas", "v.s", 3_600_000, HTTP);
    expect(c).toBe("inv_edit=v.s; Path=/api/v1/invitations/lucia-y-tomas; Max-Age=3600; HttpOnly; Secure; SameSite=Strict");
    expect(editCookieName({ https: true })).toBe("__Secure-inv_edit");
    expect(clearEditCookie("lucia-y-tomas", HTTP)).toContain("Max-Age=0");
  });

  it("rechaza slugs que podrían inyectar atributos", () => {
    for (const bad of ["a;Domain=evil", "a b", "../x", "-a", "A"]) {
      expect(() => serializeEditCookie(bad, "v", 1000, HTTP)).toThrow();
    }
  });

  it("lee solo la cookie con el nombre exacto", () => {
    const req = (cookie: string) => new Request("http://x", { headers: { cookie } });
    expect(readEditCookie(req("a=1; inv_edit=v.s; b=2"), HTTP)).toBe("v.s");
    expect(readEditCookie(req("xinv_edit=v.s"), HTTP)).toBeNull();
    expect(readEditCookie(new Request("http://x"), HTTP)).toBeNull();
  });
});
