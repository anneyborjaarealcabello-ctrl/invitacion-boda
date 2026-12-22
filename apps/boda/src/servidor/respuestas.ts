import { pideCancion, type Contenido } from "@/contenido/modelo";
import { RespuestaZ, tieneDatosSalud, type GrupoInvitado, type RespuestaEnviada } from "@/contenido/respuesta";
import { cifrar, descifrar, huella } from "./cifrado";
import { db } from "./db";

const TOKEN = /^[A-Za-z0-9_-]{16,64}$/;

/** El grupo de un enlace personal, con su respuesta si ya la envió (solo lo ve quien tiene el enlace) */
export async function grupoPorToken(token: string): Promise<GrupoInvitado | null> {
  if (!TOKEN.test(token)) return null;
  const g = await db.grupo.findUnique({
    where: { token },
    include: { personas: { orderBy: [{ anadidaPorInvitado: "asc" }, { orden: "asc" }] }, respuesta: { include: { personas: true } } },
  });
  if (!g) return null;
  const listadas = g.personas.filter((p) => !p.anadidaPorInvitado);
  let respuesta: RespuestaEnviada | null = null;
  if (g.respuesta) {
    const porPersona = new Map(g.respuesta.personas.map((r) => [r.personaId, r]));
    const extra = (g.respuesta.extra ?? {}) as Record<string, string | boolean>;
    respuesta = {
      personas: g.personas.map((p) => {
        const r = porPersona.get(p.id);
        return {
          id: p.anadidaPorInvitado ? undefined : p.id,
          nombre: p.nombre,
          nino: p.nino,
          asiste: r?.asiste ?? false,
          menu: r?.menu ?? "",
          alergias: descifrar(r?.alergiasEnc),
          intolerancias: descifrar(r?.intoleranciasEnc),
          necesidades: descifrar(r?.necesidadesEnc),
        };
      }),
      autobusIdaPlazas: g.respuesta.autobusIdaPlazas,
      paradaIda: g.respuesta.paradaIda ?? "",
      autobusVueltaPlazas: g.respuesta.autobusVueltaPlazas,
      paradaVuelta: g.respuesta.paradaVuelta ?? "",
      cancion: g.respuesta.cancion ?? "",
      comentarios: descifrar(g.respuesta.comentariosEnc),
      extra,
      consentimiento: g.respuesta.consentimientoSalud,
      web: "",
    };
  }
  return {
    token: g.token,
    nombre: g.nombre,
    maxAdultos: Math.max(g.maxAdultos, listadas.filter((p) => !p.nino).length),
    maxNinos: Math.max(g.maxNinos, listadas.filter((p) => p.nino).length),
    personas: listadas.map((p) => ({ id: p.id, nombre: p.nombre, nino: p.nino })),
    respuesta,
    actualizada: g.respuesta?.actualizadaEn.toISOString() ?? null,
  };
}

export type ErrorRespuesta = "datos" | "cerrado" | "no-encontrado" | "plazas" | "consentimiento";

/**
 * Guarda (o corrige) la respuesta de un grupo. Una sola respuesta por grupo: si ya existe, se
 * actualiza; así no hay duplicados. Los acompañantes añadidos por el invitado se rehacen cada vez.
 */
