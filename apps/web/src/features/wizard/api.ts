/**
 * Cliente HTTP del wizard. Traduce el contrato de error `{error:{code,message,fields}}`
 * a un resultado tipado; nunca lanza por errores HTTP esperables.
 */
import type { InvitationDoc } from "@inv/template-engine";

export interface ApiError {
  code: string;
  fields?: Record<string, string>;
}

export type ApiResult<T> = { ok: true; data: T } | { ok: false; error: ApiError };

async function call<T>(url: string, init: RequestInit): Promise<ApiResult<T>> {
  let res: Response;
  try {
    res = await fetch(url, { ...init, headers: { "Content-Type": "application/json", ...init.headers } });
  } catch {
    return { ok: false, error: { code: "NETWORK" } };
  }
  let body: unknown = null;
  try {
    body = await res.json();
  } catch {
    /* respuesta sin JSON */
  }
  if (res.ok) return { ok: true, data: body as T };
  const err = (body as { error?: ApiError } | null)?.error;
  return { ok: false, error: { code: err?.code ?? "INTERNAL", ...(err?.fields ? { fields: err.fields } : {}) } };
}

export interface CreatedDraft {
  slug: string;
  editKey: string;
  editUrl: string;
  version: number;
  emailSent: boolean;
}

export function createDraft(body: {
  templateId: string;
  paletteId: string;
  doc: InvitationDoc;
  contact: { email: string };
  consents: { privacy: boolean };
  clientRef: string;
}) {
  return call<CreatedDraft>("/api/v1/invitations", { method: "POST", body: JSON.stringify(body) });
}

export interface LoadedDraft {
  slug: string;
  templateId: string;
  paletteId: string;
  doc: InvitationDoc;
  version: number;
}

export function loadServerDraft(slug: string, editKey: string) {
  return call<LoadedDraft>(`/api/v1/invitations/${encodeURIComponent(slug)}`, {
    method: "GET",
    headers: { Authorization: `EditKey ${editKey}` },
  });
}

export function updateServerDraft(
  slug: string,
  editKey: string,
  body: { templateId: string; paletteId: string; doc: InvitationDoc; version: number },
) {
  return call<{ slug: string; version: number }>(`/api/v1/invitations/${encodeURIComponent(slug)}`, {
    method: "PUT",
    headers: { Authorization: `EditKey ${editKey}` },
    body: JSON.stringify(body),
  });
}

/** Lee `?i=<slug>` y `#k=<clave>` del enlace privado de edición. */
export function readEditLink(location: { search: string; hash: string }): { slug: string; editKey: string } | null {
  const slug = new URLSearchParams(location.search).get("i");
  const editKey = new URLSearchParams(location.hash.replace(/^#/, "")).get("k");
  if (!slug || !editKey || !/^[A-Za-z0-9_-]{22}$/.test(editKey) || slug.length > 80) return null;
  return { slug, editKey };
}

export function newClientRef(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") return crypto.randomUUID();
  // Respaldo para contextos no seguros (http en red local): UUID v4 con getRandomValues
  const b = crypto.getRandomValues(new Uint8Array(16));
  b[6] = ((b[6] ?? 0) & 0x0f) | 0x40;
  b[8] = ((b[8] ?? 0) & 0x3f) | 0x80;
  const h = [...b].map((x) => x.toString(16).padStart(2, "0")).join("");
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20)}`;
}
