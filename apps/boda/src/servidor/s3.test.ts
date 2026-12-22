import { describe, expect, it } from "vitest";
import { firmar, urlFirmada } from "./s3";

/**
 * La firma se comprueba con los ejemplos publicados por AWS (mismas credenciales de ejemplo, misma
 * fecha): si coincide la firma, cualquier servicio compatible con S3 aceptará nuestras peticiones.
 */
describe("firma AWS Signature V4", () => {
  it("coincide con el ejemplo «get-vanilla» del conjunto de pruebas de AWS", () => {
    const r = firmar({
      metodo: "GET",
      url: new URL("https://example.amazonaws.com/"),
      cabeceras: {},
      cargaHash: "e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855",
      region: "us-east-1",
      servicio: "service",
      claveId: "AKIDEXAMPLE",
      claveSecreta: "wJalrXUtnFEMI/K7MDENG+bPxRfiCYEXAMPLEKEY",
      ahora: new Date("2015-08-30T12:36:00Z"),
    });
    expect(r.authorization).toBe(
      "AWS4-HMAC-SHA256 Credential=AKIDEXAMPLE/20150830/us-east-1/service/aws4_request, SignedHeaders=host;x-amz-date, Signature=5fa00fa31553b73ebf1942676e86291e8372ff2a2260956d9b8aae1d763fbf31",
    );
  });

  it("coincide con el ejemplo de URL prefirmada de la documentación de S3", () => {
    const url = urlFirmada({
      metodo: "GET",
      url: new URL("https://examplebucket.s3.amazonaws.com/test.txt"),
      region: "us-east-1",
      servicio: "s3",
      claveId: "AKIAIOSFODNN7EXAMPLE",
      claveSecreta: "wJalrXUtnFEMI/K7MDENG/bPxRfiCYEXAMPLEKEY",
      ahora: new Date("2013-05-24T00:00:00Z"),
      segundos: 86400,
    });
    expect(new URL(url).searchParams.get("X-Amz-Signature")).toBe("aeeed9bbccd4d02ee5c0109b86d86835f995330da4c265957d157751f604d404");
  });
});
