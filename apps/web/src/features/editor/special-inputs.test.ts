import { describe, expect, it } from "vitest";
import { ibanLooksWrong } from "./special-inputs";

describe("aviso de IBAN (no bloqueante)", () => {
  it("IBAN correcto ⇒ sin aviso, con o sin espacios", () => {
    expect(ibanLooksWrong("ES91 2100 0418 4502 0005 1332")).toBe(false);
    expect(ibanLooksWrong("GB82WEST12345698765432")).toBe(false);
  });
  it("dígito de control erróneo ⇒ aviso", () => {
    expect(ibanLooksWrong("ES91 2100 0418 4502 0005 1333")).toBe(true);
  });
  it("lo que no parece un IBAN (CBU, CLABE, vacío) no se juzga", () => {
    expect(ibanLooksWrong("")).toBe(false);
    expect(ibanLooksWrong("0110599520000001234567")).toBe(false);
    expect(ibanLooksWrong("002010077777777771")).toBe(false);
  });
});
