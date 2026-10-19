/**
 * Contrato único de errores (corrige el "manejo inconsistente de errores" de la auditoría).
 *
 * Toda respuesta de error de la API tiene la forma:
 *   { "error": { "code": ErrorCode, "message": string, "fields"?: { [campo]: códigoDeMensaje } } }
 * Los 500 nunca exponen detalles internos; se registran con un id de correlación.
 */
import type { ZodError } from "zod";

export const ERROR_STATUS = {
  VALIDATION: 400,
  UNAUTHORIZED: 401,
  PAYMENT_REQUIRED: 402,
  FORBIDDEN: 403,
  NOT_FOUND: 404,
  CONFLICT_VERSION: 409,
  DUPLICATE: 409,
  ALREADY_PAID: 409,
  GONE: 410,
  UPLOAD_TOO_LARGE: 413,
  PAYLOAD_TOO_LARGE: 413,
  UPLOAD_TYPE: 415,
  UNPROCESSABLE: 422,
  RATE_LIMITED: 429,
  PAYMENT_FAILED: 502,
  INTERNAL: 500,
} as const;

export type ErrorCode = keyof typeof ERROR_STATUS;

export type FieldErrors = Record<string, string>;

export interface ErrorBody {
  error: { code: ErrorCode; message: string; fields?: FieldErrors; requestId?: string };
}

/** Mensajes genéricos por defecto (la UI los traduce por `code`; esto es solo respaldo). */
const DEFAULT_MESSAGES: Record<ErrorCode, string> = {
  VALIDATION: "Hay datos que revisar.",
  UNAUTHORIZED: "Necesitas acceder para continuar.",
  PAYMENT_REQUIRED: "Esta función requiere un pago.",
  FORBIDDEN: "No tienes permiso para esta acción.",
  NOT_FOUND: "No encontrado.",
  CONFLICT_VERSION: "La invitación se modificó en otro lugar.",
  DUPLICATE: "Este borrador ya estaba guardado.",
  ALREADY_PAID: "Ya está pagado.",
  GONE: "Ya no está disponible.",
  UPLOAD_TOO_LARGE: "El archivo es demasiado grande.",
  PAYLOAD_TOO_LARGE: "La petición es demasiado grande.",
  UPLOAD_TYPE: "Tipo de archivo no permitido.",
  UNPROCESSABLE: "No se pudo procesar.",
  RATE_LIMITED: "Demasiados intentos. Prueba en un momento.",
  PAYMENT_FAILED: "No se pudo completar el pago.",
  INTERNAL: "Algo salió mal. Prueba de nuevo.",
};

export class AppError extends Error {
  readonly status: number;
  constructor(
    readonly code: ErrorCode,
    message?: string,
    readonly fields?: FieldErrors,
  ) {
    super(message ?? DEFAULT_MESSAGES[code]);
    this.name = "AppError";
    this.status = ERROR_STATUS[code];
  }
}

/** Convierte un ZodError en { "ruta.del.campo": "mensaje" } (primer error por campo). */
export function zodFieldErrors(error: ZodError): FieldErrors {
  const fields: FieldErrors = {};
  for (const issue of error.issues) {
    const key = issue.path.join(".") || "_";
    if (!(key in fields)) fields[key] = issue.message;
  }
  return fields;
}

export function validationError(error: ZodError): AppError {
  return new AppError("VALIDATION", undefined, zodFieldErrors(error));
}

type Logger = (msg: string, meta: Record<string, unknown>) => void;

export function toErrorResponse(
  err: unknown,
  opts: { requestId?: string; log?: Logger } = {},
): { status: number; body: ErrorBody } {
  if (err instanceof AppError) {
    return {
      status: err.status,
      body: {
        error: {
          code: err.code,
          message: err.message,
          ...(err.fields ? { fields: err.fields } : {}),
          ...(opts.requestId ? { requestId: opts.requestId } : {}),
        },
      },
    };
  }
  (opts.log ?? defaultLog)("unhandled_error", {
    requestId: opts.requestId,
    error: err instanceof Error ? { name: err.name, message: err.message, stack: err.stack } : String(err),
  });
  return {
    status: 500,
    body: {
      error: {
        code: "INTERNAL",
        message: DEFAULT_MESSAGES.INTERNAL,
        ...(opts.requestId ? { requestId: opts.requestId } : {}),
      },
    },
  };
}

const defaultLog: Logger = (msg, meta) => console.error(JSON.stringify({ level: "error", msg, ...meta }));

/**
 * Envoltorio para route handlers: cualquier excepción se traduce al contrato de error.
 */
export function withErrors<Args extends unknown[]>(
  fn: (req: Request, ...args: Args) => Promise<Response>,
): (req: Request, ...args: Args) => Promise<Response> {
  return async (req, ...args) => {
    const requestId = req.headers.get("x-request-id") ?? crypto.randomUUID();
    try {
      return await fn(req, ...args);
    } catch (err) {
      const { status, body } = toErrorResponse(err, { requestId });
      return Response.json(body, { status, headers: { "x-request-id": requestId } });
    }
  };
}

/** Tamaño máximo por defecto del cuerpo JSON (DISENO_TECNICO_FASE4 §8.6). */
export const MAX_JSON_BYTES = 256 * 1024;

/** Lee y valida JSON del cuerpo; JSON inválido ⇒ VALIDATION; demasiado grande ⇒ 413. */
export async function readJson<T>(
  req: Request,
  schema: { safeParse: (v: unknown) => { success: true; data: T } | { success: false; error: ZodError } },
  opts: { maxBytes?: number } = {},
): Promise<T> {
  const maxBytes = opts.maxBytes ?? MAX_JSON_BYTES;
  // Se rechaza antes de leer si el tamaño declarado ya lo supera
  if (Number(req.headers.get("content-length") ?? 0) > maxBytes) throw new AppError("PAYLOAD_TOO_LARGE");
  let raw: unknown;
  try {
    const text = await req.text();
    if (new TextEncoder().encode(text).length > maxBytes) throw new AppError("PAYLOAD_TOO_LARGE");
    raw = JSON.parse(text);
  } catch (err) {
    if (err instanceof AppError) throw err;
    throw new AppError("VALIDATION", "El cuerpo no es JSON válido.");
  }
  const parsed = schema.safeParse(raw);
  if (!parsed.success) throw validationError(parsed.error);
  return parsed.data;
}
