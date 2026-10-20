import { describe, expect, it } from "vitest";
import { PHOTO_CAPACITY, countDocPhotos, entitlementsFor } from "./entitlements";
import { invitationDocSchema } from "./schema";
import { createInvitationDoc } from "./defaults";

const photo = (id: string) => ({ id, url: `/uploads/${id}.webp`, focusX: 50, focusY: 50, alt: "" });

describe("derechos por plan (F5-1)", () => {
  it("la beta permite 12 fotos de hasta 10 MB, por debajo de la capacidad técnica", () => {
    expect(entitlementsFor("beta")).toEqual({ maxPhotos: 12, maxPhotoBytes: 10 * 1024 * 1024 });
    expect(entitlementsFor().maxPhotos).toBeLessThanOrEqual(PHOTO_CAPACITY);
    expect(PHOTO_CAPACITY).toBe(40);
  });

  it("cuenta portada y galería, sin repetir", () => {
    const d = createInvitationDoc({ names: ["A", "B"] });
    expect(countDocPhotos(d)).toBe(0);
    expect(countDocPhotos({ hero: { photo: photo("a") }, gallery: { photos: [photo("b"), photo("c"), photo("a")] } })).toBe(3);
  });

  it("el esquema admite hasta la capacidad técnica en la galería", () => {
    const d = createInvitationDoc({ names: ["A", "B"] });
    const ok = invitationDocSchema.safeParse({ ...d, gallery: { title: "", photos: Array.from({ length: PHOTO_CAPACITY }, (_, i) => photo(`p${i}`)) } });
    expect(ok.success).toBe(true);
    const tooMany = invitationDocSchema.safeParse({ ...d, gallery: { title: "", photos: Array.from({ length: PHOTO_CAPACITY + 1 }, (_, i) => photo(`p${i}`)) } });
    expect(tooMany.success).toBe(false);
  });
});
