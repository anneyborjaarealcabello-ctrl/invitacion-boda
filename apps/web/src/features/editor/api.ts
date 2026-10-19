/**
 * Cliente HTTP del editor (DISENO_TECNICO_FASE4 §8, §9). Nunca lanza por errores HTTP
 * esperables: devuelve un resultado tipado con el código del contrato de error y el estado HTTP.
 * La clave de edición solo se envía una vez (POST edit-session); después basta la cookie HttpOnly.
 */
import type { InvitationDoc } from "@inv/template-engine";

export interface ApiError {
  code: string;
  status: number;
  fields?: Record<string, string>;
}

export type ApiResult<T> = { ok: true; data: T } | { ok: false; error: ApiError };

async function call<T>(url: string, init: RequestInit = {}): Promise<ApiResult<T>> {
  let res: Response;
  try {
    res = await fetch(url, {
      ...init,
      credentials: "same-origin",
      cache: "no-store",
      headers: { ...(init.body ? { "Content-Type": "application/json" } : {}), ...init.headers },
    });
  } catch {
    return { ok: false, error: { code: "NETWORK", status: 0 } };
  }
  let body: unknown = null;
  try {
    body = res.status === 204 ? null : await res.json();
  } catch {
    /* respuesta sin JSON */
  }
  if (res.ok) return { ok: true, data: body as T };
  const err = (body as { error?: { code?: string; fields?: Record<string, string> } } | null)?.error;
  return { ok: false, error: { code: err?.code ?? "INTERNAL", status: res.status, ...(err?.fields ? { fields: err.fields } : {}) } };
}

const base = (slug: string) => `/api/v1/invitations/${encodeURIComponent(slug)}`;

export function startEditSession(slug: string, editKey: string) {
  return call<{ slug: string; expiresAt: string }>(`${base(slug)}/edit-session`, {
    method: "POST",
    headers: { Authorization: `EditKey ${editKey}` },
  });
}

export function endEditSession(slug: string) {
  return call<null>(`${base(slug)}/edit-session`, { method: "DELETE" });
}

export interface ServerDraft {
  slug: string;
  templateId: string;
  paletteId: string;
  doc: InvitationDoc;
  status: "DRAFT" | "PUBLISHED" | "EXPIRED" | "SUSPENDED" | "DELETED";
  version: number;
  updatedAt: string;
}

export function loadDraft(slug: string) {
  return call<ServerDraft>(base(slug));
}

export function loadVersion(slug: string) {
  return call<{ slug: string; version: number; updatedAt: string }>(`${base(slug)}?fields=version`);
}

export interface SaveBody {
  templateId: string;
  paletteId: string;
  doc: InvitationDoc;
  version: number;
  saveKind: "auto" | "manual";
  overwrite?: boolean;
}

export interface SaveResult {
  slug: string;
  version: number;
  updatedAt: string;
  checkpoint: boolean;
}

export interface UploadedImage {
  id: string;
  url: string;
  width: number;
  height: number;
}

/** Sube una foto (multipart; el navegador fija Content-Type y Content-Length). */
export async function uploadImage(slug: string, file: File): Promise<ApiResult<UploadedImage>> {
  const form = new FormData();
  form.append("file", file);
  let res: Response;
  try {
    res = await fetch(`${base(slug)}/assets`, { method: "POST", body: form, credentials: "same-origin", cache: "no-store" });
  } catch {
    return { ok: false, error: { code: "NETWORK", status: 0 } };
  }
  let body: unknown = null;
  try {
    body = await res.json();
  } catch {
    /* sin JSON */
  }
  if (res.ok) return { ok: true, data: body as UploadedImage };
  const err = (body as { error?: { code?: string; fields?: Record<string, string> } } | null)?.error;
  return { ok: false, error: { code: err?.code ?? "INTERNAL", status: res.status, ...(err?.fields ? { fields: err.fields } : {}) } };
}

/** Límite de los navegadores para cuerpos con `keepalive` (último envío al cerrar la página). */
export const KEEPALIVE_MAX_BYTES = 60 * 1024;

export function saveDraft(slug: string, body: SaveBody, opts: { keepalive?: boolean } = {}) {
  return call<SaveResult>(base(slug), { method: "PUT", body: JSON.stringify(body), keepalive: opts.keepalive === true });
}
