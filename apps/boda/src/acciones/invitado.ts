"use server";

import { randomBytes } from "node:crypto";
import { ABIERTO_MAX_ADULTOS, ABIERTO_MAX_NINOS, RespuestaZ, tieneDatosSalud } from "@/contenido/respuesta";
import { db } from "@/servidor/db";
import { crearLimite } from "@/servidor/limite";
import { obtenerInvitacion } from "@/servidor/invitacion";
import { guardarRespuesta, type ErrorRespuesta } from "@/servidor/respuestas";
import { ipCliente } from "@/servidor/sesion";

// Las compañías de móvil comparten una misma dirección entre muchos clientes: límites holgados
const porIp = crearLimite({ maximo: 80, ventanaMs: 10 * 60 * 1000 });
const porGrupo = crearLimite({ maximo: 10, ventanaMs: 10 * 60 * 1000 });
/** Respuestas nuevas desde el enlace único: pocas por conexión (evita que alguien llene la lista) */
const nuevasPorIp = crearLimite({ maximo: 40, ventanaMs: 60 * 60 * 1000 });
/** Deja constancia en el registro (Vercel → Logs) de cada respuesta que no se ha podido guardar */
const fallo = (motivo: string) => console.warn(`[rsvp] respuesta no guardada: ${motivo}`);

const MENSAJES: Record<ErrorRespuesta | "limite", string> = {
  datos: "Algo no ha llegado bien. Revisa el formulario y vuelve a enviarlo.",
  cerrado: "Las confirmaciones ya están cerradas. Si necesitas cambiar algo, escribe directamente a los novios.",
  "no-encontrado": "Este enlace no es válido. Pide a los novios que te lo envíen de nuevo.",
  plazas: "Hay más personas de las previstas para tu invitación. Si es un error, escribe a los novios.",
  consentimiento: "Para guardar alergias o necesidades, marca la casilla de consentimiento.",
  limite: "Demasiados envíos seguidos. Espera unos minutos y vuelve a intentarlo.",
};

/** El invitado envía o corrige su respuesta desde su enlace personal */
export async function enviarRespuestaAccion(token: string, datos: unknown): Promise<{ ok: true; fecha: string } | { ok: false; error: string }> {
  const ip = await ipCliente();
  if (!porIp(ip) || !porGrupo(token)) { fallo("límite (enlace personal)"); return { ok: false, error: MENSAJES.limite }; }
  // campo trampa relleno: se responde como si todo fuera bien, sin guardar nada
  if (datos && typeof datos === "object" && "web" in datos && (datos as { web?: unknown }).web) return { ok: true, fecha: new Date().toISOString() };
  const inv = await obtenerInvitacion();
  if (inv.estado !== "PUBLICADA" || !inv.confirmacionesAbiertas) { fallo("cerrado (enlace personal)"); return { ok: false, error: MENSAJES.cerrado }; }
  const r = await guardarRespuesta(token, datos, inv.contenido, ip);
  if (!r.ok) fallo(`${r.error} (enlace personal)`);
  return r.ok ? r : { ok: false, error: MENSAJES[r.error] };
}

/**
 * Enlace único: el invitado escribe su nombre (y el de quien venga con él) y su respuesta se guarda
 * como un grupo nuevo en el panel de los novios. Devuelve el enlace personal de ese grupo, para que
 * pueda corregir su respuesta más adelante.
 */
export async function enviarRespuestaAbiertaAccion(datos: unknown): Promise<{ ok: true; fecha: string; token: string } | { ok: false; error: string }> {
  const ip = await ipCliente();
  if (datos && typeof datos === "object" && "web" in datos && (datos as { web?: unknown }).web) return { ok: true, fecha: new Date().toISOString(), token: "" };
  if (!porIp(ip) || !nuevasPorIp(ip)) { fallo("límite (enlace único)"); return { ok: false, error: MENSAJES.limite }; }
  const inv = await obtenerInvitacion();
  if (inv.estado !== "PUBLICADA" || !inv.confirmacionesAbiertas || !inv.contenido.rsvp.abierto) { fallo("cerrado (enlace único)"); return { ok: false, error: MENSAJES.cerrado }; }
  const r = RespuestaZ.safeParse(datos);
  if (!r.success) { fallo("datos no válidos (enlace único)"); return { ok: false, error: MENSAJES.datos }; }
  const personas = r.data.personas;
  if (personas.some((p) => p.id || !p.nombre.trim())) return { ok: false, error: "Escribe el nombre de cada persona." };
  if (personas.filter((p) => !p.nino).length < 1) return { ok: false, error: "Escribe al menos el nombre de una persona adulta." };
  if (personas.filter((p) => !p.nino).length > ABIERTO_MAX_ADULTOS || personas.filter((p) => p.nino).length > ABIERTO_MAX_NINOS) return { ok: false, error: MENSAJES.plazas };
  if (tieneDatosSalud(r.data) && !r.data.consentimiento) return { ok: false, error: MENSAJES.consentimiento };
  const nombres = personas.map((p) => p.nombre.trim());
  const nombre = (nombres.length > 1 ? `${nombres.slice(0, -1).join(", ")} y ${nombres.at(-1)}` : nombres[0]!).slice(0, 120);
  const token = randomBytes(18).toString("base64url");
  const grupo = await db.grupo.create({ data: { nombre, token, maxAdultos: ABIERTO_MAX_ADULTOS, maxNinos: ABIERTO_MAX_NINOS, notas: "Respuesta desde el enlace único" } });
  const g = await guardarRespuesta(token, r.data, inv.contenido, ip);
  if (!g.ok) {
    fallo(`${g.error} (enlace único)`);
    await db.grupo.delete({ where: { id: grupo.id } });
    return { ok: false, error: MENSAJES[g.error] };
  }
  return { ok: true, fecha: g.fecha, token };
}