export async function guardarRespuesta(token: string, entrada: unknown, c: Contenido, ip: string): Promise<{ ok: true; fecha: string } | { ok: false; error: ErrorRespuesta }> {
  if (!TOKEN.test(token)) return { ok: false, error: "no-encontrado" };
  const r = RespuestaZ.safeParse(entrada);
  if (!r.success) return { ok: false, error: "datos" };
  const d = r.data;
  const g = await db.grupo.findUnique({ where: { token }, include: { personas: true, respuesta: true } });
  if (!g) return { ok: false, error: "no-encontrado" };

  // personas: las de la lista (por id) y, como mucho, los acompañantes que permite el grupo
  const listadas = new Map(g.personas.filter((p) => !p.anadidaPorInvitado).map((p) => [p.id, p]));
  const deLista = d.personas.filter((p) => p.id && listadas.has(p.id));
  const nuevas = d.personas.filter((p) => !p.id || !listadas.has(p.id));
  if (deLista.length !== listadas.size) return { ok: false, error: "datos" };
  if (nuevas.some((p) => !p.nombre.trim())) return { ok: false, error: "datos" };
  const maxAdultos = Math.max(g.maxAdultos, [...listadas.values()].filter((p) => !p.nino).length);
  const maxNinos = Math.max(g.maxNinos, [...listadas.values()].filter((p) => p.nino).length);
  const adultos = [...deLista.map((p) => !listadas.get(p.id!)!.nino), ...nuevas.map((p) => !p.nino)];
  if (adultos.filter(Boolean).length > maxAdultos || adultos.filter((x) => !x).length > maxNinos) return { ok: false, error: "plazas" };

  const asistentes = d.personas.filter((p) => p.asiste).length;
  const paradas = new Set(c.transporte.paradas.map((p) => p.nombre).filter(Boolean));
  const ida = c.rsvp.preguntar.autobus && asistentes > 0 ? Math.min(d.autobusIdaPlazas, asistentes) : 0;
  const vuelta = c.rsvp.preguntar.vuelta && asistentes > 0 ? Math.min(d.autobusVueltaPlazas, asistentes) : 0;
  const paradaIda = ida > 0 && paradas.has(d.paradaIda) ? d.paradaIda : null;
  const paradaVuelta = vuelta > 0 && paradas.has(d.paradaVuelta) ? d.paradaVuelta : null;
  const conSalud = tieneDatosSalud(d);
  if (conSalud && !d.consentimiento) return { ok: false, error: "consentimiento" };

  const menus = new Set(c.rsvp.menus);
  const preguntas = new Map(c.rsvp.personalizadas.map((q) => [q.id, q]));
  const extra: Record<string, string | boolean> = {};
  for (const [k, v] of Object.entries(d.extra)) {
    const q = preguntas.get(k);
    if (q && ((q.tipo === "sino" && typeof v === "boolean") || (q.tipo === "texto" && typeof v === "string"))) extra[k] = v;
  }
  const p = c.rsvp.preguntar;
  const salud = (t: string, activo: boolean, asiste: boolean) => (activo && asiste ? cifrar(t) : null);

  const ahora = await db.$transaction(async (tx) => {
    // acompañantes añadidos por el invitado: se borran y se crean de nuevo con lo enviado
    await tx.persona.deleteMany({ where: { grupoId: g.id, anadidaPorInvitado: true } });
    const creadas: { id: string }[] = [];
    for (const [i, n] of nuevas.entries()) creadas.push(await tx.persona.create({ data: { grupoId: g.id, nombre: n.nombre.trim().slice(0, 80), nino: n.nino, anadidaPorInvitado: true, orden: 1000 + i } }));
    const datos = {
      autobusIdaPlazas: ida,
      paradaIda,
      autobusVueltaPlazas: vuelta,
      paradaVuelta,
      cancion: pideCancion(c) ? d.cancion.trim() || null : null,
      comentariosEnc: p.comentarios ? cifrar(d.comentarios) : null,
      extra,
      consentimientoSalud: conSalud,
      consentimientoEn: conSalud ? new Date() : null,
      ipHash: huella(ip),
    };
    const resp = await tx.respuesta.upsert({ where: { grupoId: g.id }, create: { grupoId: g.id, ...datos }, update: { ...datos, ediciones: { increment: 1 } } });
    await tx.respuestaPersona.deleteMany({ where: { respuestaId: resp.id } });
    const todas = [...deLista.map((x) => ({ x, personaId: x.id! })), ...nuevas.map((x, i) => ({ x, personaId: creadas[i]!.id }))];
    for (const { x, personaId } of todas)
      await tx.respuestaPersona.create({
        data: {
          respuestaId: resp.id,
          personaId,
          asiste: x.asiste,
          menu: p.menu && x.asiste && menus.has(x.menu) ? x.menu : null,
          alergiasEnc: salud(x.alergias, p.alergias, x.asiste),
          intoleranciasEnc: salud(x.intolerancias, p.intolerancias, x.asiste),
          necesidadesEnc: salud(x.necesidades, p.necesidades, x.asiste),
        },
      });
    await tx.historial.create({ data: { grupoId: g.id, autor: "INVITADO", resumen: `${g.respuesta ? "Corrige" : "Envía"} su respuesta: ${asistentes} asistente(s)` } });
    return resp.actualizadaEn;
  });
  return { ok: true, fecha: ahora.toISOString() };
}
