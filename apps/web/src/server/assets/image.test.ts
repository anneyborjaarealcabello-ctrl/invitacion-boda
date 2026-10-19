import sharp from "sharp";
import { describe, expect, it } from "vitest";
import { ImageRejected, detectImageType, processImage } from "./image";

/** JPEG de prueba con EXIF (cámara y GPS) y la orientación indicada. */
async function jpegWithExif(width: number, height: number, orientation = 1): Promise<Buffer> {
  const img = await sharp({ create: { width, height, channels: 3, background: "#c05050" } })
    .jpeg()
    .withExif({ IFD0: { Make: "CamaraSecreta", Model: "X1" }, IFD3: { GPSLatitudeRef: "N", GPSLatitude: "40/1 25/1 0/1" } })
    .toBuffer();
  return orientation === 1 ? img : sharp(img).withMetadata({ orientation }).jpeg().toBuffer();
}

describe("tipo real por bytes mágicos", () => {
  it("reconoce JPEG, PNG y WebP; rechaza el resto aunque se llame .jpg", async () => {
    expect(detectImageType(await jpegWithExif(10, 10))).toBe("jpeg");
    expect(detectImageType(await sharp({ create: { width: 2, height: 2, channels: 3, background: "#fff" } }).png().toBuffer())).toBe("png");
    expect(detectImageType(await sharp({ create: { width: 2, height: 2, channels: 3, background: "#fff" } }).webp().toBuffer())).toBe("webp");
    expect(detectImageType(Buffer.from("MZ\x90\x00 programa"))).toBeNull();
    expect(detectImageType(Buffer.from("<svg onload=alert(1)>"))).toBeNull();
    expect(detectImageType(new Uint8Array())).toBeNull();
  });
});

describe("procesado (E-5)", () => {
  it("convierte a WebP, limita el ancho y elimina EXIF/GPS", async () => {
    const input = await jpegWithExif(3000, 2000);
    expect((await sharp(input).metadata()).exif).toBeDefined();
    const out = await processImage(input);
    const meta = await sharp(out.data).metadata();
    expect([meta.format, meta.width, meta.height, out.width]).toEqual(["webp", 1600, 1067, 1600]);
    expect(meta.exif).toBeUndefined();
    expect(meta.icc).toBeUndefined();
    expect(out.data.includes(Buffer.from("CamaraSecreta"))).toBe(false);
  });

  it("aplica la orientación EXIF antes de descartarla", async () => {
    const out = await processImage(await jpegWithExif(400, 200, 6));
    expect([out.width, out.height]).toEqual([200, 400]);
  });

  it("no amplía imágenes pequeñas", async () => {
    const out = await processImage(await jpegWithExif(300, 200));
    expect([out.width, out.height]).toEqual([300, 200]);
  });

  it("rechaza lo que no es imagen, imágenes corruptas y dimensiones excesivas", async () => {
    await expect(processImage(Buffer.from("MZ\x90\x00 programa"))).rejects.toMatchObject({ reason: "type" });
    const truncated = (await jpegWithExif(50, 50)).subarray(0, 40);
    await expect(processImage(truncated)).rejects.toBeInstanceOf(ImageRejected);
    const tall = await sharp({ create: { width: 10, height: 9000, channels: 3, background: "#fff" } }).png().toBuffer();
    await expect(processImage(tall)).rejects.toMatchObject({ reason: "dimensions" });
  });
});
