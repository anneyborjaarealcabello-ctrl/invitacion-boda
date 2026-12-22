/** Lo que envía un grupo al confirmar (se valida igual en el navegador y en el servidor) */
import { z } from "zod";

export const PersonaRespuestaZ = z.object({
  /** Persona de la lista de los novios; sin id = acompañante añadido por el invitado */
  id: z.string().max(40).optional(),
  nombre: z.string().trim().max(80).default(""),
  nino: z.boolean().default(false),
  asiste: z.boolean(),
  menu: z.string().max(60).default(""),
  alergias: z.string().max(400).default(""),
  intolerancias: z.string().max(400).default(""),
  necesidades: z.string().max(400).default(""),
});

export const RespuestaZ = z.object({
  personas: z.array(PersonaRespuestaZ).min(1).max(30),
  autobusIdaPlazas: z.number().int().min(0).max(30).default(0),
  paradaIda: z.string().max(120).default(""),
  autobusVueltaPlazas: z.number().int().min(0).max(30).default(0),
  paradaVuelta: z.string().max(120).default(""),
  cancion: z.string().max(200).default(""),
  comentarios: z.string().max(1500).default(""),
  extra: z.record(z.string().max(40), z.union([z.string().max(500), z.boolean()])).default({}),
  consentimiento: z.boolean().default(false),
  /** Campo trampa: las personas no lo ven; los programas automáticos lo rellenan */
  web: z.string().max(200).default(""),
});

/** Plazas de una respuesta desde el enlace único (cada invitado escribe su nombre) */
export const ABIERTO_MAX_ADULTOS = 6;
export const ABIERTO_MAX_NINOS = 4;

export type RespuestaEnviada = z.infer<typeof RespuestaZ>;
export type PersonaRespuesta = z.infer<typeof PersonaRespuestaZ>;

/** ¿Hay datos de salud? (entonces hace falta consentimiento expreso) */
export const tieneDatosSalud = (r: Pick<RespuestaEnviada, "personas">) => r.personas.some((p) => p.asiste && (p.alergias.trim() || p.intolerancias.trim() || p.necesidades.trim()));

/** Lo que el invitado ve al abrir su enlace */
export interface GrupoInvitado {
  token: string;
  nombre: string;
  maxAdultos: number;
  maxNinos: number;
  personas: { id: string; nombre: string; nino: boolean }[];
  respuesta: RespuestaEnviada | null;
  actualizada: string | null;
}
