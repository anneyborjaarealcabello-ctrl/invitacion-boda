import { prisma } from "@inv/db";
import { serverEnv } from "@/lib/env";
import { AppError, withErrors } from "@/lib/errors";
import { uploadImage } from "@/server/assets/assets";
import { MAX_UPLOAD_BYTES } from "@/server/assets/image";
import { enforceInvitationUploadLimit, enforceRateLimit } from "@/server/http/context";
import { editAccessFromRequest } from "@/server/invitations/edit-request";
import { getStorage } from "@/server/storage/storage";

export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ slug: string }> };

/** Margen para las cabeceras del multipart sobre el tamaño máximo del archivo. */
const MULTIPART_OVERHEAD = 64 * 1024;

/**
 * Subida de la foto de portada (DISENO_TECNICO_FASE4 §10). `multipart/form-data` con `file`.
 * El tamaño se comprueba ANTES de leer el cuerpo (Content-Length obligatorio).
 */
export const POST = withErrors(async (req: Request, ctx: Ctx) => {
  enforceRateLimit("upload", req);
  const { slug } = await ctx.params;
  const access = await editAccessFromRequest(req, slug, { write: true });
  enforceInvitationUploadLimit(access.invitation.id);

  const length = Number(req.headers.get("content-length") ?? NaN);
  if (!Number.isFinite(length)) throw new AppError("UPLOAD_TOO_LARGE", "Falta Content-Length.");
  if (length > MAX_UPLOAD_BYTES + MULTIPART_OVERHEAD) throw new AppError("UPLOAD_TOO_LARGE");
  if (!(req.headers.get("content-type") ?? "").startsWith("multipart/form-data")) throw new AppError("UPLOAD_TYPE");

  let file: FormDataEntryValue | null;
  try {
    file = (await req.formData()).get("file");
  } catch {
    throw new AppError("VALIDATION", undefined, { file: "required" });
  }
  if (!(file instanceof File)) throw new AppError("VALIDATION", undefined, { file: "required" });
  if (file.size > MAX_UPLOAD_BYTES) throw new AppError("UPLOAD_TOO_LARGE");

  const result = await uploadImage(prisma, access.invitation, Buffer.from(await file.arrayBuffer()), getStorage(serverEnv().APP_ENV));
  return Response.json(result, { status: 201, headers: { "Cache-Control": "private, no-store" } });
});
