import { randomBytes } from "node:crypto";
import { z } from "zod";
import { db } from "./db";

/** Parte secreta del enlace personal: 128 bits aleatorios, imposible de adivinar */
export const nuevoToken = () => randomBytes(16).toString("base64url");

export const GrupoZ = z.object({
  nombre: z.string().trim().min(1, "Escribe el nombre del grupo").max(120),
  personas: z.array(z.object({ id: z.string().optional(), nombre: z.string().trim().min(1).max(80), nino: z.boolean() })).max(30),
  maxAdultos: z.number().int().min(0).max(30),
  maxNinos: z.number().int().min(0).max(30),
  telefono: z.string().trim().max(30).default(""),
  notas: z.string().trim().max(500).default(""),
});
export type GrupoEntrada = z.infer<typeof GrupoZ>;

/** Crea o actualiza un grupo. Las personas con respuesta conservan su id (no se pierden respuestas). */
export async function guardarGrupo(id: string | null, entrada: GrupoEntrada) {
  const d = GrupoZ.parse(entrada);
  const adultos = d.personas.filter((p) => !p.nino).length;
  const ninos = d.personas.filter((p) => p.nino).length;
  const datos = { nombre: d.nombre, maxAdultos: Math.max(d.maxAdultos, adultos), maxNinos: Math.max(d.maxNinos, ninos), telefono: d.telefono || null, notas: d.notas || null };
  return db.$transaction(async (tx) => {
    const g = id ? await tx.grupo.update({ where: { id }, data: datos }) : await tx.grupo.create({ data: { ...datos, token: nuevoToken() } });
    const actuales = await tx.persona.findMany({ where: { grupoId: g.id, anadidaPorInvitado: false } });
    const quedan = new Set(d.personas.map((p) => p.id).filter(Boolean));
    const quitar = actuales.filter((p) => !quedan.has(p.id)).map((p) => p.id);
    if (quitar.length) await tx.persona.deleteMany({ where: { id: { in: quitar } } });
    for (const [i, p] of d.personas.entries()) {
      if (p.id && actuales.some((a) => a.id === p.id)) await tx.persona.update({ where: { id: p.id }, data: { nombre: p.nombre, nino: p.nino, orden: i } });
      else await tx.persona.create({ data: { grupoId: g.id, nombre: p.nombre, nino: p.nino, orden: i } });
    }
    await tx.historial.create({ data: { grupoId: g.id, autor: "NOVIOS", resumen: id ? "Grupo modificado" : "Grupo creado" } });
    return g;
  });
}

/**
 * Lista pegada (una línea por grupo). Ejemplos:
 *   Familia García: Luis García, Marta López, Pablo (niño)
 *   Tíos de Burgos: Ana, Pedro +1
 * «(niño)» o «(niña)» marca a un menor; «+1» deja una plaza libre para un acompañante.
 */
export function leerLista(texto: string): GrupoEntrada[] {
  const grupos: GrupoEntrada[] = [];
  for (const linea of texto.split(/\r?\n/)) {
    const l = linea.trim();
    if (!l) continue;
    const [cabeza, resto] = l.includes(":") ? [l.slice(0, l.indexOf(":")), l.slice(l.indexOf(":") + 1)] : [l, l];
    let extra = 0;
    const personas = resto
      .split(/[,;]| y /)
      .map((x) => x.trim())
      .filter(Boolean)
      .flatMap((x) => {
        const m = x.match(/\+\s*(\d+)/);
        if (m) {
          extra += Number(m[1]);
          x = x.replace(/\+\s*\d+/, "").trim();
        }
        if (!x) return [];
        const nino = /\((niñ[oa]s?|menor|bebé)\)/i.test(x);
        return [{ nombre: x.replace(/\((niñ[oa]s?|menor|bebé)\)/i, "").trim().slice(0, 80), nino }];
      });
    if (!personas.length) continue;
    const adultos = personas.filter((p) => !p.nino).length;
    grupos.push({ nombre: cabeza.trim().slice(0, 120), personas, maxAdultos: adultos + extra, maxNinos: personas.filter((p) => p.nino).length, telefono: "", notas: "" });
  }
  return grupos;
}

export async function listarGrupos() {
  return db.grupo.findMany({
    orderBy: { creadoEn: "asc" },
    include: { personas: { orderBy: [{ anadidaPorInvitado: "asc" }, { orden: "asc" }] }, respuesta: { include: { personas: true } } },
  });
}
